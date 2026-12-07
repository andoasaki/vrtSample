import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { Workbook, type Worksheet } from "exceljs";
import JSZip from "jszip";

import {
  EVIDENCE_ROOT,
  RAW_DIR,
  type EvidenceCase,
  type EvidenceStatus,
} from "./evidence-files";

const IMAGE_MAX_WIDTH = 720;
const IMAGE_MAX_HEIGHT = 520;
const MAX_ROW_HEIGHT = 409;

const COLORS = {
  navy: "FF1E3A8A",
  navyLight: "FFE0E7FF",
  slate50: "FFF8FAFC",
  slate200: "FFE2E8F0",
  slate700: "FF334155",
  white: "FFFFFFFF",
  success: "FFDCFCE7",
  successText: "FF166534",
  danger: "FFFEE2E2",
  dangerText: "FF991B1B",
  link: "FF1D4ED8",
} as const;

const FONT_NAME = "Yu Gothic";

const STATUS_LABELS: Record<EvidenceStatus, string> = {
  passed: "成功",
  failed: "失敗",
  timedOut: "タイムアウト",
  skipped: "スキップ",
  interrupted: "中断",
};

export interface BuildResult {
  file: string;
  latestFile: string;
  caseCount: number;
  stepCount: number;
  imageCount: number;
  failedCount: number;
}

function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const pad = (input: number) => String(input).padStart(2, "0");
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(
    date.getDate(),
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatTime(value: string): string {
  const date = new Date(value);
  const pad = (input: number) => String(input).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function formatFileStamp(value: Date): string {
  const pad = (input: number) => String(input).padStart(2, "0");
  return `${value.getFullYear()}${pad(value.getMonth() + 1)}${pad(
    value.getDate(),
  )}-${pad(value.getHours())}${pad(value.getMinutes())}${pad(
    value.getSeconds(),
  )}`;
}

function readPngSize(file: string): { width: number; height: number } | null {
  try {
    const buffer = readFileSync(file);
    if (buffer.length < 24 || buffer.toString("ascii", 1, 4) !== "PNG") {
      return null;
    }
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  } catch {
    return null;
  }
}

function playwrightVersion(): string {
  try {
    const packageJson = readFileSync(
      path.join(process.cwd(), "node_modules/@playwright/test/package.json"),
      "utf8",
    );
    return (JSON.parse(packageJson) as { version?: string }).version ?? "unknown";
  } catch {
    return "unknown";
  }
}

async function loadCases(): Promise<EvidenceCase[]> {
  if (!existsSync(RAW_DIR)) {
    return [];
  }
  const files = (await readdir(RAW_DIR)).filter((file) => file.endsWith(".json"));
  const cases: EvidenceCase[] = [];
  for (const file of files) {
    try {
      const content = await readFile(path.join(RAW_DIR, file), "utf8");
      cases.push(JSON.parse(content) as EvidenceCase);
    } catch (error) {
      console.warn(`[evidence] 読み込みに失敗しました: ${file}`, error);
    }
  }
  return cases.sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line,
  );
}

function applyFill(
  worksheet: Worksheet,
  range: string,
  color: string,
): void {
  worksheet.getCell(range.split(":")[0] ?? range).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: color },
  };
}

function toSheetName(no: number, title: string, used: Set<string>): string {
  const base = `${no}. ${title}`
    .replace(/[\\/?*[\]:]/g, " ")
    .replace(/'/g, "’")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 31);
  const safeBase = base.length > 0 ? base : `${no}. テスト`;
  let name = safeBase;
  let index = 2;
  while (used.has(name)) {
    const suffix = ` (${index})`;
    name = `${safeBase.slice(0, 31 - suffix.length)}${suffix}`;
    index += 1;
  }
  used.add(name);
  return name;
}

function styleTableHeader(row: import("exceljs").Row): void {
  row.height = 22;
  row.eachCell((cell) => {
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.white } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.navy },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: COLORS.slate200 } },
      left: { style: "thin", color: { argb: COLORS.slate200 } },
      bottom: { style: "thin", color: { argb: COLORS.slate200 } },
      right: { style: "thin", color: { argb: COLORS.slate200 } },
    };
  });
}

function addDetailSheet(
  workbook: Workbook,
  caseItem: EvidenceCase,
  no: number,
  sheetName: string,
): { imageCount: number } {
  const passed = caseItem.status === "passed";
  const worksheet = workbook.addWorksheet(sheetName, {
    properties: {
      tabColor: { argb: passed ? "FF22C55E" : "FFEF4444" },
    },
    views: [{ state: "frozen", ySplit: 5 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  worksheet.columns = [
    { width: 5 },
    { width: 30 },
    { width: 46 },
    { width: 9 },
    { width: 16 },
  ];

  worksheet.mergeCells("A1:E1");
  const titleCell = worksheet.getCell("A1");  titleCell.value = `${no}. ${caseItem.title}`;
  titleCell.font = { name: FONT_NAME, size: 14, bold: true, color: { argb: COLORS.white } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  applyFill(worksheet, "A1:E1", COLORS.navy);
  worksheet.getRow(1).height = 30;

  const metaRows: Array<[number, string, string | number, string, string | number]> = [
    [2, "仕様ファイル", `${caseItem.file}:${caseItem.line}`, "結果", STATUS_LABELS[caseItem.status]],
    [3, "実行日時", formatDateTime(caseItem.startedAt), "実行時間", `${(caseItem.durationMs / 1000).toFixed(1)} 秒`],
  ];

  for (const [rowNumber, label1, value1, label2, value2] of metaRows) {
    worksheet.mergeCells(`A${rowNumber}:B${rowNumber}`);
    const row = worksheet.getRow(rowNumber);
    row.height = 20;
    const labelCell1 = worksheet.getCell(`A${rowNumber}`);
    labelCell1.value = label1;
    labelCell1.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.slate700 } };
    labelCell1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.slate50 } };
    labelCell1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    const valueCell1 = worksheet.getCell(`C${rowNumber}`);
    valueCell1.value = value1;
    valueCell1.font = { name: FONT_NAME, size: 10, color: { argb: COLORS.slate700 } };
    valueCell1.alignment = { vertical: "middle", horizontal: "left" };

    const labelCell2 = worksheet.getCell(`D${rowNumber}`);
    labelCell2.value = label2;
    labelCell2.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.slate700 } };
    labelCell2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.slate50 } };
    labelCell2.alignment = { vertical: "middle", horizontal: "left" };

    const valueCell2 = worksheet.getCell(`E${rowNumber}`);
    valueCell2.value = value2;
    valueCell2.font = { name: FONT_NAME, size: 10, color: { argb: COLORS.slate700 } };
    valueCell2.alignment = { vertical: "middle", horizontal: "left" };
  }

  const statusCell = worksheet.getCell("E2");
  statusCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: passed ? COLORS.success : COLORS.danger },
  };
  statusCell.font = {
    name: FONT_NAME,
    size: 10,
    bold: true,
    color: { argb: passed ? COLORS.successText : COLORS.dangerText },
  };
  statusCell.alignment = { vertical: "middle", horizontal: "center" };

  const headerRow = worksheet.getRow(5);
  headerRow.values = ["No", "ステップ", "確認内容・期待結果", "結果", "実行時刻"];
  styleTableHeader(headerRow);

  let cursor = 6;
  let imageCount = 0;

  if (caseItem.steps.length === 0) {
    worksheet.mergeCells(`A${cursor}:E${cursor}`);
    const emptyCell = worksheet.getCell(`A${cursor}`);
    emptyCell.value = "ステップが記録されていません";
    emptyCell.font = { name: FONT_NAME, size: 10, italic: true, color: { argb: COLORS.slate700 } };
    emptyCell.alignment = { vertical: "middle", horizontal: "center" };
    cursor += 1;
  }

  for (const step of caseItem.steps) {
    const stepPassed = step.status === "passed";
    const row = worksheet.getRow(cursor);
    row.height = 30;

    row.getCell(1).value = step.no;
    row.getCell(2).value = step.title;
    row.getCell(3).value = step.expected;
    row.getCell(4).value = stepPassed ? "成功" : "失敗";
    row.getCell(5).value = formatTime(step.timestamp);

    for (let column = 1; column <= 5; column += 1) {
      const cell = row.getCell(column);
      cell.font = { name: FONT_NAME, size: 10, color: { argb: COLORS.slate700 } };
      cell.alignment = {
        vertical: "middle",
        horizontal: column === 1 || column === 4 ? "center" : "left",
        wrapText: true,
      };
      cell.border = {
        top: { style: "thin", color: { argb: COLORS.slate200 } },
        left: { style: "thin", color: { argb: COLORS.slate200 } },
        bottom: { style: "thin", color: { argb: COLORS.slate200 } },
        right: { style: "thin", color: { argb: COLORS.slate200 } },
      };
    }

    const resultCell = row.getCell(4);
    resultCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: stepPassed ? COLORS.success : COLORS.danger },
    };
    resultCell.font = {
      name: FONT_NAME,
      size: 10,
      bold: true,
      color: { argb: stepPassed ? COLORS.successText : COLORS.dangerText },
    };

    cursor += 1;

    const hasScreenshot = step.screenshot !== null && existsSync(step.screenshot);
    if (hasScreenshot && step.screenshot) {
      const size = readPngSize(step.screenshot);
      const imageRow = cursor;
      worksheet.mergeCells(`A${imageRow}:E${imageRow}`);

      if (size) {
        const scale = Math.min(
          1,
          IMAGE_MAX_WIDTH / size.width,
          IMAGE_MAX_HEIGHT / size.height,
        );
        const width = Math.round(size.width * scale);
        const height = Math.round(size.height * scale);
        const rowHeight = Math.min(
          MAX_ROW_HEIGHT,
          Math.round(height * 0.75) + 6,
        );

        worksheet.getRow(imageRow).height = rowHeight;

        const imageId = workbook.addImage({
          filename: step.screenshot,
          extension: "png",
        });
        worksheet.addImage(imageId, {
          tl: { col: 0, row: imageRow - 1 },
          ext: { width, height },
          editAs: "oneCell",
        });
        imageCount += 1;
      } else {
        worksheet.getRow(imageRow).height = 20;
      }

      cursor += 1;
    } else {
      worksheet.mergeCells(`A${cursor}:E${cursor}`);
      const missingCell = worksheet.getCell(`A${cursor}`);
      missingCell.value = "（スクリーンショットなし）";
      missingCell.font = { name: FONT_NAME, size: 9, italic: true, color: { argb: COLORS.slate700 } };
      missingCell.alignment = { vertical: "middle", horizontal: "center" };
      worksheet.getRow(cursor).height = 18;
      cursor += 1;
    }

    if (step.error) {
      worksheet.mergeCells(`A${cursor}:E${cursor}`);
      const detailError = truncate(step.error, 600);
      const errorCell = worksheet.getCell(`A${cursor}`);
      errorCell.value = `エラー: ${detailError}`;
      errorCell.font = { name: FONT_NAME, size: 9, color: { argb: COLORS.dangerText } };
      errorCell.alignment = { vertical: "top", horizontal: "left", wrapText: true };
      applyFill(worksheet, `A${cursor}:E${cursor}`, COLORS.danger);
      worksheet.getRow(cursor).height = Math.min(
        200,
        18 + Math.ceil(detailError.length / 70) * 12,
      );
      cursor += 1;
    }

    worksheet.getRow(cursor).height = 8;
    cursor += 1;
  }

  return { imageCount };
}

function addSummarySheet(
  workbook: Workbook,
  cases: EvidenceCase[],
  sheetNames: string[],
  imageCount: number,
  totalSteps: number,
): void {
  const worksheet = workbook.addWorksheet("サマリー", {
    properties: { tabColor: { argb: COLORS.navy } },
    views: [{ state: "frozen", ySplit: 7 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  worksheet.columns = [
    { width: 6 },
    { width: 46 },
    { width: 10 },
    { width: 9 },
    { width: 14 },
    { width: 44 },
  ];

  worksheet.mergeCells("A1:F1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = "E2E テスト実行エビデンス";
  titleCell.font = { name: FONT_NAME, size: 16, bold: true, color: { argb: COLORS.white } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  applyFill(worksheet, "A1:F1", COLORS.navy);
  worksheet.getRow(1).height = 34;

  const failed = cases.filter((item) => item.status !== "passed").length;
  const passed = cases.length - failed;
  const first = cases[0];
  const environment = [
    `Node ${process.version}`,
    `Playwright ${playwrightVersion()}`,
    first?.browser ? `Chromium ${first.browser}` : null,
    process.platform,
  ]
    .filter(Boolean)
    .join(" / ");

  const meta: Array<[number, string, string]> = [
    [2, "実行日時", formatDateTime(new Date())],
    [3, "実行環境", environment],
    [4, "テストケース", `${cases.length} 件（成功 ${passed} 件 / 失敗 ${failed} 件）`],
    [
      5,
      "ステップ数",
      `${totalSteps} ステップ / スクリーンショット ${imageCount} 枚 / 合計 ${(
        cases.reduce((sum, item) => sum + item.durationMs, 0) / 1000
      ).toFixed(1)} 秒`,
    ],
  ];

  for (const [rowNumber, label, value] of meta) {
    worksheet.mergeCells(`A${rowNumber}:B${rowNumber}`);
    worksheet.mergeCells(`C${rowNumber}:F${rowNumber}`);
    const row = worksheet.getRow(rowNumber);
    row.height = 20;

    const labelCell = worksheet.getCell(`A${rowNumber}`);
    labelCell.value = label;
    labelCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.slate700 } };
    labelCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.slate50 } };
    labelCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    const valueCell = worksheet.getCell(`C${rowNumber}`);
    valueCell.value = value;
    valueCell.font = { name: FONT_NAME, size: 10, color: { argb: COLORS.slate700 } };
    valueCell.alignment = { vertical: "middle", horizontal: "left" };
  }

  const headerRow = worksheet.getRow(7);
  headerRow.values = [
    "No",
    "テストケース",
    "ステップ数",
    "結果",
    "実行時間",
    "失敗理由",
  ];
  styleTableHeader(headerRow);

  let cursor = 8;
  cases.forEach((caseItem, index) => {
    const row = worksheet.getRow(cursor);
    const passedCase = caseItem.status === "passed";
    row.height = passedCase ? 24 : 44;
    const sheetName = sheetNames[index] ?? "";

    row.getCell(1).value = index + 1;
    row.getCell(2).value = {
      text: caseItem.title,
      hyperlink: `#'${sheetName}'!A1`,
      tooltip: "詳細シートを開く",
    };
    row.getCell(3).value = caseItem.steps.length;
    row.getCell(4).value = STATUS_LABELS[caseItem.status];
    row.getCell(5).value = `${(caseItem.durationMs / 1000).toFixed(1)} 秒`;
    row.getCell(6).value = truncate(
      caseItem.errors[0]?.split("\n")[0] ?? "",
      140,
    );

    for (let column = 1; column <= 6; column += 1) {
      const cell = row.getCell(column);
      cell.font =
        column === 2
          ? { name: FONT_NAME, size: 10, color: { argb: COLORS.link }, underline: true }
          : { name: FONT_NAME, size: 10, color: { argb: COLORS.slate700 } };
      cell.alignment = {
        vertical: "middle",
        horizontal: column === 1 || column === 3 || column === 4 ? "center" : "left",
        wrapText: column === 6,
      };
      cell.border = {
        top: { style: "thin", color: { argb: COLORS.slate200 } },
        left: { style: "thin", color: { argb: COLORS.slate200 } },
        bottom: { style: "thin", color: { argb: COLORS.slate200 } },
        right: { style: "thin", color: { argb: COLORS.slate200 } },
      };
    }

    const resultCell = row.getCell(4);
    resultCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: passedCase ? COLORS.success : COLORS.danger },
    };
    resultCell.font = {
      name: FONT_NAME,
      size: 10,
      bold: true,
      color: { argb: passedCase ? COLORS.successText : COLORS.dangerText },
    };

    cursor += 1;
  });

  if (cases.length > 0) {
    worksheet.autoFilter = { from: "A7", to: `F${cursor - 1}` };
  }
}

const ONE_CELL_ANCHOR_PATTERN =
  /<xdr:oneCellAnchor\b([^>]*)>([\s\S]*?)<\/xdr:oneCellAnchor>/g;

/**
 * ExcelJS は画像の `xdr:spPr/a:xfrm/a:ext` を 0x0 で出力する。
 * Excel や LibreOffice はアンカー側の `xdr:ext` を参照するため表示できるが、
 * iBizOffice など一部のビューアは `a:ext` をそのまま解釈して画像を 0x0 で描画する。
 * 生成後に drawing XML を補正し、`a:ext` をアンカーの実サイズへ揃える。
 */
function normalizeDrawingXml(xml: string): string {
  return xml.replace(
    ONE_CELL_ANCHOR_PATTERN,
    (_match: string, attributes: string, body: string) => {
      const extMatch = body.match(/<xdr:ext cx="(\d+)" cy="(\d+)"\s*\/>/);
      if (!extMatch) {
        return `<xdr:oneCellAnchor${attributes}>${body}</xdr:oneCellAnchor>`;
      }
      const [, cx, cy] = extMatch;
      const normalizedBody = body.replace(
        /<a:ext cx="0" cy="0"\s*\/>/,
        `<a:ext cx="${cx}" cy="${cy}"/>`,
      );
      // iBizOffice の出力に合わせて editAs 属性を外す
      const normalizedAttributes = attributes.replace(/\s+editAs="[^"]*"/, "");
      return `<xdr:oneCellAnchor${normalizedAttributes}>${normalizedBody}</xdr:oneCellAnchor>`;
    },
  );
}

async function normalizeWorkbookImages(buffer: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buffer);
  const drawings = Object.keys(zip.files).filter((name) =>
    /^xl\/drawings\/drawing\d+\.xml$/.test(name),
  );

  for (const name of drawings) {
    const entry = zip.file(name);
    if (!entry) {
      continue;
    }
    const xml = await entry.async("string");
    zip.file(name, normalizeDrawingXml(xml));
  }

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

export async function buildEvidenceWorkbook(): Promise<BuildResult | null> {
  const cases = await loadCases();
  if (cases.length === 0) {
    return null;
  }

  const workbook = new Workbook();
  workbook.creator = "vrtSample E2E evidence";
  workbook.created = new Date();
  workbook.modified = new Date();

  const usedNames = new Set<string>();
  const sheetNames = cases.map((caseItem, index) =>
    toSheetName(index + 1, caseItem.title, usedNames),
  );

  let imageCount = 0;
  let totalSteps = 0;
  cases.forEach((caseItem, index) => {
    totalSteps += caseItem.steps.length;
    const result = addDetailSheet(
      workbook,
      caseItem,
      index + 1,
      sheetNames[index] ?? `case-${index + 1}`,
    );
    imageCount += result.imageCount;
  });

  addSummarySheet(workbook, cases, sheetNames, imageCount, totalSteps);

  await mkdir(EVIDENCE_ROOT, { recursive: true });
  const stamp = formatFileStamp(new Date());
  const file = path.join(EVIDENCE_ROOT, `e2e-evidence-${stamp}.xlsx`);
  const buffer = await workbook.xlsx.writeBuffer();
  await writeFile(file, await normalizeWorkbookImages(Buffer.from(buffer)));

  const latestFile = path.join(EVIDENCE_ROOT, "e2e-evidence.xlsx");
  await copyFile(file, latestFile);

  return {
    file,
    latestFile,
    caseCount: cases.length,
    stepCount: totalSteps,
    imageCount,
    failedCount: cases.filter((item) => item.status !== "passed").length,
  };
}
