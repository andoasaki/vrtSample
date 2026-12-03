"use client";

import { useMemo, useState } from "react";

import {
  addTodo,
  countCompleted,
  countRemaining,
  filterTodos,
  removeTodo,
  toggleTodo,
  type Todo,
  type TodoFilter,
} from "@/lib/todos";

import { TodoFilterBar } from "./TodoFilterBar";
import { TodoForm } from "./TodoForm";
import { TodoList } from "./TodoList";

const EMPTY_MESSAGES: Record<TodoFilter, string> = {
  all: "表示するタスクがありません",
  active: "未完了のタスクはありません",
  completed: "完了したタスクはまだありません",
};

export function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<TodoFilter>("all");

  const visibleTodos = useMemo(() => filterTodos(todos, filter), [todos, filter]);
  const remaining = countRemaining(todos);
  const counts: Record<TodoFilter, number> = {
    all: todos.length,
    active: remaining,
    completed: countCompleted(todos),
  };

  function handleAdd(title: string) {
    setTodos((current) => addTodo(current, title));
  }

  function handleToggle(id: string) {
    setTodos((current) => toggleTodo(current, id));
  }

  function handleRemove(id: string) {
    setTodos((current) => removeTodo(current, id));
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-blue-600 uppercase">
          VRT Sample
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          タスク管理
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Next.js のテスト自動化サンプルです。単体テスト・コンポーネントテスト・E2E
          テストをこの画面で確認できます。
        </p>
      </header>

      <section
        aria-labelledby="todo-panel-heading"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <h2 id="todo-panel-heading" className="sr-only">
          タスク
        </h2>
        <TodoForm onAdd={handleAdd} />
        <TodoFilterBar filter={filter} counts={counts} onChange={setFilter} />
        <TodoList
          todos={visibleTodos}
          emptyMessage={EMPTY_MESSAGES[filter]}
          onToggle={handleToggle}
          onRemove={handleRemove}
        />
        <p
          role="status"
          aria-live="polite"
          className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-right text-xs text-slate-500"
        >
          未完了 {remaining} 件 / 全 {todos.length} 件
        </p>
      </section>

      <p className="mt-6 text-center text-xs text-slate-400">
        スクリーンショットは実行のたびに Excel エビデンスへ保存されます。
      </p>
    </main>
  );
}
