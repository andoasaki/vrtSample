import type { Page } from "@playwright/test";

import { addTask, filterButton, toggleTask } from "./support/actions";
import { expect, test } from "./support/evidence";

/**
 * フォーカスリングやマウスホバーなど、実行ごとに揺れうる要素を除いてから撮影する。
 */
async function stabilize(page: Page): Promise<void> {
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    await document.fonts.ready;
  });
}

test.describe("画面の画像回帰", () => {
  test("初期表示", async ({ page, evidence }) => {
    await page.goto("/");

    await evidence.step(
      "初期表示のスクリーンショットを取得する",
      "基準画像と一致する",
      async () => {
        await stabilize(page);
        await expect(page).toHaveScreenshot("initial-empty.png");
      },
    );
  });

  test("タスク追加後", async ({ page, evidence }) => {
    await page.goto("/");
    await addTask(page, "牛乳を買う");
    await addTask(page, "議事録を共有する");

    await evidence.step(
      "2件追加した状態のスクリーンショットを取得する",
      "基準画像と一致する",
      async () => {
        await stabilize(page);
        await expect(page).toHaveScreenshot("tasks-added.png");
      },
    );
  });

  test("完了状態", async ({ page, evidence }) => {
    await page.goto("/");
    await addTask(page, "牛乳を買う");
    await addTask(page, "議事録を共有する");
    await toggleTask(page, "牛乳を買う");

    await evidence.step(
      "1件を完了にした状態のスクリーンショットを取得する",
      "基準画像と一致する",
      async () => {
        await stabilize(page);
        await expect(page).toHaveScreenshot("task-completed.png");
      },
    );
  });

  test("未完了で絞り込んだ状態", async ({ page, evidence }) => {
    await page.goto("/");
    await addTask(page, "未完了のタスク");
    await addTask(page, "完了したタスク");
    await toggleTask(page, "完了したタスク");
    await filterButton(page, "未完了").click();

    await evidence.step(
      "未完了で絞り込んだ状態のスクリーンショットを取得する",
      "基準画像と一致する",
      async () => {
        await stabilize(page);
        await expect(page).toHaveScreenshot("filter-active.png");
      },
    );
  });

  test("バリデーションエラー表示", async ({ page, evidence }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "追加", exact: true }).click();

    await evidence.step(
      "空入力でエラーを表示した状態のスクリーンショットを取得する",
      "基準画像と一致する",
      async () => {
        await stabilize(page);
        await expect(page).toHaveScreenshot("validation-error.png");
      },
    );
  });
});
