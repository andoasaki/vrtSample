"use client";

import type { Todo } from "@/lib/todos";

import { TodoItem } from "./TodoItem";

export interface TodoListProps {
  todos: readonly Todo[];
  emptyMessage: string;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}

export function TodoList({ todos, emptyMessage, onToggle, onRemove }: TodoListProps) {
  if (todos.length === 0) {
    return <p className="px-5 py-12 text-center text-sm text-slate-500">{emptyMessage}</p>;
  }

  return (
    <ul aria-label="タスク一覧" className="divide-y divide-slate-100">
      {todos.map((todo) => (
        <TodoItem key={todo.id} todo={todo} onToggle={onToggle} onRemove={onRemove} />
      ))}
    </ul>
  );
}
