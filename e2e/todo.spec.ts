import {
  addTask,
  deleteTask,
  filterButton,
  formError,
  toggleTask,
} from "./support/actions";
import { expect, test } from "./support/evidence";

test.describe("タスク管理の操作", () => {
  test("タスクを2件追加できる", async ({ page, evidence }) => {
    await page.goto("/");

    await evidence.step(
      "初期表示を確認する",
      "タスクが0件で空状態メッセージが表示される",
      async () => {
        await expect(page.getByText("表示するタスクがありません")).toBeVisible();
        await expect(page.getByRole("status")).toHaveText(
          "未完了 0 件 / 全 0 件",
        );
      },
    );

    await evidence.step(
      "1件目のタスク名を入力する",
      "入力欄に「牛乳を買う」が入力される",
      async () => {
        await page.getByLabel("新しいタスク").fill("牛乳を買う");
        await expect(page.getByLabel("新しいタスク")).toHaveValue("牛乳を買う");
      },
    );

    await evidence.step(
      "追加ボタンを押す",
      "一覧に1件目のタスクが追加される",
      async () => {
        await page.getByRole("button", { name: "追加", exact: true }).click();
        await expect(page.getByRole("listitem")).toHaveCount(1);
      },
    );

    await evidence.step(
      "2件目のタスクを追加する",
      "一覧に2件表示され、未完了件数が2件になる",
      async () => {
        await addTask(page, "議事録を共有する");
        await expect(page.getByRole("listitem")).toHaveCount(2);
        await expect(page.getByRole("status")).toHaveText(
          "未完了 2 件 / 全 2 件",
        );
      },
    );
  });

  test("完了状態を切り替えられる", async ({ page, evidence }) => {
    await page.goto("/");
    await addTask(page, "牛乳を買う");
    await addTask(page, "議事録を共有する");

    await evidence.step(
      "1件目のチェックボックスを押す",
      "打ち消し線が付き、未完了件数が1件になる",
      async () => {
        await toggleTask(page, "牛乳を買う");
        await expect(
          page.getByRole("checkbox", { name: "牛乳を買う の完了状態" }),
        ).toBeChecked();
        await expect(page.getByText("牛乳を買う")).toHaveClass(/line-through/);
        await expect(page.getByRole("status")).toHaveText(
          "未完了 1 件 / 全 2 件",
        );
      },
    );

    await evidence.step(
      "もう一度チェックして未完了に戻す",
      "打ち消し線が消え、未完了件数が2件に戻る",
      async () => {
        await toggleTask(page, "牛乳を買う");
        await expect(
          page.getByRole("checkbox", { name: "牛乳を買う の完了状態" }),
        ).not.toBeChecked();
        await expect(page.getByText("牛乳を買う")).not.toHaveClass(
          /line-through/,
        );
        await expect(page.getByRole("status")).toHaveText(
          "未完了 2 件 / 全 2 件",
        );
      },
    );
  });

  test("未完了・完了で絞り込める", async ({ page, evidence }) => {
    await page.goto("/");
    await addTask(page, "未完了のタスク");
    await addTask(page, "完了したタスク");
    await toggleTask(page, "完了したタスク");

    await evidence.step(
      "「未完了」で絞り込む",
      "完了済みのタスクが非表示になる",
      async () => {
        await filterButton(page, "未完了").click();
        await expect(page.getByRole("listitem")).toHaveCount(1);
        await expect(page.getByText("未完了のタスク")).toBeVisible();
        await expect(page.getByText("完了したタスク")).toHaveCount(0);
        await expect(filterButton(page, "未完了")).toHaveAttribute(
          "aria-pressed",
          "true",
        );
      },
    );

    await evidence.step(
      "「完了」で絞り込む",
      "完了済みのタスクだけが表示される",
      async () => {
        await filterButton(page, "完了").click();
        await expect(page.getByRole("listitem")).toHaveCount(1);
        await expect(page.getByText("完了したタスク")).toBeVisible();
        await expect(page.getByText("未完了のタスク")).toHaveCount(0);
      },
    );

    await evidence.step(
      "「すべて」に戻す",
      "2件すべてが表示される",
      async () => {
        await filterButton(page, "すべて").click();
        await expect(page.getByRole("listitem")).toHaveCount(2);
      },
    );
  });

  test("タスクを削除できる", async ({ page, evidence }) => {
    await page.goto("/");
    await addTask(page, "残すタスク");
    await addTask(page, "削除するタスク");

    await evidence.step(
      "削除ボタンを押す",
      "対象のタスクだけが一覧から消える",
      async () => {
        await deleteTask(page, "削除するタスク");
        await expect(page.getByRole("listitem")).toHaveCount(1);
        await expect(page.getByText("削除するタスク")).toHaveCount(0);
        await expect(page.getByText("残すタスク")).toBeVisible();
      },
    );

    await evidence.step(
      "最後の1件も削除する",
      "空状態メッセージが表示される",
      async () => {
        await deleteTask(page, "残すタスク");
        await expect(page.getByText("表示するタスクがありません")).toBeVisible();
        await expect(page.getByRole("status")).toHaveText(
          "未完了 0 件 / 全 0 件",
        );
      },
    );
  });

  test("空入力ではエラーが表示される", async ({ page, evidence }) => {
    await page.goto("/");

    await evidence.step(
      "未入力のまま追加ボタンを押す",
      "エラーメッセージが表示され、タスクは追加されない",
      async () => {
        await page.getByRole("button", { name: "追加", exact: true }).click();
        await expect(formError(page)).toHaveText(
          "タスク名を入力してください",
        );
        await expect(page.getByRole("listitem")).toHaveCount(0);
        await expect(page.getByLabel("新しいタスク")).toHaveAttribute(
          "aria-invalid",
          "true",
        );
      },
    );

    await evidence.step(
      "文字を入力する",
      "エラーメッセージが消える",
      async () => {
        await page.getByLabel("新しいタスク").fill("入力し直したタスク");
        await expect(formError(page)).toHaveCount(0);
      },
    );
  });

  test("50文字を超えるとエラーが表示される", async ({ page, evidence }) => {
    await page.goto("/");

    await evidence.step(
      "51文字のタスク名で追加する",
      "文字数超過のエラーメッセージが表示される",
      async () => {
        await page.getByLabel("新しいタスク").fill("あ".repeat(51));
        await page.getByRole("button", { name: "追加", exact: true }).click();
        await expect(formError(page)).toHaveText(
          "タスク名は50文字以内で入力してください",
        );
        await expect(page.getByRole("listitem")).toHaveCount(0);
      },
    );
  });
});
