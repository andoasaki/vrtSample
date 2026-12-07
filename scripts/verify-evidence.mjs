import path from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import ExcelJS from "exceljs";
import JSZip from "jszip";

const { Workbook } = ExcelJS;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "evidence", "e2e-evidence.xlsx");

function fail(message) {
  console.error(`[verify] NG: ${message}`);
  process.exitCode = 1;
}

function parseCount(value) {
  const matched = String(value ?? "").match(/\d+/);
  return matched ? Number(matched[0]) : Number.NaN;
}

const workbook = new Workbook();
await workbook.xlsx.readFile(file);

const summary = workbook.getWorksheet("サマリー");
if (!summary) {
  fail("サマリーシートが存在しません");
  process.exit(1);
}

const declaredCases = parseCount(summary.getCell("C4").value);
const imagesMatch = String(summary.getCell("C5").value ?? "").match(
  /スクリーンショット\s*(\d+)\s*枚/,
);
const declaredImages = imagesMatch ? Number(imagesMatch[1]) : Number.NaN;
const detailSheets = workbook.worksheets.filter((sheet) => sheet.name !== "サマリー");

const imageCounts = detailSheets.map((sheet) => ({
  name: sheet.name,
  images: sheet.getImages().length,
}));
const totalImages = imageCounts.reduce((sum, item) => sum + item.images, 0);

for (const item of imageCounts) {
  if (item.images === 0) {
    fail(`シート「${item.name}」にスクリーンショットがありません`);
  }
}

if (detailSheets.length !== declaredCases) {
  fail(`ケース数が一致しません (サマリー: ${declaredCases}, 詳細: ${detailSheets.length})`);
}
if (totalImages !== declaredImages) {
  fail(`画像枚数が一致しません (サマリー: ${declaredImages}, 実体: ${totalImages})`);
}

// iBizOffice など一部のビューアは xdr:spPr/a:xfrm/a:ext を参照するため、
// ExcelJS が出力する 0x0 のまま残っていないか検査する。
const zip = await JSZip.loadAsync(await readFile(file));
const drawingNames = Object.keys(zip.files).filter((name) =>
  /^xl\/drawings\/drawing\d+\.xml$/.test(name),
);
let anchorCount = 0;
const brokenAnchors = [];
for (const name of drawingNames) {
  const entry = zip.file(name);
  if (!entry) {
    continue;
  }
  const xml = await entry.async("string");
  for (const match of xml.matchAll(
    /<xdr:oneCellAnchor\b[^>]*>([\s\S]*?)<\/xdr:oneCellAnchor>/g,
  )) {
    const body = match[1];
    const anchorExt = body.match(/<xdr:ext cx="(\d+)" cy="(\d+)"/);
    if (!anchorExt) {
      continue;
    }
    anchorCount += 1;
    const shapeExt = body.match(/<a:ext cx="(\d+)" cy="(\d+)"/);
    const normalized =
      shapeExt !== null &&
      shapeExt[1] === anchorExt[1] &&
      shapeExt[2] === anchorExt[2] &&
      shapeExt[1] !== "0" &&
      shapeExt[2] !== "0";
    if (!normalized) {
      brokenAnchors.push(name);
    }
  }
}

if (brokenAnchors.length > 0) {
  const unique = [...new Set(brokenAnchors)];
  fail(
    `画像の実サイズが drawing XML に反映されていません (${unique.join(", ")})`,
  );
}

console.log(`[verify] ファイル: ${file}`);
console.log(`[verify] シート数: ${workbook.worksheets.length} (サマリー + ${detailSheets.length})`);
console.log(`[verify] 画像枚数: ${totalImages}`);
for (const item of imageCounts) {
  console.log(`  - ${item.name}: ${item.images} 枚`);
}
console.log(`[verify] 画像アンカー: ${anchorCount} 件（実サイズ反映済み）`);

if (process.exitCode === 1) {
  process.exit(process.exitCode);
}

console.log("[verify] OK: エビデンスExcelの構成を確認しました");
