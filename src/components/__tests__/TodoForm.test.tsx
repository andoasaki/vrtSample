import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MAX_TITLE_LENGTH } from "@/lib/todos";

import { TodoForm } from "../TodoForm";

describe("TodoForm", () => {
  it("ラベルと入力欄が関連付いている", () => {
    render(<TodoForm onAdd={vi.fn()} />);

    expect(screen.getByLabelText("新しいタスク")).toBeInTheDocument();
  });

  it("入力して追加するとトリムしたタイトルで onAdd が呼ばれ、入力欄が空になる", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<TodoForm onAdd={onAdd} />);

    const input = screen.getByLabelText("新しいタスク");
    await user.type(input, "  牛乳を買う  ");
    await user.click(screen.getByRole("button", { name: "追加" }));

    expect(onAdd).toHaveBeenCalledExactlyOnceWith("牛乳を買う");
    expect(input).toHaveValue("");
  });

  it("Enter キーでも追加できる", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<TodoForm onAdd={onAdd} />);

    await user.type(screen.getByLabelText("新しいタスク"), "議事録を共有する{Enter}");

    expect(onAdd).toHaveBeenCalledExactlyOnceWith("議事録を共有する");
  });

  it("空のまま追加するとエラーが表示され、onAdd は呼ばれない", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<TodoForm onAdd={onAdd} />);

    await user.click(screen.getByRole("button", { name: "追加" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "タスク名を入力してください",
    );
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByLabelText("新しいタスク")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it(`${MAX_TITLE_LENGTH + 1}文字を超えるとエラーが表示される`, async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<TodoForm onAdd={onAdd} />);

    await user.type(
      screen.getByLabelText("新しいタスク"),
      "あ".repeat(MAX_TITLE_LENGTH + 1),
    );
    await user.click(screen.getByRole("button", { name: "追加" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      `タスク名は${MAX_TITLE_LENGTH}文字以内で入力してください`,
    );
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("エラー表示後に文字を入力するとエラーが消える", async () => {
    const user = userEvent.setup();
    render(<TodoForm onAdd={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "追加" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await user.type(screen.getByLabelText("新しいタスク"), "あ");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
