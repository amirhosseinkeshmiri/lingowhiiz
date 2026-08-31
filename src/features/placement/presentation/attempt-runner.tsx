"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type QuestionDto = {
  id: string;
  displayOrder: number;
  prompt: string;
  supportingText: string | null;
  media: { url: string; alt: string } | null;
  options: Array<{ id: string; label: string; content: string }>;
  selectedOptionId: string | null;
};

type AttemptDto = {
  attemptId: string;
  status: string;
  title: string;
  currentQuestionOrder: number;
  submitted: boolean;
  question: QuestionDto | null;
  totalQuestions: number;
  answeredCount: number;
};

export function AttemptRunner({
  attemptId,
  initialData,
}: {
  attemptId: string;
  initialData: AttemptDto;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const question = data.question;

  async function loadQuestion(questionOrder: number) {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(
        `/api/placement-attempts/${attemptId}?questionOrder=${questionOrder}`,
      );
      const payload = (await response.json()) as AttemptDto & {
        message?: string;
      };
      if (!response.ok)
        throw new Error(payload.message ?? "دریافت سؤال انجام نشد.");
      setData(payload);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "دریافت سؤال انجام نشد.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function select(optionId: string) {
    if (!question) return;
    const previouslyAnswered = Boolean(question.selectedOptionId);
    setSaving(true);
    setError("");
    setData((current) => ({
      ...current,
      question: current.question
        ? { ...current.question, selectedOptionId: optionId }
        : null,
    }));
    try {
      const response = await fetch(
        `/api/placement-attempts/${attemptId}/answers/${question.id}`,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            optionId,
            currentQuestionOrder: question.displayOrder,
          }),
        },
      );
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.message ?? "ذخیره پاسخ انجام نشد.");
      if (!previouslyAnswered)
        setData((current) => ({
          ...current,
          answeredCount: current.answeredCount + 1,
        }));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "ذخیره پاسخ انجام نشد.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submit() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(
        `/api/placement-attempts/${attemptId}/submit`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        },
      );
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.message ?? "ثبت آزمون انجام نشد.");
      router.replace(`/placement-test/results/${attemptId}`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "ثبت آزمون انجام نشد.",
      );
      setSaving(false);
    }
  }

  if (data.submitted) {
    router.replace(`/placement-test/results/${attemptId}`);
    return <p>در حال نمایش نتیجه…</p>;
  }
  if (!question) return <p role="alert">سؤالی برای این آزمون وجود ندارد.</p>;
  const isFinal = question.displayOrder === data.totalQuestions - 1;
  return (
    <section className="placement-run-card" aria-busy={saving}>
      <header className="placement-run-header">
        <div>
          <p className="home-eyebrow">{data.title}</p>
          <h1>
            سؤال {question.displayOrder + 1} از {data.totalQuestions}
          </h1>
        </div>
      </header>
      <progress max={data.totalQuestions} value={data.answeredCount}>
        پیشرفت: {data.answeredCount} از {data.totalQuestions}
      </progress>
      {error ? (
        <div className="ui-alert ui-alert--error" role="alert">
          <p>{error}</p>
        </div>
      ) : null}
      <fieldset className="placement-options" disabled={saving}>
        <legend>{question.prompt}</legend>
        {question.options.map((option) => (
          <label key={option.id} className="placement-option">
            <input
              checked={question.selectedOptionId === option.id}
              name={`question-${question.id}`}
              onChange={() => void select(option.id)}
              type="radio"
            />
            <span>{option.content}</span>
          </label>
        ))}
      </fieldset>
      <p aria-live="polite">
        {saving
          ? "در حال ذخیره…"
          : question.selectedOptionId
            ? "پاسخ ذخیره شده است."
            : "برای ادامه یک پاسخ انتخاب کنید."}
      </p>
      <nav className="placement-run-actions" aria-label="پیمایش سؤال‌ها">
        <button
          className="ui-button ui-button--outline ui-button--medium"
          disabled={saving || question.displayOrder === 0}
          onClick={() => void loadQuestion(question.displayOrder - 1)}
          type="button"
        >
          سؤال قبلی
        </button>
        {isFinal ? (
          <button
            className="ui-button ui-button--primary ui-button--medium"
            disabled={saving || !question.selectedOptionId || Boolean(error)}
            onClick={() => void submit()}
            type="button"
          >
            ثبت آزمون و مشاهده نتیجه
          </button>
        ) : (
          <button
            className="ui-button ui-button--primary ui-button--medium"
            disabled={saving || !question.selectedOptionId || Boolean(error)}
            onClick={() => void loadQuestion(question.displayOrder + 1)}
            type="button"
          >
            سؤال بعدی
          </button>
        )}
      </nav>
    </section>
  );
}
