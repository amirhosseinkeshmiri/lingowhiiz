import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AttemptRunner } from "./attempt-runner";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

function attemptData({
  order = 0,
  totalQuestions = 1,
  selectedOptionId = null,
  prompt = "We ___ TV last night.",
}: {
  order?: number;
  totalQuestions?: number;
  selectedOptionId?: string | null;
  prompt?: string;
} = {}) {
  return {
    attemptId: "attempt-1",
    status: "IN_PROGRESS",
    title: "آزمون زبان انگلیسی",
    currentQuestionOrder: order,
    submitted: false,
    totalQuestions,
    answeredCount: selectedOptionId ? 1 : 0,
    question: {
      id: `question-${order + 1}`,
      displayOrder: order,
      prompt,
      supportingText: "Choose the best answer.",
      media: null,
      options: [
        { id: "option-1", label: "A", content: "watch" },
        { id: "option-2", label: "B", content: "watches" },
        { id: "option-3", label: "C", content: "watched" },
        { id: "option-4", label: "D", content: "watching" },
      ],
      selectedOptionId,
    },
  };
}

describe("AttemptRunner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replace.mockReset();
  });

  it("renders a centered question hierarchy with accessible progress and answer cards", () => {
    const { container } = render(
      <AttemptRunner attemptId="attempt-1" initialData={attemptData()} />,
    );

    expect(
      screen.getByRole("heading", { name: "آزمون زبان انگلیسی", level: 1 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "We ___ TV last night.", level: 2 }),
    ).toHaveAttribute("dir", "auto");
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(container.querySelectorAll(".placement-option")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: /watched/ })).not.toBeChecked();

    const progress = screen.getByRole("progressbar", {
      name: "پیشرفت آزمون",
    });
    expect(progress).toHaveAttribute("aria-valuemin", "0");
    expect(progress).toHaveAttribute("aria-valuemax", "1");
    expect(progress).toHaveAttribute("aria-valuenow", "1");
    expect(progress).toHaveAttribute("aria-valuetext", "سؤال ۱ از ۱");
    expect(
      screen.queryByRole("button", { name: "سؤال قبلی" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "ثبت آزمون و مشاهده نتیجه" }),
    ).toBeDisabled();
  });

  it("selects the entire option card and announces the saved state", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    render(<AttemptRunner attemptId="attempt-1" initialData={attemptData()} />);

    fireEvent.click(screen.getByText("watched"));

    expect(screen.getByRole("radio", { name: /watched/ })).toBeChecked();
    expect(await screen.findByText("پاسخ ذخیره شد")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "ثبت آزمون و مشاهده نتیجه" }),
    ).toBeEnabled();
  });

  it("preserves the selected answer and offers retry after a save failure", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("ارتباط با سرور برقرار نشد."))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    render(<AttemptRunner attemptId="attempt-1" initialData={attemptData()} />);
    fireEvent.click(screen.getByRole("radio", { name: /watches/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "ارتباط با سرور برقرار نشد.",
    );
    expect(screen.getByRole("radio", { name: /watches/ })).toBeChecked();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "پاسخ انتخاب‌شده روی همین صفحه حفظ شده است.",
    );

    fireEvent.click(screen.getByRole("button", { name: "تلاش مجدد" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("پاسخ ذخیره شد")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows resume context and supports previous and next navigation", async () => {
    const nextQuestion = attemptData({
      order: 2,
      totalQuestions: 3,
      selectedOptionId: "option-3",
      prompt: "This is the final question.",
    });
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(nextQuestion), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    render(
      <AttemptRunner
        attemptId="attempt-1"
        initialData={attemptData({
          order: 1,
          totalQuestions: 3,
          selectedOptionId: "option-3",
        })}
      />,
    );

    expect(screen.getByText("ادامه آزمون از سؤال ۲")).toBeVisible();
    expect(screen.getByRole("button", { name: "سؤال قبلی" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "سؤال بعدی" }));

    expect(
      await screen.findByRole("heading", {
        name: "This is the final question.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "ثبت آزمون و مشاهده نتیجه" }),
    ).toBeEnabled();
  });
});
