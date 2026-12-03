import { buildEvidenceWorkbook } from "./excel";

export default async function globalTeardown(): Promise<void> {
  const result = await buildEvidenceWorkbook();
  if (!result) {
    console.warn("[evidence] エビデンス対象のテスト結果がありませんでした");
    return;
  }

  console.log(
    `[evidence] ${result.caseCount} ケース / ${result.stepCount} ステップ / 画像 ${result.imageCount} 枚` +
      (result.failedCount > 0 ? ` / 失敗 ${result.failedCount} 件` : " / すべて成功"),
  );
  console.log(`[evidence] 生成: ${result.file}`);
  console.log(`[evidence] 最新版: ${result.latestFile}`);
}
