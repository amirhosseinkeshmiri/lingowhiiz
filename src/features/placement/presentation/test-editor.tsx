"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Input, Textarea } from "@/components/ui";
import { adminRecoveryKey } from "@/features/admin/domain/recovery-draft";
import {
  AdminErrorSummary,
  AdminRecoveryNotice,
  AdminSaveStatus,
  useAdminAuthoringForm,
} from "@/features/admin/presentation/admin-authoring";
import { savePlacementTestAction } from "../application/actions";
import { validateCompleteCourseCoverage } from "../domain/v2";
import type { AwaitedPlacementTestEditor } from "./types";

type CourseRange = { courseId: string; scoreMin: number; scoreMax: number };
type Question = {
  id?: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
};
const blankQuestion = (): Question => ({
  prompt: "",
  options: ["", "", "", ""],
  correctIndex: 0,
});

function parseDraft<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function PlacementTestEditor({
  test,
  courses,
  canPublish,
}: {
  test: AwaitedPlacementTestEditor | null;
  courses: readonly { id: string; title: string; slug: string }[];
  canPublish: boolean;
}) {
  const router = useRouter();
  const [maximumScore, setMaximumScore] = useState(
    test?.maximumScore?.toString() ?? "",
  );
  const [ranges, setRanges] = useState<CourseRange[]>(
    test?.courses.map(({ courseId, scoreMin, scoreMax }) => ({
      courseId,
      scoreMin,
      scoreMax,
    })) ?? [],
  );
  const [questions, setQuestions] = useState<Question[]>(
    test?.questions.map((question) => {
      const contents = question.options.map(({ content }) => content);
      return {
        id: question.id,
        prompt: question.prompt,
        options: [
          contents[0] ?? "",
          contents[1] ?? "",
          contents[2] ?? "",
          contents[3] ?? "",
        ],
        correctIndex: Math.min(
          3,
          Math.max(
            0,
            question.options.findIndex(({ isCorrect }) => isCorrect),
          ),
        ),
      };
    }) ?? [],
  );
  const courseOptions = useMemo(() => {
    const selectableIds = new Set(courses.map(({ id }) => id));
    return [
      ...courses.map((course) => ({ ...course, unavailable: false })),
      ...(test?.courses ?? [])
        .filter(({ courseId }) => !selectableIds.has(courseId))
        .map(({ course }) => ({
          id: course.id,
          title: course.title,
          slug: course.slug,
          unavailable: true,
        })),
    ];
  }, [courses, test?.courses]);
  const authoring = useAdminAuthoringForm({
    action: savePlacementTestAction,
    initialState: { ok: false, message: "" },
    draftKey: adminRecoveryKey("placement-test", test?.id ?? "new"),
    serverUpdatedAt: test?.updatedAt.toISOString() ?? null,
    onBeforeRestore: (draft) => {
      setMaximumScore(draft.fields.maximumScore?.[0] ?? "");
      setRanges(parseDraft(draft.fields.courses?.[0], ranges));
      setQuestions(parseDraft(draft.fields.questions?.[0], questions));
    },
  });
  useEffect(() => {
    if (authoring.state.ok && authoring.state.redirectTo)
      router.replace(authoring.state.redirectTo);
    else if (authoring.state.ok && authoring.state.savedStatus)
      router.refresh();
  }, [authoring.state, router]);

  const maximum = Number(maximumScore);
  const rangeErrors = useMemo(
    () => validateCompleteCourseCoverage(ranges, maximum),
    [ranges, maximum],
  );
  const error = (name: string) => authoring.state.fieldErrors?.[name];
  const updateQuestion = (index: number, patch: Partial<Question>) =>
    setQuestions((current) =>
      current.map((question, i) =>
        i === index ? { ...question, ...patch } : question,
      ),
    );
  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    setQuestions((current) => {
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target]!, copy[index]!];
      return copy;
    });
  };

  return (
    <form
      {...authoring.formProps}
      className="catalog-editor placement-v2-editor"
      noValidate
    >
      {test ? <input name="id" type="hidden" value={test.id} /> : null}
      <input
        name="updatedAt"
        type="hidden"
        value={authoring.effectiveServerUpdatedAt ?? ""}
      />
      <input name="courses" type="hidden" value={JSON.stringify(ranges)} />
      <input name="questions" type="hidden" value={JSON.stringify(questions)} />
      {authoring.recoveryDraft ? (
        <AdminRecoveryNotice
          draft={authoring.recoveryDraft}
          conflictsWithServer={authoring.recoveryConflictsWithServer}
          onRestore={authoring.restoreRecovery}
          onDiscard={authoring.discardRecovery}
        />
      ) : null}

      {test?.scoringMode === "LEGACY" ? (
        <div className="catalog-incomplete" role="status">
          این آزمون با معماری قدیمی ساخته شده است. ذخیره این فرم فقط پس از تعریف
          صریح امتیاز، دوره‌ها و سؤال‌های V2 آن را به V2 تبدیل می‌کند؛ داده
          نتایج قبلی تغییر نمی‌کند.
        </div>
      ) : null}

      <section
        className="catalog-editor__section"
        aria-labelledby="placement-v2-basic"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="placement-v2-basic">اطلاعات آزمون</h2>
            <p>فقط عنوان و مقیاس نهایی امتیاز را مشخص کنید.</p>
          </div>
        </div>
        <div className="catalog-form-grid">
          <Input
            autoFocus={!test}
            defaultValue={test?.title ?? ""}
            error={error("title")}
            label="عنوان آزمون"
            maxLength={180}
            minLength={2}
            name="title"
            required
          />
          <Input
            error={error("maximumScore")}
            label="حداکثر امتیاز"
            min={1}
            name="maximumScore"
            onChange={(event) => setMaximumScore(event.currentTarget.value)}
            required
            type="number"
            value={maximumScore}
          />
        </div>
      </section>

      <section
        className="catalog-editor__section"
        aria-labelledby="placement-v2-courses"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="placement-v2-courses">دوره‌های مرتبط</h2>
            <p>
              بازه‌های شامل ابتدا و انتها باید همه امتیازهای صفر تا حداکثر را
              دقیقاً یک‌بار پوشش دهند.
            </p>
          </div>
        </div>
        <div className="placement-v2-ranges">
          {ranges.map((range, index) => (
            <fieldset
              className="placement-v2-range"
              key={`${range.courseId}-${index}`}
            >
              <legend>دوره {index + 1}</legend>
              <label className="ui-label">
                دوره
                <select
                  className="ui-select"
                  value={range.courseId}
                  onChange={(event) => {
                    const courseId = event.currentTarget.value;
                    setRanges((current) =>
                      current.map((item, i) =>
                        i === index ? { ...item, courseId } : item,
                      ),
                    );
                  }}
                >
                  <option value="">انتخاب کنید</option>
                  {courseOptions.map((course) => (
                    <option
                      key={course.id}
                      value={course.id}
                      disabled={
                        course.unavailable ||
                        ranges.some(
                          (item, i) =>
                            i !== index && item.courseId === course.id,
                        )
                      }
                    >
                      {course.title}
                      {course.unavailable ? " (دیگر قابل انتخاب نیست)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="از امتیاز"
                min={0}
                type="number"
                value={range.scoreMin}
                onChange={(event) => {
                  const scoreMin = Number(event.currentTarget.value);
                  setRanges((current) =>
                    current.map((item, i) =>
                      i === index
                        ? {
                            ...item,
                            scoreMin,
                          }
                        : item,
                    ),
                  );
                }}
              />
              <Input
                label="تا امتیاز"
                min={0}
                type="number"
                value={range.scoreMax}
                onChange={(event) => {
                  const scoreMax = Number(event.currentTarget.value);
                  setRanges((current) =>
                    current.map((item, i) =>
                      i === index
                        ? {
                            ...item,
                            scoreMax,
                          }
                        : item,
                    ),
                  );
                }}
              />
              <button
                className="ui-button ui-button--ghost ui-button--small"
                type="button"
                onClick={() =>
                  setRanges((current) => current.filter((_, i) => i !== index))
                }
              >
                حذف دوره
              </button>
            </fieldset>
          ))}
        </div>
        <button
          className="ui-button ui-button--secondary ui-button--small"
          type="button"
          onClick={() =>
            setRanges((current) => [
              ...current,
              {
                courseId: "",
                scoreMin:
                  current.at(-1)?.scoreMax !== undefined
                    ? current.at(-1)!.scoreMax + 1
                    : 0,
                scoreMax: maximum || 0,
              },
            ])
          }
        >
          افزودن دوره
        </button>
        {rangeErrors.length || error("courses") ? (
          <ul className="ui-field-error" role="alert">
            {[error("courses"), ...rangeErrors]
              .filter(Boolean)
              .map((message) => (
                <li key={message}>{message}</li>
              ))}
          </ul>
        ) : null}
      </section>

      <section
        className="catalog-editor__section"
        aria-labelledby="placement-v2-questions"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="placement-v2-questions">سؤالات</h2>
            <p>تعداد سؤال‌ها از همین فهرست به‌صورت خودکار تعیین می‌شود.</p>
          </div>
        </div>
        <div className="placement-v2-questions">
          {questions.map((question, index) => (
            <fieldset
              className="placement-v2-question"
              key={question.id ?? `new-${index}`}
            >
              <legend>سؤال {index + 1}</legend>
              <Textarea
                label="متن سؤال"
                maxLength={10_000}
                required
                value={question.prompt}
                onChange={(event) =>
                  updateQuestion(index, { prompt: event.currentTarget.value })
                }
              />
              {question.options.map((option, optionIndex) => (
                <div className="placement-v2-option" key={optionIndex}>
                  <Input
                    label={`گزینه ${optionIndex + 1}`}
                    maxLength={2_000}
                    required
                    value={option}
                    onChange={(event) => {
                      const options = [
                        ...question.options,
                      ] as Question["options"];
                      options[optionIndex] = event.currentTarget.value;
                      updateQuestion(index, { options });
                    }}
                  />
                  <label className="ui-choice">
                    <input
                      checked={question.correctIndex === optionIndex}
                      name={`correct-${index}`}
                      onChange={() =>
                        updateQuestion(index, { correctIndex: optionIndex })
                      }
                      type="radio"
                    />
                    <span>
                      <strong>پاسخ صحیح</strong>
                    </span>
                  </label>
                </div>
              ))}
              <div className="placement-v2-question-actions">
                <button
                  className="ui-button ui-button--ghost ui-button--small"
                  disabled={index === 0}
                  onClick={() => moveQuestion(index, -1)}
                  type="button"
                >
                  انتقال به بالا
                </button>
                <button
                  className="ui-button ui-button--ghost ui-button--small"
                  disabled={index === questions.length - 1}
                  onClick={() => moveQuestion(index, 1)}
                  type="button"
                >
                  انتقال به پایین
                </button>
                <button
                  className="ui-button ui-button--ghost ui-button--small"
                  onClick={() =>
                    setQuestions((current) =>
                      current.filter((_, i) => i !== index),
                    )
                  }
                  type="button"
                >
                  حذف سؤال
                </button>
              </div>
            </fieldset>
          ))}
        </div>
        <button
          className="ui-button ui-button--secondary"
          type="button"
          onClick={() =>
            setQuestions((current) => [...current, blankQuestion()])
          }
        >
          افزودن سؤال بعدی
        </button>
        {error("questions") ? (
          <p className="ui-field-error" role="alert">
            {error("questions")}
          </p>
        ) : null}
      </section>

      <div className="catalog-editor__actions">
        {!authoring.state.ok && authoring.state.message ? (
          <AdminErrorSummary
            message={authoring.state.message}
            fieldErrors={authoring.state.fieldErrors}
            fieldLabels={{
              title: "عنوان آزمون",
              maximumScore: "حداکثر امتیاز",
              courses: "دوره‌های مرتبط",
              questions: "سؤالات",
            }}
            formRef={authoring.formRef}
          />
        ) : authoring.state.message ? (
          <p className="catalog-message is-success" role="status">
            {authoring.state.message}
          </p>
        ) : null}
        <AdminSaveStatus status={authoring.saveStatus} />
        <button
          className="ui-button ui-button--secondary"
          disabled={authoring.pending}
          name="intent"
          value="save"
        >
          ذخیره پیش‌نویس
        </button>
        {canPublish && test?.status !== "ARCHIVED" ? (
          <button
            className="ui-button ui-button--primary"
            disabled={authoring.pending}
            name="intent"
            value="publish"
          >
            {authoring.pending
              ? "در حال بررسی…"
              : test?.status === "PUBLISHED"
                ? "ذخیره و انتشار نسخه جدید"
                : "انتشار آزمون"}
          </button>
        ) : null}
      </div>
    </form>
  );
}
