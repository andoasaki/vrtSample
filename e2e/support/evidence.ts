import { mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { test as base, type Page, type TestInfo } from "@playwright/test";

import {
  RAW_DIR,
  SCREENSHOT_DIR,
  type EvidenceCase,
  type EvidenceStatus,
  type EvidenceStep,
} from "./evidence-files";

const ANSI_PATTERN = /\u001b\[[0-9;]*m/g;

function cleanMessage(message: string): string {
  return message.replace(ANSI_PATTERN, "").trim();
}

function messageOf(error: unknown): string {
  if (error instanceof Error) {
    return cleanMessage(error.message);
  }
  return cleanMessage(String(error));
}

function mapStatus(status: TestInfo["status"]): EvidenceStatus {
  return status ?? "interrupted";
}

export class EvidenceRecorder {
  private readonly steps: EvidenceStep[] = [];
  private readonly caseDir: string;
  private readonly startedAt = Date.now();
  private finalized = false;

  constructor(
    private readonly page: Page,
    private readonly testInfo: TestInfo,
  ) {
    this.caseDir = path.join(SCREENSHOT_DIR, testInfo.testId);
  }

  /**
   * 操作を実行し、その結果のスクリーンショットをエビデンスとして保存する。
   * action が失敗した場合は失敗状態で保存したうえで例外を再送出する。
   */
  async step(
    title: string,
    expected: string,
    action?: () => Promise<void>,
  ): Promise<void> {
    const no = this.steps.length + 1;
    try {
      await action?.();
    } catch (error) {
      await this.capture({
        no,
        title,
        expected,
        status: "failed",
        error: messageOf(error),
      });
      throw error;
    }
    await this.capture({ no, title, expected, status: "passed" });
  }

  private async capture(
    step: Omit<EvidenceStep, "timestamp" | "screenshot">,
  ): Promise<void> {
    const file = path.join(
      this.caseDir,
      `step-${String(step.no).padStart(2, "0")}.png`,
    );
    let screenshot: string | null = file;

    try {
      await mkdir(this.caseDir, { recursive: true });
      // ホバー状態が写り込まないよう、カーソルを画面外へ移動してから撮影する
      await this.page.mouse.move(0, 0);
      await this.page.screenshot({
        path: file,
        animations: "disabled",
        caret: "hide",
      });
    } catch {
      screenshot = null;
    }

    this.steps.push({
      ...step,
      timestamp: new Date().toISOString(),
      screenshot,
    });
  }

  async finalize(): Promise<void> {
    if (this.finalized) {
      return;
    }
    this.finalized = true;

    const status = this.testInfo.status;
    const failed = status !== "passed" && status !== "skipped";

    // ステップ外（expect など）で失敗した場合も、失敗時の画面を残す
    if (failed && !this.steps.some((step) => step.status === "failed")) {
      await this.capture({
        no: this.steps.length + 1,
        title: "失敗時の画面",
        expected: "テストが正常に完了する",
        status: "failed",
        error: this.testInfo.errors
          .map((error) => cleanMessage(error.message ?? "不明なエラー"))
          .join("\n"),
      });
    }

    let userAgent = "";
    let browserVersion = "";
    try {
      userAgent = await this.page.evaluate(() => navigator.userAgent);
      browserVersion = this.page.context().browser()?.version() ?? "";
    } catch {
      // ページが既に閉じられている場合は空のまま記録する
    }

    const manifest: EvidenceCase = {
      id: this.testInfo.testId,
      title: this.testInfo.title,
      file: path.relative(process.cwd(), this.testInfo.file),
      line: this.testInfo.line,
      project: this.testInfo.project.name,
      status: mapStatus(status),
      startedAt: new Date(this.startedAt).toISOString(),
      durationMs: Date.now() - this.startedAt,
      retry: this.testInfo.retry,
      browser: browserVersion,
      userAgent,
      errors: this.testInfo.errors.map((error) =>
        cleanMessage(error.message ?? "不明なエラー"),
      ),
      steps: this.steps,
    };

    await mkdir(RAW_DIR, { recursive: true });
    const target = path.join(RAW_DIR, `${this.testInfo.testId}.json`);
    const temporary = `${target}.tmp`;
    await writeFile(temporary, JSON.stringify(manifest, null, 2), "utf8");
    await rename(temporary, target);
  }
}

export const test = base.extend<{ evidence: EvidenceRecorder }>({
  evidence: async ({ page }, provide, testInfo) => {
    const recorder = new EvidenceRecorder(page, testInfo);
    await provide(recorder);
    await recorder.finalize();
  },
});

export { expect } from "@playwright/test";
