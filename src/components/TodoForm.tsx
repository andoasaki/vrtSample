"use client";

import { useId, useState, type ChangeEvent, type FormEvent } from "react";

import { MAX_TITLE_LENGTH, validateTitle } from "@/lib/todos";

export interface TodoFormProps {
  onAdd: (title: string) => void;
}

export function TodoForm({ onAdd }: TodoFormProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = validateTitle(title);
    if (message) {
      setError(message);
      return;
    }
    onAdd(title.trim());
    setTitle("");
    setError(null);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setTitle(event.target.value);
    if (error) {
      setError(null);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="タスク追加"
      className="border-b border-slate-200 p-5"
    >
      <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
        新しいタスク
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={inputId}
          name="title"
          type="text"
          value={title}
          onChange={handleChange}
          placeholder="例: テスト計画を書く"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hintId}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
        />
        <button
          type="submit"
          className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus:ring-2 focus:ring-blue-300 focus:outline-none"
        >
          追加
        </button>
      </div>
      <p id={hintId} className={error ? "sr-only" : "mt-2 text-xs text-slate-400"}>
        {MAX_TITLE_LENGTH}文字以内で入力してください
      </p>
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </form>
  );
}
