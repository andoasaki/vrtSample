import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { TodoApp } from "../TodoApp";

async function addTask(user: UserEvent, title: string) {
  await user.type(screen.getByLabelText("新しいタスク"), title);
  await user.click(screen.getByRole("button", { name: "追加" }));
}

describe("TodoApp", () => {
  it("初期状態では空状態メッセージと 0 件のサマリーを表示する", () => {
    render(<TodoApp />);

    expect(screen.getByText("表示するタスクがありません")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("未完了 0 件 / 全 0 件");
  });

  it("タスクを追加すると一覧と件数に反映される", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    await addTask(user, "牛乳を買う");
    await addTask(user, "議事録を共有する");

    const list = screen.getByRole("list", { name: "タスク一覧" });
    expect(list).toHaveTextContent("牛乳を買う");
    expect(list).toHaveTextContent("議事録を共有する");
    expect(screen.getByRole("status")).toHaveTextContent("未完了 2 件 / 全 2 件");
  });

  it("チェックすると完了状態と未完了件数が変わる", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await addTask(user, "牛乳を買う");

    await user.click(
      screen.getByRole("checkbox", { name: "牛乳を買う の完了状態" }),
    );

    expect(
      screen.getByRole("checkbox", { name: "牛乳を買う の完了状態" }),
    ).toBeChecked();
    expect(screen.getByText("牛乳を買う")).toHaveClass("line-through");
    expect(screen.getByRole("status")).toHaveTextContent("未完了 0 件 / 全 1 件");
  });

  it("絞り込みボタンで表示するタスクを切り替えられる", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await addTask(user, "未完了のタスク");
    await addTask(user, "完了したタスク");
    await user.click(
      screen.getByRole("checkbox", { name: "完了したタスク の完了状態" }),
    );

    await user.click(screen.getByRole("button", { name: /^未完了（/ }));
    expect(screen.getByText("未完了のタスク")).toBeInTheDocument();
    expect(screen.queryByText("完了したタスク")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^完了（/ }));
    expect(screen.getByText("完了したタスク")).toBeInTheDocument();
    expect(screen.queryByText("未完了のタスク")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^すべて（/ }));
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("削除すると一覧と件数から取り除かれる", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await addTask(user, "削除するタスク");

    await user.click(
      screen.getByRole("button", { name: "削除するタスク を削除" }),
    );

    expect(screen.queryByText("削除するタスク")).not.toBeInTheDocument();
    expect(screen.getByText("表示するタスクがありません")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("未完了 0 件 / 全 0 件");
  });

  it("絞り込みごとに空状態メッセージが変わる", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    await user.click(screen.getByRole("button", { name: /^未完了（/ }));
    expect(screen.getByText("未完了のタスクはありません")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^完了（/ }));
    expect(
      screen.getByText("完了したタスクはまだありません"),
    ).toBeInTheDocument();
  });
});
