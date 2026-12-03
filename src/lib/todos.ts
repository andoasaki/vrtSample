export type TodoFilter = "all" | "active" | "completed";

export interface Todo {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export const MAX_TITLE_LENGTH = 50;

/**
 * 入力されたタスク名を検証し、問題があればエラーメッセージを返す。
 */
export function validateTitle(raw: string): string | null {
  const title = raw.trim();
  if (title.length === 0) {
    return "タスク名を入力してください";
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return `タスク名は${MAX_TITLE_LENGTH}文字以内で入力してください`;
  }
  return null;
}

export function createId(): string {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject && typeof cryptoObject.randomUUID === "function") {
    return cryptoObject.randomUUID();
  }
  return `todo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface CreateTodoOptions {
  id?: string;
  now?: Date;
}

/**
 * タスクを1件生成する。不正なタイトルの場合は Error を投げる。
 */
export function createTodo(title: string, options: CreateTodoOptions = {}): Todo {
  const error = validateTitle(title);
  if (error) {
    throw new Error(error);
  }
  return {
    id: options.id ?? createId(),
    title: title.trim(),
    completed: false,
    createdAt: (options.now ?? new Date()).toISOString(),
  };
}

/**
 * 既存の配列を変更せず、新しいタスクを追加した配列を返す。
 */
export function addTodo(
  todos: readonly Todo[],
  title: string,
  options: CreateTodoOptions = {},
): Todo[] {
  return [...todos, createTodo(title, options)];
}

export function toggleTodo(todos: readonly Todo[], id: string): Todo[] {
  return todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo,
  );
}

export function removeTodo(todos: readonly Todo[], id: string): Todo[] {
  return todos.filter((todo) => todo.id !== id);
}

export function filterTodos(todos: readonly Todo[], filter: TodoFilter): Todo[] {
  switch (filter) {
    case "active":
      return todos.filter((todo) => !todo.completed);
    case "completed":
      return todos.filter((todo) => todo.completed);
    case "all":
    default:
      return [...todos];
  }
}

export function countRemaining(todos: readonly Todo[]): number {
  return todos.filter((todo) => !todo.completed).length;
}

export function countCompleted(todos: readonly Todo[]): number {
  return todos.filter((todo) => todo.completed).length;
}
