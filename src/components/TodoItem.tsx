"use client";

import type { Todo } from "@/lib/todos";

export interface TodoItemProps {
  todo: Todo;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}

export function TodoItem({ todo, onToggle, onRemove }: TodoItemProps) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={() => onToggle(todo.id)}
        aria-label={`${todo.title} の完了状態`}
        className="h-5 w-5 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-300"
      />
      <span
        className={
          todo.completed
            ? "flex-1 truncate text-sm text-slate-400 line-through"
            : "flex-1 truncate text-sm text-slate-800"
        }
      >
        {todo.title}
      </span>
      <button
        type="button"
        onClick={() => onRemove(todo.id)}
        aria-label={`${todo.title} を削除`}
        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus:ring-2 focus:ring-red-200 focus:outline-none"
      >
        削除
      </button>
    </li>
  );
}
