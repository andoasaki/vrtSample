import { describe, expect, it, vi } from "vitest";

import {
  addTodo,
  countCompleted,
  countRemaining,
  createTodo,
  createId,
  filterTodos,
  MAX_TITLE_LENGTH,
  removeTodo,
  toggleTodo,
  validateTitle,
  type Todo,
} from "./todos";

const fixedNow = new Date("2026-01-02T03:04:05.000Z");

function makeTodo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: "todo-1",
    title: "牛乳を買う",
    completed: false,
    createdAt: fixedNow.toISOString(),
    ...overrides,
  };
}

describe("validateTitle", () => {
  it("前後の空白を除いて有効なタイトルなら null を返す", () => {
    expect(validateTitle("  牛乳を買う  ")).toBeNull();
  });

  it("空文字はエラーを返す", () => {
    expect(validateTitle("")).toBe("タスク名を入力してください");
  });

  it("空白のみはエラーを返す", () => {
    expect(validateTitle("   \t\n ")).toBe("タスク名を入力してください");
  });

  it(`${MAX_TITLE_LENGTH}文字ちょうどは許可する`, () => {
    expect(validateTitle("あ".repeat(MAX_TITLE_LENGTH))).toBeNull();
  });

  it(`${MAX_TITLE_LENGTH + 1}文字はエラーを返す`, () => {
    expect(validateTitle("あ".repeat(MAX_TITLE_LENGTH + 1))).toBe(
      `タスク名は${MAX_TITLE_LENGTH}文字以内で入力してください`,
    );
  });

  it("前後の空白は文字数に含めない", () => {
    const title = `  ${"あ".repeat(MAX_TITLE_LENGTH)}  `;
    expect(validateTitle(title)).toBeNull();
  });
});

describe("createId", () => {
  it("randomUUID が使えない環境でも代替 ID を生成する", () => {
    vi.stubGlobal("crypto", undefined);
    try {
      expect(createId()).toMatch(/^todo-/);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("createTodo", () => {
  it("タイトルをトリムして未完了のタスクを生成する", () => {
    const todo = createTodo("  資料を作成する  ", {
      id: "todo-9",
      now: fixedNow,
    });

    expect(todo).toEqual({
      id: "todo-9",
      title: "資料を作成する",
      completed: false,
      createdAt: fixedNow.toISOString(),
    });
  });

  it("ID と作成日時の既定値が設定される", () => {
    const todo = createTodo("自動採番の確認");

    expect(todo.id).toMatch(/\S+/);
    expect(Number.isNaN(Date.parse(todo.createdAt))).toBe(false);
  });

  it("不正なタイトルは Error を投げる", () => {
    expect(() => createTodo("   ")).toThrowError("タスク名を入力してください");
  });
});

describe("addTodo", () => {
  it("末尾に新しいタスクを追加した新しい配列を返す", () => {
    const before = [makeTodo()];

    const after = addTodo(before, "議事録を共有する", {
      id: "todo-2",
      now: fixedNow,
    });

    expect(after).toHaveLength(2);
    expect(after[1]).toMatchObject({
      id: "todo-2",
      title: "議事録を共有する",
      completed: false,
    });
    expect(before).toHaveLength(1);
    expect(after).not.toBe(before);
  });

  it("空の配列からでも追加できる", () => {
    const after = addTodo([], "最初のタスク", { id: "todo-1", now: fixedNow });

    expect(after).toHaveLength(1);
    expect(after[0]?.title).toBe("最初のタスク");
  });
});

describe("toggleTodo", () => {
  it("指定した ID の完了状態だけを反転する", () => {
    const before = [
      makeTodo(),
      makeTodo({ id: "todo-2", title: "レビューする" }),
    ];

    const after = toggleTodo(before, "todo-2");

    expect(after[0]?.completed).toBe(false);
    expect(after[1]?.completed).toBe(true);
    expect(before[1]?.completed).toBe(false);
  });

  it("存在しない ID の場合は内容を変えない", () => {
    const before = [makeTodo()];

    const after = toggleTodo(before, "unknown");

    expect(after).toEqual(before);
    expect(after).not.toBe(before);
  });
});

describe("removeTodo", () => {
  it("指定した ID のタスクだけを取り除く", () => {
    const before = [makeTodo(), makeTodo({ id: "todo-2", title: "削除対象" })];

    const after = removeTodo(before, "todo-2");

    expect(after).toHaveLength(1);
    expect(after[0]?.id).toBe("todo-1");
    expect(before).toHaveLength(2);
  });

  it("存在しない ID の場合は全件を保持する", () => {
    const before = [makeTodo()];

    expect(removeTodo(before, "unknown")).toEqual(before);
  });
});

describe("filterTodos", () => {
  const todos = [
    makeTodo({ id: "a" }),
    makeTodo({ id: "b", completed: true }),
    makeTodo({ id: "c", completed: true }),
  ];

  it("all はすべて返す", () => {
    expect(filterTodos(todos, "all").map((todo) => todo.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("active は未完了だけ返す", () => {
    expect(filterTodos(todos, "active").map((todo) => todo.id)).toEqual(["a"]);
  });

  it("completed は完了済みだけ返す", () => {
    expect(filterTodos(todos, "completed").map((todo) => todo.id)).toEqual([
      "b",
      "c",
    ]);
  });
});

describe("countRemaining / countCompleted", () => {
  it("未完了件数と完了件数を数える", () => {
    const todos = [
      makeTodo({ id: "a" }),
      makeTodo({ id: "b", completed: true }),
      makeTodo({ id: "c" }),
    ];

    expect(countRemaining(todos)).toBe(2);
    expect(countCompleted(todos)).toBe(1);
  });

  it("空配列ではどちらも 0 件", () => {
    expect(countRemaining([])).toBe(0);
    expect(countCompleted([])).toBe(0);
  });
});
