"use client";

import { useEffect, useState } from "react";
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

type Activity = "idle" | "loading-question" | "saving-answer" | "submitting";
type RecoverableFailure =
  | {
      kind: "answer";
      message: string;
      optionId: string;
      countAsNew: boolean;
    }
  | { kind: "question"; message: string; questionOrder: number }
  | { kind: "submit"; message: string };

const faNumber = (value: number) => value.toLocaleString("fa-IR");

export function AttemptRunner({
  attemptId,
  initialData,
}: {
  attemptId: string;
  initialData: AttemptDto;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [activity, setActivity] = useState<Activity>("idle");
  const [failure, setFailure] = useState<RecoverableFailure | null>(null);
  const [showResumeNote, setShowResumeNote] = useState(
    initialData.currentQuestionOrder > 0,
  );
  const question = data.question;
  const busy = activity !== "idle";

  useEffect(() => {
    if (data.submitted) router.replace(`/placement-test/results/${attemptId}`);
  }, [attemptId, data.submitted, router]);

  async function loadQuestion(questionOrder: number) {
    setShowResumeNote(false);
    setActivity("loading-question");
    setFailure(null);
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
      setFailure({
        kind: "question",
        message:
          reason instanceof Error ? reason.message : "دریافت سؤال انجام نشد.",
        questionOrder,
      });
    } finally {
      setActivity("idle");
    }
  }

  async function select(
    optionId: string,
    countAsNew = !question?.selectedOptionId,
  ) {
    if (!question) return;
    setActivity("saving-answer");
    setFailure(null);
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
      const payload = (await response.json()) as { message?: string };
      if (!response.ok)
        throw new Error(payload.message ?? "ذخیره پاسخ انجام نشد.");
      if (countAsNew)
        setData((current) => ({
          ...current,
          answeredCount: current.answeredCount + 1,
        }));
    } catch (reason) {
      setFailure({
        kind: "answer",
        message:
          reason instanceof Error ? reason.message : "ذخیره پاسخ انجام نشد.",
        optionId,
        countAsNew,
      });
    } finally {
      setActivity("idle");
    }
  }

  async function submit() {
    setActivity("submitting");
    setFailure(null);
    try {
      const response = await fetch(
        `/api/placement-attempts/${attemptId}/submit`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        },
      );
      const payload = (await response.json()) as { message?: string };
      if (!response.ok)
        throw new Error(payload.message ?? "ثبت آزمون انجام نشد.");
      router.replace(`/placement-test/results/${attemptId}`);
    } catch (reason) {
      setFailure({
        kind: "submit",
        message:
          reason instanceof Error ? reason.message : "ثبت آزمون انجام نشد.",
      });
      setActivity("idle");
    }
  }

  function retry() {
    if (!failure) return;
    if (failure.kind === "answer")
      void select(failure.optionId, failure.countAsNew);
    else if (failure.kind === "question")
      void loadQuestion(failure.questionOrder);
    else void submit();
  }

  if (data.submitted) {
    return (
      <section className="placement-card placement-start-card" role="status">
        <span className="placement-state-icon" aria-hidden="true">
          ✓
        </span>
        <h1>آزمون ثبت شده است</h1>
        <p>در حال نمایش نتیجه شما…</p>
      </section>
    );
  }

  if (!question)
    return (
      <section className="placement-card placement-route-error" role="alert">
        <span className="placement-state-icon" aria-hidden="true">
          !
        </span>
        <h1>سؤالی برای این آزمون وجود ندارد</h1>
        <p>لطفاً بعداً دوباره تلاش کنید یا با پشتیبانی تماس بگیرید.</p>
      </section>
    );

  const currentQuestion = question.displayOrder + 1;
  const isFinal = currentQuestion === data.totalQuestions;
  const progress = Math.round((currentQuestion / data.totalQuestions) * 100);
  const saveStatus =
    activity === "saving-answer"
      ? "در حال ذخیره پاسخ…"
      : failure?.kind === "answer"
        ? "ذخیره پاسخ کامل نشد."
        : question.selectedOptionId
          ? "پاسخ ذخیره شد"
          : "برای ادامه یک پاسخ انتخاب کنید.";

  return (
    <div className="placement-runner">
      <header className="placement-runner__context">
        <div>
          <p className="placement-kicker">آزمون تعیین سطح</p>
          <h1>{data.title}</h1>
        </div>
        {showResumeNote ? (
          <p className="placement-resume-note">
            ادامه آزمون از سؤال {faNumber(currentQuestion)}
          </p>
        ) : null}
      </header>

      <div className="placement-progress">
        <div className="placement-progress__meta">
          <strong>
            سؤال {faNumber(currentQuestion)} از {faNumber(data.totalQuestions)}
          </strong>
          <span>{faNumber(progress)}٪</span>
        </div>
        <div
          className="placement-progress__track"
          role="progressbar"
          aria-label="پیشرفت آزمون"
          aria-valuemin={0}
          aria-valuemax={data.totalQuestions}
          aria-valuenow={currentQuestion}
          aria-valuetext={`سؤال ${faNumber(currentQuestion)} از ${faNumber(data.totalQuestions)}`}
        >
          <span
            className="placement-progress__fill"
            style={{ inlineSize: `${progress}%` }}
          />
        </div>
      </div>

      <section
        className="placement-card placement-question-card"
        aria-busy={busy || undefined}
        data-loading={activity === "loading-question" || undefined}
      >
        <div className="placement-question-content" key={question.id}>
          <header className="placement-question-heading">
            <p className="placement-question-number">
              سؤال {faNumber(currentQuestion)}
            </p>
            <h2 id={`placement-question-${question.id}`} dir="auto">
              {question.prompt}
            </h2>
            {question.supportingText ? (
              <p className="placement-question-support" dir="auto">
                {question.supportingText}
              </p>
            ) : null}
          </header>

          <fieldset
            className="placement-options"
            disabled={busy}
            aria-labelledby={`placement-question-${question.id}`}
          >
            <legend>یک پاسخ را انتخاب کنید</legend>
            {question.options.map((option, optionIndex) => (
              <label key={option.id} className="placement-option">
                <input
                  checked={question.selectedOptionId === option.id}
                  name={`question-${question.id}`}
                  onChange={() => void select(option.id)}
                  type="radio"
                />
                <span
                  className="placement-option__indicator"
                  aria-hidden="true"
                />
                <span className="placement-option__text" dir="auto">
                  {option.content}
                </span>
                <span className="placement-option__index" aria-hidden="true">
                  {option.label || faNumber(optionIndex + 1)}
                </span>
              </label>
            ))}
          </fieldset>
        </div>

        <p
          className={`placement-save-status ${question.selectedOptionId && !failure ? "is-saved" : activity === "saving-answer" ? "is-saving" : ""}`}
          aria-live="polite"
        >
          {activity === "loading-question"
            ? "در حال دریافت سؤال بعدی…"
            : activity === "submitting"
              ? "در حال ثبت نهایی آزمون…"
              : saveStatus}
        </p>

        {failure ? (
          <div className="placement-inline-error" role="alert">
            <div>
              <p>{failure.message}</p>
              {failure.kind === "answer" ? (
                <small>پاسخ انتخاب‌شده روی همین صفحه حفظ شده است.</small>
              ) : null}
            </div>
            <button
              className="ui-button ui-button--outline ui-button--small"
              onClick={retry}
              type="button"
            >
              تلاش مجدد
            </button>
          </div>
        ) : null}

        <nav className="placement-run-actions" aria-label="پیمایش سؤال‌ها">
          {question.displayOrder > 0 ? (
            <button
              className="ui-button ui-button--outline ui-button--medium"
              disabled={busy}
              onClick={() => void loadQuestion(question.displayOrder - 1)}
              type="button"
            >
              سؤال قبلی
            </button>
          ) : (
            <span
              className="placement-run-actions__spacer"
              aria-hidden="true"
            />
          )}
          {isFinal ? (
            <button
              className="ui-button ui-button--primary ui-button--medium"
              disabled={busy || !question.selectedOptionId || Boolean(failure)}
              onClick={() => void submit()}
              type="button"
            >
              ثبت آزمون و مشاهده نتیجه
            </button>
          ) : (
            <button
              className="ui-button ui-button--primary ui-button--medium"
              disabled={busy || !question.selectedOptionId || Boolean(failure)}
              onClick={() => void loadQuestion(question.displayOrder + 1)}
              type="button"
            >
              سؤال بعدی
            </button>
          )}
        </nav>
      </section>
    </div>
  );
}
