"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Checkbox, Input, Textarea } from "@/components/ui";
import {
  guidanceText,
  placementTestFieldGuidance,
} from "@/features/admin/domain/field-guidance";
import { adminRecoveryKey } from "@/features/admin/domain/recovery-draft";
import {
  AdminErrorSummary,
  AdminRecoveryNotice,
  AdminSaveStatus,
  useAdminAuthoringForm,
} from "@/features/admin/presentation/admin-authoring";

import { savePlacementTestAction } from "../application/actions";
import type { AwaitedPlacementTestEditor } from "./types";

const localDateTime = (value: Date | null | undefined) =>
  value
    ? new Date(value.getTime() - value.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16)
    : "";

const fieldLabels: Record<string, string> = {
  key: "کلید پایدار",
  title: "عنوان",
  slug: "نامک",
  language: "زبان",
  shortDescription: "توضیح کوتاه",
  fullDescription: "توضیح کامل",
  instructions: "راهنمای آزمون",
  timeLimitMinutes: "محدودیت زمان",
  attemptLimit: "تعداد مجاز تلاش",
  retakeCooldownHours: "فاصله تلاش مجدد",
  activeFrom: "شروع دسترسی",
  activeUntil: "پایان دسترسی",
  levelRules: "قواعد سطح",
  seoTitle: "عنوان SEO",
  seoDescription: "توضیح SEO",
};

function PlacementPublicationReadiness({
  formRef,
  questionCount,
}: {
  formRef: React.RefObject<HTMLFormElement | null>;
  questionCount: number;
}) {
  const [ready, setReady] = useState({
    definition: false,
    instructions: false,
    questions: questionCount > 0,
    levelRules: false,
  });
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const update = () => {
      const data = new FormData(form);
      setReady({
        definition: ["key", "title", "slug", "language"].every((name) =>
          Boolean(String(data.get(name) ?? "").trim()),
        ),
        instructions: Boolean(String(data.get("instructions") ?? "").trim()),
        questions: questionCount > 0,
        levelRules: Boolean(String(data.get("levelRules") ?? "").trim()),
      });
    };
    update();
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    return () => {
      form.removeEventListener("input", update);
      form.removeEventListener("change", update);
    };
  }, [formRef, questionCount]);
  const items = [
    ["definition", "اطلاعات اصلی"],
    ["instructions", "راهنمای آزمون"],
    ["questions", "حداقل یک سؤال فعال"],
    ["levelRules", "قواعد سطح"],
  ] as const;
  return (
    <aside
      className="admin-publication-readiness"
      aria-labelledby="placement-readiness-title"
    >
      <h2 id="placement-readiness-title">آماده‌سازی انتشار</h2>
      <ul>
        {items.map(([key, label]) => (
          <li
            className={ready[key] ? "is-complete" : "is-incomplete"}
            key={key}
          >
            <span aria-hidden="true">{ready[key] ? "✓" : "!"}</span> {label}
          </li>
        ))}
      </ul>
      <p>
        هنگام انتشار، چهارگزینه‌ای‌بودن سؤال‌ها، پاسخ صحیح، مهارت فعال و پوشش
        پیوسته بازه‌های امتیاز نیز روی سرور بررسی می‌شود.
      </p>
    </aside>
  );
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
  const initialLevelRules =
    test?.levelRules
      .map((rule) =>
        [
          rule.key,
          rule.title,
          rule.minimumScore,
          rule.maximumScore,
          rule.description ?? "",
          rule.recommendationText ?? "",
          rule.recommendations.map((item) => item.courseId).join(","),
        ].join(" | "),
      )
      .join("\n") ?? "";
  const [levelRules, setLevelRules] = useState(initialLevelRules);
  const updatedAt = test?.updatedAt.toISOString() ?? null;
  const authoring = useAdminAuthoringForm({
    action: savePlacementTestAction,
    initialState: { ok: false, message: "" },
    draftKey: adminRecoveryKey("placement-test", test?.id ?? "new"),
    serverUpdatedAt: updatedAt,
    onBeforeRestore: (draft) => {
      setLevelRules(draft.fields.levelRules?.[0] ?? "");
    },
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
      {test ? <input type="hidden" name="id" value={test.id} /> : null}
      <input
        type="hidden"
        name="updatedAt"
        value={authoring.effectiveServerUpdatedAt ?? ""}
      />
      {authoring.recoveryDraft ? (
        <AdminRecoveryNotice
          draft={authoring.recoveryDraft}
          conflictsWithServer={authoring.recoveryConflictsWithServer}
          onRestore={authoring.restoreRecovery}
          onDiscard={authoring.discardRecovery}
        />
      ) : null}
      <PlacementPublicationReadiness
        formRef={authoring.formRef}
        questionCount={test?.questions.length ?? 0}
      />
      <section
        className="catalog-editor__section"
        aria-labelledby="placement-definition"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="placement-definition">تعریف آزمون</h2>
            <p>برای ساخت پیش‌نویس، چهار فیلد اصلی این بخش را تکمیل کنید.</p>
          </div>
          <span className="catalog-section-badge">گام ۱</span>
        </div>
        <div className="catalog-form-grid">
          <Input
            defaultValue={test?.key ?? ""}
            description={guidanceText(placementTestFieldGuidance.key)}
            dir="ltr"
            error={error("key")}
            label="کلید پایدار"
            maxLength={80}
            minLength={2}
            name="key"
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            required
          />
          <Input
            defaultValue={test?.title ?? ""}
            description={guidanceText(placementTestFieldGuidance.title)}
            error={error("title")}
            label="عنوان"
            maxLength={180}
            minLength={2}
            name="title"
            required
          />
          <Input
            defaultValue={test?.slug ?? ""}
            description={guidanceText(placementTestFieldGuidance.slug)}
            dir="ltr"
            error={error("slug")}
            label="نامک"
            maxLength={140}
            minLength={2}
            name="slug"
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            required
          />
          <Input
            defaultValue={test?.language ?? "fa"}
            description={guidanceText(placementTestFieldGuidance.language)}
            dir="ltr"
            error={error("language")}
            label="زبان"
            maxLength={20}
            minLength={2}
            name="language"
            required
          />
        </div>
        <Textarea
          defaultValue={test?.shortDescription ?? ""}
          description={guidanceText(
            placementTestFieldGuidance.shortDescription,
          )}
          error={error("shortDescription")}
          label="توضیح کوتاه"
          maxLength={420}
          name="shortDescription"
          optional
        />
        <Textarea
          defaultValue={test?.fullDescription ?? ""}
          description={guidanceText(placementTestFieldGuidance.fullDescription)}
          error={error("fullDescription")}
          label="توضیح کامل"
          maxLength={10_000}
          name="fullDescription"
          optional
        />
        <Textarea
          defaultValue={test?.instructions ?? ""}
          description={guidanceText(placementTestFieldGuidance.instructions)}
          error={error("instructions")}
          label="راهنمای آزمون"
          maxLength={10_000}
          name="instructions"
          optional
        />
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="placement-policy"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="placement-policy">سیاست اجرا و دسترسی</h2>
            <p>مقادیر خالی یعنی آن محدودیت در سامانه تعریف نشده است.</p>
          </div>
          <span className="catalog-section-badge">گام ۲</span>
        </div>
        <div className="catalog-form-grid">
          <Input
            defaultValue={test?.timeLimitMinutes ?? ""}
            description={guidanceText(
              placementTestFieldGuidance.timeLimitMinutes,
            )}
            error={error("timeLimitMinutes")}
            label="محدودیت زمان (دقیقه)"
            min={1}
            name="timeLimitMinutes"
            optional
            type="number"
          />
          <Input
            defaultValue={test?.attemptLimit ?? ""}
            description={guidanceText(placementTestFieldGuidance.attemptLimit)}
            error={error("attemptLimit")}
            label="تعداد مجاز تلاش"
            min={1}
            name="attemptLimit"
            optional
            type="number"
          />
          <Input
            defaultValue={test?.retakeCooldownHours ?? ""}
            description={guidanceText(
              placementTestFieldGuidance.retakeCooldownHours,
            )}
            error={error("retakeCooldownHours")}
            label="فاصله تلاش مجدد (ساعت)"
            min={0}
            name="retakeCooldownHours"
            optional
            type="number"
          />
          <Input
            defaultValue={localDateTime(test?.activeFrom)}
            description={guidanceText(placementTestFieldGuidance.activeFrom)}
            error={error("activeFrom")}
            label="شروع دسترسی"
            name="activeFrom"
            optional
            type="datetime-local"
          />
          <Input
            defaultValue={localDateTime(test?.activeUntil)}
            description={guidanceText(placementTestFieldGuidance.activeUntil)}
            error={error("activeUntil")}
            label="پایان دسترسی"
            name="activeUntil"
            optional
            type="datetime-local"
          />
        </div>
        <div className="placement-choice-grid">
          <Checkbox
            defaultChecked={test?.randomizeQuestions}
            description="ترتیب سؤال‌ها در هر تلاش می‌تواند متفاوت باشد."
            label="ترتیب تصادفی سؤال‌ها"
            name="randomizeQuestions"
          />
          <Checkbox
            defaultChecked={test?.randomizeOptions}
            description="ترتیب چهار گزینه برای زبان‌آموز جابه‌جا می‌شود؛ پاسخ صحیح تغییر نمی‌کند."
            label="ترتیب تصادفی گزینه‌ها"
            name="randomizeOptions"
          />
          <Checkbox
            defaultChecked={test?.showProgress ?? true}
            description="شماره سؤال و میزان پیشرفت را نمایش می‌دهد."
            label="نمایش پیشرفت"
            name="showProgress"
          />
          <Checkbox
            defaultChecked={test?.allowPreviousNavigation ?? true}
            description="اجازه بازگشت و اصلاح پاسخ سؤال‌های قبلی."
            label="اجازه بازگشت"
            name="allowPreviousNavigation"
          />
          <Checkbox
            defaultChecked={test?.requireAuthentication ?? true}
            description="شروع آزمون را به حساب کاربری فعال محدود می‌کند."
            label="نیازمند ورود"
            name="requireAuthentication"
          />
          <Checkbox
            defaultChecked={test?.speakingReviewMode}
            description="نتیجه نیازمند بررسی تکمیلی گفتاری مدیر می‌شود."
            label="نیازمند بررسی گفتاری"
            name="speakingReviewMode"
          />
          <Checkbox
            defaultChecked={test?.writingReviewMode}
            description="نتیجه نیازمند بررسی تکمیلی نوشتاری مدیر می‌شود."
            label="نیازمند بررسی نوشتاری"
            name="writingReviewMode"
          />
        </div>
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="placement-levels"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="placement-levels">سطح‌ها و پیشنهاد دوره</h2>
            <p>بازه‌ها نتیجه نهایی زبان‌آموز را تعیین می‌کنند.</p>
          </div>
          <span className="catalog-section-badge">گام ۳</span>
        </div>
        <Textarea
          description={guidanceText(placementTestFieldGuidance.levelRules)}
          error={error("levelRules")}
          label="قواعد سطح"
          name="levelRules"
          onChange={(event) => setLevelRules(event.target.value)}
          optional
          rows={6}
          value={levelRules}
        />
        {courses.length ? (
          <details className="admin-reference-list">
            <summary>شناسه دوره‌های منتشرشده</summary>
            <ul>
              {courses.map((course) => (
                <li key={course.id}>
                  <code>{course.id}</code> — {course.title}
                </li>
              ))}
            </ul>
          </details>
        ) : (
          <p>دورهٔ منتشرشده‌ای برای پیشنهاد وجود ندارد.</p>
        )}
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="placement-seo"
      >
        <h2 id="placement-seo">SEO</h2>
        <div className="catalog-form-grid">
          <Input
            defaultValue={test?.seoTitle ?? ""}
            description={guidanceText(placementTestFieldGuidance.seoTitle)}
            error={error("seoTitle")}
            label="عنوان SEO"
            maxLength={180}
            name="seoTitle"
            optional
          />
          <Input
            defaultValue={test?.seoDescription ?? ""}
            description={guidanceText(
              placementTestFieldGuidance.seoDescription,
            )}
            error={error("seoDescription")}
            label="توضیح SEO"
            maxLength={320}
            name="seoDescription"
            optional
          />
        </div>
      </section>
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
        <div className="admin-authoring-status-block">
          <AdminSaveStatus status={authoring.saveStatus} />
          <p>
            پیش‌نویس می‌تواند ناقص باشد. انتشار، سؤال‌ها و پوشش امتیاز را نیز
            بررسی می‌کند.
          </p>
          {authoring.storageWarning ? (
            <p className="catalog-incomplete" role="status">
              مرورگر نتوانست نسخهٔ بازیابی محلی را نگه دارد.
            </p>
          ) : null}
        </div>
        <button
          className="ui-button ui-button--primary ui-button--medium"
          disabled={authoring.pending}
          name="intent"
          value="save"
        >
          {authoring.pending ? "در حال ذخیره…" : "ذخیره پیش‌نویس"}
        </button>
        {test && canPublish && test.status !== "ARCHIVED" ? (
          <button
            className="ui-button ui-button--secondary ui-button--medium"
            disabled={authoring.pending}
            name="intent"
            value="publish"
          >
            {authoring.pending
              ? "در حال بررسی…"
              : test.status === "PUBLISHED"
                ? "ذخیره و انتشار نسخه جدید"
                : "ذخیره و انتشار"}
          </button>
        ) : null}
      </div>
    </form>
  );
}
