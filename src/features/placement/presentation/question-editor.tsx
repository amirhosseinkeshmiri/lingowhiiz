"use client";

import type {
  PlacementDifficulty,
  PlacementQuestionOption,
} from "@prisma/client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Input, Select, Textarea } from "@/components/ui";
import {
  guidanceText,
  placementQuestionFieldGuidance,
} from "@/features/admin/domain/field-guidance";
import { adminRecoveryKey } from "@/features/admin/domain/recovery-draft";
import {
  AdminErrorSummary,
  AdminRecoveryNotice,
  AdminSaveStatus,
  useAdminAuthoringForm,
} from "@/features/admin/presentation/admin-authoring";

import { savePlacementQuestionAction } from "../application/actions";

const difficulties: readonly [PlacementDifficulty, string][] = [
  ["BEGINNER", "مقدماتی"],
  ["ELEMENTARY", "پایه"],
  ["PRE_INTERMEDIATE", "پیش‌متوسط"],
  ["INTERMEDIATE", "متوسط"],
  ["UPPER_INTERMEDIATE", "بالاتر از متوسط"],
  ["ADVANCED", "پیشرفته"],
];

const fieldLabels: Record<string, string> = {
  prompt: "صورت سؤال",
  supportingText: "متن پشتیبان",
  mediaId: "رسانه سؤال",
  skillCategoryId: "مهارت",
  difficulty: "دشواری",
  scoreWeight: "امتیاز",
  explanation: "توضیح پاسخ",
  options: "چهار گزینه",
  correctIndex: "پاسخ صحیح",
};

export function PlacementQuestionEditor({
  testId,
  question,
  skills,
  media,
}: {
  testId: string;
  question: null | {
    id: string;
    prompt: string;
    supportingText: string | null;
    mediaId: string | null;
    skillCategoryId: string;
    difficulty: PlacementDifficulty;
    scoreWeight: number;
    explanation: string | null;
    updatedAt: Date;
    options: PlacementQuestionOption[];
  };
  skills: readonly { id: string; title: string }[];
  media: readonly {
    id: string;
    fileName: string;
    altText: string | null;
    status: string;
  }[];
}) {
  const router = useRouter();
  const options = question?.options ?? [];
  const correct = Math.max(
    0,
    options.findIndex((option) => option.isCorrect),
  );
  const updatedAt = question?.updatedAt.toISOString() ?? null;
  const authoring = useAdminAuthoringForm({
    action: savePlacementQuestionAction,
    initialState: { ok: false, message: "" },
    draftKey: adminRecoveryKey(
      "placement-question",
      question?.id ?? `${testId}:new`,
    ),
    serverUpdatedAt: updatedAt,
  });
  useEffect(() => {
    if (authoring.state.ok && authoring.state.redirectTo)
      router.replace(authoring.state.redirectTo);
  }, [authoring.state.ok, authoring.state.redirectTo, router]);
  const error = (name: string) => authoring.state.fieldErrors?.[name];
  return (
    <form
      {...authoring.formProps}
      aria-busy={authoring.pending || undefined}
      className="catalog-editor"
      noValidate
    >
      <input type="hidden" name="testId" value={testId} />
      {question ? <input type="hidden" name="id" value={question.id} /> : null}
      <input type="hidden" name="updatedAt" value={updatedAt ?? ""} />
      {authoring.recoveryDraft ? (
        <AdminRecoveryNotice
          draft={authoring.recoveryDraft}
          conflictsWithServer={authoring.recoveryConflictsWithServer}
          onRestore={authoring.restoreRecovery}
          onDiscard={authoring.discardRecovery}
        />
      ) : null}
      <section
        className="catalog-editor__section"
        aria-labelledby="question-definition"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="question-definition">صورت سؤال</h2>
            <p>سؤال، مهارت و امتیاز را مطابق هدف سنجش تعریف کنید.</p>
          </div>
          <span className="catalog-section-badge">گام ۱</span>
        </div>
        <Textarea
          defaultValue={question?.prompt ?? ""}
          description={guidanceText(placementQuestionFieldGuidance.prompt)}
          error={error("prompt")}
          label="پرسش"
          maxLength={10_000}
          name="prompt"
          required
        />
        <Textarea
          defaultValue={question?.supportingText ?? ""}
          description={guidanceText(
            placementQuestionFieldGuidance.supportingText,
          )}
          error={error("supportingText")}
          label="متن پشتیبان"
          maxLength={10_000}
          name="supportingText"
          optional
        />
        <div className="catalog-form-grid">
          <Select
            defaultValue={question?.mediaId ?? ""}
            description={guidanceText(placementQuestionFieldGuidance.mediaId)}
            error={error("mediaId")}
            label="رسانه سؤال"
            name="mediaId"
            optional
          >
            <option value="">بدون رسانه</option>
            {media.map((asset) => (
              <option key={asset.id} value={asset.id}>
                {asset.fileName} · {asset.status} ·
                {asset.altText ?? " بدون متن جایگزین"}
              </option>
            ))}
          </Select>
          <Select
            defaultValue={question?.skillCategoryId ?? ""}
            description={guidanceText(
              placementQuestionFieldGuidance.skillCategoryId,
            )}
            error={error("skillCategoryId")}
            label="مهارت"
            name="skillCategoryId"
            required
          >
            <option value="">انتخاب کنید</option>
            {skills.map((skill) => (
              <option key={skill.id} value={skill.id}>
                {skill.title}
              </option>
            ))}
          </Select>
          <Select
            defaultValue={question?.difficulty ?? "BEGINNER"}
            description={guidanceText(
              placementQuestionFieldGuidance.difficulty,
            )}
            error={error("difficulty")}
            label="دشواری"
            name="difficulty"
            required
          >
            {difficulties.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Input
            defaultValue={question?.scoreWeight ?? 1}
            description={guidanceText(
              placementQuestionFieldGuidance.scoreWeight,
            )}
            error={error("scoreWeight")}
            label="امتیاز"
            max={10_000}
            min={1}
            name="scoreWeight"
            required
            type="number"
          />
        </div>
        <Textarea
          defaultValue={question?.explanation ?? ""}
          description={guidanceText(placementQuestionFieldGuidance.explanation)}
          error={error("explanation")}
          label="توضیح پاسخ برای بررسی مدیر"
          maxLength={10_000}
          name="explanation"
          optional
        />
      </section>
      <p className="catalog-help">
        سؤال جدید فعال و در انتهای فهرست قرار می‌گیرد. تغییر ترتیب و آرشیو از
        صفحهٔ «سؤال‌های آزمون» انجام می‌شود.
      </p>
      <fieldset
        aria-describedby="question-options-help"
        aria-invalid={
          error("options") || error("correctIndex") ? true : undefined
        }
        className="placement-option-editor"
      >
        <legend>چهار گزینه و پاسخ درست</legend>
        <p id="question-options-help">
          {guidanceText(placementQuestionFieldGuidance.options)} انتخاب «پاسخ
          درست» فقط در مدیریت ذخیره می‌شود و در پیش‌نمایش زبان‌آموز دیده
          نمی‌شود.
        </p>
        {[0, 1, 2, 3].map((index) => (
          <div className="placement-option-row" key={index}>
            <Input
              defaultValue={options[index]?.content ?? ""}
              error={index === 0 ? error("options") : undefined}
              label={`گزینه ${String.fromCharCode(65 + index)}`}
              maxLength={2_000}
              name={`option${index}`}
              required
            />
            <label className="ui-choice placement-correct-answer">
              <input
                defaultChecked={correct === index}
                name="correctIndex"
                required
                type="radio"
                value={index}
              />
              <span>
                <strong>این گزینه پاسخ صحیح است</strong>
              </span>
            </label>
          </div>
        ))}
        {error("correctIndex") ? (
          <p className="ui-field-error" role="alert">
            {error("correctIndex")}
          </p>
        ) : null}
      </fieldset>
      <div className="catalog-editor__actions">
        {!authoring.state.ok && authoring.state.message ? (
          <AdminErrorSummary
            message={authoring.state.message}
            fieldErrors={authoring.state.fieldErrors}
            fieldLabels={fieldLabels}
            formRef={authoring.formRef}
          />
        ) : authoring.state.message ? (
          <p className="catalog-message is-success" role="status">
            {authoring.state.message}
          </p>
        ) : null}
        <AdminSaveStatus status={authoring.saveStatus} />
        <button
          className="ui-button ui-button--primary ui-button--medium"
          disabled={authoring.pending}
        >
          {authoring.pending ? "در حال ذخیره…" : "ذخیره سؤال"}
        </button>
      </div>
    </form>
  );
}
