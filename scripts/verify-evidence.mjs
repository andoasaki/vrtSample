import path from "node:path";
import { fileURLToPath } from "node:url";

import ExcelJS from "exceljs";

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

console.log(`[verify] ファイル: ${file}`);
console.log(`[verify] シート数: ${workbook.worksheets.length} (サマリー + ${detailSheets.length})`);
console.log(`[verify] 画像枚数: ${totalImages}`);
for (const item of imageCounts) {
  console.log(`  - ${item.name}: ${item.images} 枚`);
}

if (process.exitCode === 1) {
  process.exit(process.exitCode);
}

console.log("[verify] OK: エビデンスExcelの構成を確認しました");
