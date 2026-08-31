import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AttemptRunner } from "./attempt-runner";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

const initialData = {
  attemptId: "attempt-1",
  status: "IN_PROGRESS",
  title: "آزمون زبان",
  currentQuestionOrder: 0,
  submitted: false,
  totalQuestions: 1,
  answeredCount: 0,
  question: {
    id: "question-1",
    displayOrder: 0,
    prompt: "پاسخ مناسب را انتخاب کنید.",
    supportingText: null,
    media: null,
    options: [
      { id: "option-1", label: "1", content: "گزینه یک" },
      { id: "option-2", label: "2", content: "گزینه دو" },
      { id: "option-3", label: "3", content: "گزینه سه" },
      { id: "option-4", label: "4", content: "گزینه چهار" },
    ],
    selectedOptionId: null,
  },
};

describe("AttemptRunner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replace.mockReset();
  });

  it("preserves attempt context and the selected answer after a recoverable save failure", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("ارتباط با سرور برقرار نشد."))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    render(<AttemptRunner attemptId="attempt-1" initialData={initialData} />);

    fireEvent.click(screen.getByRole("radio", { name: /گزینه دو/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "ارتباط با سرور برقرار نشد.",
    );
    expect(screen.getByRole("heading", { name: "سؤال 1 از 1" })).toBeVisible();
    expect(screen.getByRole("radio", { name: /گزینه دو/ })).toBeChecked();
    expect(screen.getByText("پیشرفت: 0 از 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /گزینه سه/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(screen.getByRole("radio", { name: /گزینه سه/ })).toBeChecked();
  });
});
