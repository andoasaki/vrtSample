import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Todo } from "@/lib/todos";

import { TodoList } from "../TodoList";

const todos: Todo[] = [
  {
    id: "todo-1",
    title: "牛乳を買う",
    completed: false,
    createdAt: "2026-01-02T03:04:05.000Z",
  },
  {
    id: "todo-2",
    title: "議事録を共有する",
    completed: true,
    createdAt: "2026-01-02T03:05:00.000Z",
  },
];

describe("TodoList", () => {
  it("タスクを一覧表示する", () => {
    render(
      <TodoList
        todos={todos}
        emptyMessage="表示するタスクがありません"
        onToggle={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(screen.getByRole("list", { name: "タスク一覧" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("牛乳を買う")).toBeInTheDocument();
    expect(screen.getByText("議事録を共有する")).toHaveClass("line-through");
  });

  it("完了状態がチェックボックスに反映される", () => {
    render(
      <TodoList
        todos={todos}
        emptyMessage="表示するタスクがありません"
        onToggle={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("checkbox", { name: "牛乳を買う の完了状態" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "議事録を共有する の完了状態" }),
    ).toBeChecked();
  });

  it("チェックすると対象の ID で onToggle が呼ばれる", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <TodoList
        todos={todos}
        emptyMessage="表示するタスクがありません"
        onToggle={onToggle}
        onRemove={vi.fn()}
      />,
    );

    await user.click(
      screen.getByRole("checkbox", { name: "牛乳を買う の完了状態" }),
    );

    expect(onToggle).toHaveBeenCalledExactlyOnceWith("todo-1");
  });

  it("削除ボタンを押すと対象の ID で onRemove が呼ばれる", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(
      <TodoList
        todos={todos}
        emptyMessage="表示するタスクがありません"
        onToggle={vi.fn()}
        onRemove={onRemove}
      />,
    );

    await user.click(screen.getByRole("button", { name: "議事録を共有する を削除" }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith("todo-2");
  });

  it("タスクが空のときは空状態メッセージを表示する", () => {
    render(
      <TodoList
        todos={[]}
        emptyMessage="表示するタスクがありません"
        onToggle={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(screen.getByText("表示するタスクがありません")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
