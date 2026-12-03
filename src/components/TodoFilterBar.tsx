"use client";

import type { TodoFilter } from "@/lib/todos";

export interface TodoFilterBarProps {
  filter: TodoFilter;
  counts: Record<TodoFilter, number>;
  onChange: (filter: TodoFilter) => void;
}

const OPTIONS: ReadonlyArray<{ value: TodoFilter; label: string }> = [
  { value: "all", label: "すべて" },
  { value: "active", label: "未完了" },
  { value: "completed", label: "完了" },
];

export function TodoFilterBar({ filter, counts, onChange }: TodoFilterBarProps) {
  return (
    <div
      role="group"
      aria-label="タスクの絞り込み"
      className="flex items-center gap-1 border-b border-slate-200 px-5 py-3"
    >
      {OPTIONS.map((option) => {
        const active = filter === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            aria-label={`${option.label}（${counts[option.value]}件）`}
            onClick={() => onChange(option.value)}
            className={[
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100",
            ].join(" ")}
          >
            <span>{option.label}</span>
            <span
              aria-hidden="true"
              className={[
                "rounded-full px-1.5 text-xs tabular-nums",
                active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500",
              ].join(" ")}
            >
              {counts[option.value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
