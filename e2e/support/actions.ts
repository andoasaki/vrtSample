import { expect, type Page } from "@playwright/test";

export async function addTask(page: Page, title: string): Promise<void> {
  await page.getByLabel("新しいタスク").fill(title);
  await page.getByRole("button", { name: "追加", exact: true }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: title }),
  ).toBeVisible();
}

export function filterButton(
  page: Page,
  label: "すべて" | "未完了" | "完了",
) {
  return page.getByRole("button", {
    name: new RegExp(`^${label}（\\d+件）$`),
  });
}

export async function toggleTask(page: Page, title: string): Promise<void> {
  await page.getByRole("checkbox", { name: `${title} の完了状態` }).click();
}

export async function deleteTask(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: `${title} を削除` }).click();
}

/**
 * Next.js のルートアナウンサーも role="alert" を持つため、フォーム内に限定する。
 */
export function formError(page: Page) {
  return page
    .getByRole("form", { name: "タスク追加" })
    .getByRole("alert");
}
