"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type AttemptDto = {
  attemptId: string;
  status: string;
  title: string;
  instructions: string;
  showProgress: boolean;
  allowPreviousNavigation: boolean;
  currentQuestionOrder: number;
  expiresAt: string | null;
  serverNow: string;
  submitted: boolean;
  questions: Array<{
    id: string;
    displayOrder: number;
    prompt: string;
    supportingText: string | null;
    media: { url: string; alt: string } | null;
    options: Array<{ id: string; label: string; content: string }>;
    selectedOptionId: string | null;
  }>;
};

type RetrySelection = {
  questionId: string;
  optionId: string;
} | null;

export function AttemptRunner({
  attemptId,
  initialData,
}: {
  attemptId: string;
  initialData: AttemptDto;
}) {
  const router = useRouter();
  const [data, setData] = useState<AttemptDto>(initialData);
  const [index, setIndex] = useState(
    Math.min(
      initialData.currentQuestionOrder,
      Math.max(0, initialData.questions.length - 1),
    ),
  );
  const [error, setError] = useState("");
  const [retrySelection, setRetrySelection] = useState<RetrySelection>(null);
  const [saving, setSaving] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(() =>
    initialData.expiresAt
      ? Math.max(
          0,
          Math.ceil(
            (new Date(initialData.expiresAt).getTime() -
              new Date(initialData.serverNow).getTime()) /
              1000,
          ),
        )
      : null,
  );
  const timerActive = seconds !== null && seconds > 0;
  useEffect(() => {
    if (!timerActive) return;
    const timer = window.setInterval(
      () =>
        setSeconds((value) => (value === null ? null : Math.max(0, value - 1))),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [timerActive]);

  const answered = useMemo(
    () =>
      data?.questions.filter((question) => question.selectedOptionId).length ??
      0,
    [data],
  );
  if (data.submitted) {
    router.replace(`/placement-test/results/${attemptId}`);
    return <p>در حال نمایش نتیجه…</p>;
  }
  if (data.status === "EXPIRED" || seconds === 0)
    return (
      <div className="placement-run-card">
        <h1>زمان آزمون به پایان رسیده است</h1>
        <p>پاسخ تازه‌ای ثبت نمی‌شود. وضعیت آزمون از سرور تأیید شده است.</p>
      </div>
    );
  const question = data.questions[index];
  if (!question) return <p role="alert">سؤالی برای این آزمون وجود ندارد.</p>;

  async function select(optionId: string, questionId: string) {
    setSaving(true);
    setError("");
    setRetrySelection(null);
    setData((current) => ({
      ...current,
      questions: current.questions.map((item) =>
        item.id === questionId ? { ...item, selectedOptionId: optionId } : item,
      ),
    }));
    try {
      const response = await fetch(
        `/api/placement-attempts/${attemptId}/answers/${questionId}`,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ optionId, currentQuestionOrder: index }),
        },
      );
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.message ?? "ذخیره پاسخ انجام نشد.");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "ذخیره پاسخ انجام نشد.",
      );
      setRetrySelection({ questionId, optionId });
    } finally {
      setSaving(false);
    }
  }

  async function submit() {
    setSaving(true);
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
        throw new Error(payload.message ?? "ارسال آزمون انجام نشد.");
      router.replace(`/placement-test/results/${attemptId}`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "ارسال آزمون انجام نشد.",
      );
      setSaving(false);
    }
  }

  if (reviewing)
    return (
      <section className="placement-run-card">
        <h1>بازبینی پیش از ارسال</h1>
        <dl className="placement-run-summary">
          <div>
            <dt>پاسخ‌داده‌شده</dt>
            <dd>{answered}</dd>
          </div>
          <div>
            <dt>بی‌پاسخ</dt>
            <dd>{data.questions.length - answered}</dd>
          </div>
          <div>
            <dt>کل سؤال‌ها</dt>
            <dd>{data.questions.length}</dd>
          </div>
        </dl>
        <p>پس از تأیید نهایی، پاسخ‌ها قابل تغییر نیستند.</p>
        {error ? <p role="alert">{error}</p> : null}
        <div className="placement-run-actions">
          <button
            className="ui-button ui-button--outline ui-button--medium"
            onClick={() => setReviewing(false)}
          >
            بازگشت به سؤال‌ها
          </button>
          <button
            className="ui-button ui-button--primary ui-button--medium"
            disabled={saving}
            onClick={() => void submit()}
          >
            تأیید و ارسال نهایی
          </button>
        </div>
      </section>
    );

  return (
    <section className="placement-run-card">
      <header className="placement-run-header">
        <div>
          <p className="home-eyebrow">{data.title}</p>
          <h1>
            سؤال {index + 1} از {data.questions.length}
          </h1>
        </div>
        {seconds !== null ? (
          <p
            className="placement-timer"
            aria-live={seconds <= 60 ? "polite" : "off"}
          >
            زمان باقی‌مانده: {Math.floor(seconds / 60)}:
            {String(seconds % 60).padStart(2, "0")}
          </p>
        ) : null}
      </header>
      {data.showProgress ? (
        <progress max={data.questions.length} value={answered}>
          پیشرفت: {answered} از {data.questions.length}
        </progress>
      ) : null}
      {error ? (
        <div className="ui-alert ui-alert--error" role="alert">
          <span aria-hidden="true">●</span>
          <div>
            <p className="ui-alert__title">پاسخ هنوز در سرور ذخیره نشده است.</p>
            <p className="ui-alert__body">{error}</p>
            {retrySelection ? (
              <button
                className="ui-button ui-button--outline ui-button--small"
                type="button"
                disabled={saving}
                onClick={() =>
                  void select(
                    retrySelection.optionId,
                    retrySelection.questionId,
                  )
                }
              >
                تلاش دوباره برای ذخیره
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      <fieldset className="placement-options" disabled={saving}>
        <legend>{question.prompt}</legend>
        {question.supportingText ? <p>{question.supportingText}</p> : null}
        {question.options.map((option) => (
          <label key={option.id} className="placement-option">
            <input
              type="radio"
              name={`question-${question.id}`}
              checked={question.selectedOptionId === option.id}
              onChange={() => void select(option.id, question.id)}
            />
            <span>
              <bdi>{option.label}</bdi> — {option.content}
            </span>
          </label>
        ))}
      </fieldset>
      <p aria-live="polite">
        {saving
          ? "در حال ذخیره…"
          : error
            ? "پاسخ انتخاب شده، اما ذخیرهٔ آن تأیید نشده است."
            : question.selectedOptionId
              ? "پاسخ در سرور ذخیره شده است."
              : "هنوز پاسخی ثبت نشده است."}
      </p>
      <nav className="placement-run-actions" aria-label="پیمایش سؤال‌ها">
        <button
          className="ui-button ui-button--outline ui-button--medium"
          disabled={!data.allowPreviousNavigation || index === 0}
          onClick={() => setIndex((value) => value - 1)}
        >
          سؤال قبلی
        </button>
        {index < data.questions.length - 1 ? (
          <button
            className="ui-button ui-button--primary ui-button--medium"
            onClick={() => setIndex((value) => value + 1)}
          >
            سؤال بعدی
          </button>
        ) : (
          <button
            className="ui-button ui-button--primary ui-button--medium"
            onClick={() => setReviewing(true)}
          >
            بازبینی و ارسال
          </button>
        )}
      </nav>
    </section>
  );
}
