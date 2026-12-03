import { buildEvidenceWorkbook } from "./excel";

async function main(): Promise<void> {
  const result = await buildEvidenceWorkbook();
  if (!result) {
    console.warn("[evidence] エビデンス対象のテスト結果がありませんでした");
    return;
  }
  console.log(
    `[evidence] ${result.caseCount} ケース / ${result.stepCount} ステップ / 画像 ${result.imageCount} 枚`,
  );
  console.log(`[evidence] 生成: ${result.file}`);
}

main().catch((error: unknown) => {
  console.error("[evidence] 生成に失敗しました", error);
  process.exitCode = 1;
});
