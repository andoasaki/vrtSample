import { mkdir, rm } from "node:fs/promises";

import { EVIDENCE_ROOT, RAW_DIR, SCREENSHOT_DIR } from "./evidence-files";

export default async function globalSetup(): Promise<void> {
  // 前回実行分のエビデンスを破棄して、今回の実行結果だけを残す
  await rm(EVIDENCE_ROOT, { recursive: true, force: true });
  await mkdir(RAW_DIR, { recursive: true });
  await mkdir(SCREENSHOT_DIR, { recursive: true });
}
