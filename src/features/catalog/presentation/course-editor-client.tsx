"use client";

import type {
  CourseMode,
  PricingType,
  PublicationStatus,
  RegistrationStatus,
} from "@prisma/client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Checkbox, Input, Select, Textarea } from "@/components/ui";
import {
  courseFieldGuidance,
  guidanceText,
} from "@/features/admin/domain/field-guidance";
import {
  adminRecoveryKey,
  type AdminRecoveryDraft,
} from "@/features/admin/domain/recovery-draft";
import {
  AdminErrorSummary,
  AdminRecoveryNotice,
  AdminSaveStatus,
  useAdminAuthoringForm,
} from "@/features/admin/presentation/admin-authoring";

import {
  saveCourseAction,
  type CatalogActionState,
} from "../application/actions";
import { normalizeCourseSlug } from "../domain/validation";

const courseModeLabels: Record<CourseMode, string> = {
  ONLINE: "آنلاین",
  IN_PERSON: "حضوری",
  PRIVATE: "خصوصی",
  HYBRID: "ترکیبی",
};

type ScheduleRow = {
  key: string;
  startDate: string;
  endDate: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  branchId: string;
};

type CourseEditorValue = {
  id: string;
  updatedAt: string;
  status: PublicationStatus;
  title: string;
  slug: string;
  categoryId: string;
  shortDescription: string;
  fullDescription: string;
  goal: string;
  audience: string;
  suitableAgeText: string;
  language: string;
  level: string;
  durationText: string;
  sessionCount: string;
  capacity: string;
  pricingType: PricingType;
  priceMinor: string;
  discountPriceMinor: string;
  currency: string;
  registrationStatus: RegistrationStatus;
  registrationInstructions: string;
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  modes: CourseMode[];
  books: string;
  prerequisites: string;
  outcomes: string;
  syllabus: string;
  instructorIds: string[];
  coverMediaId: string;
  galleryMediaIds: string[];
  schedules: ScheduleRow[];
};

type CourseEditorOptions = {
  categories: readonly {
    id: string;
    title: string;
    status: PublicationStatus;
  }[];
  instructors: readonly {
    id: string;
    displayName: string;
    status: PublicationStatus;
  }[];
  branches: readonly {
    id: string;
    title: string;
    status: PublicationStatus;
  }[];
  media: readonly {
    id: string;
    fileName: string;
    altText: string | null;
    status: string;
  }[];
};

const weekdays = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
] as const;

function groupError(id: string, message: string | undefined) {
  return message ? (
    <p className="ui-field-error" id={id} role="alert">
      {message}
    </p>
  ) : null;
}

function schedulesFromRecovery(draft: AdminRecoveryDraft): ScheduleRow[] {
  const values = draft.fields;
  const count = values.scheduleStartDate?.length ?? 0;
  return Array.from({ length: count }, (_, index) => ({
    key: `recovery-${index}`,
    startDate: values.scheduleStartDate?.[index] ?? "",
    endDate: values.scheduleEndDate?.[index] ?? "",
    dayOfWeek: values.scheduleDayOfWeek?.[index] ?? "0",
    startTime: values.scheduleStartTime?.[index] ?? "",
    endTime: values.scheduleEndTime?.[index] ?? "",
    branchId: values.scheduleBranchId?.[index] ?? "",
  }));
}

const courseFieldLabels: Record<string, string> = {
  title: "عنوان دوره",
  slug: "نامک و آدرس دوره",
  categoryId: "دسته‌بندی",
  modes: "شیوه برگزاری",
  shortDescription: "توضیح کوتاه",
  fullDescription: "توضیح کامل",
  goal: "هدف دوره",
  audience: "مخاطبان",
  outcomes: "دستاوردهای یادگیری",
  sessionCount: "تعداد جلسه",
  capacity: "ظرفیت",
  pricingType: "نوع شهریه",
  priceMinor: "شهریه",
  discountPriceMinor: "مبلغ تخفیف",
  schedules: "برنامه کلاس",
  instructorIds: "مدرس‌ها",
  coverMediaId: "تصویر کاور",
  galleryMediaIds: "گالری",
};

function CoursePublicationReadiness({
  formRef,
}: {
  formRef: React.RefObject<HTMLFormElement | null>;
}) {
  const [ready, setReady] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const update = () => {
      const data = new FormData(form);
      setReady({
        shortDescription: Boolean(
          String(data.get("shortDescription") ?? "").trim(),
        ),
        fullDescription: Boolean(
          String(data.get("fullDescription") ?? "").trim(),
        ),
        goal: Boolean(String(data.get("goal") ?? "").trim()),
        audience: Boolean(String(data.get("audience") ?? "").trim()),
        outcomes: Boolean(String(data.get("outcomes") ?? "").trim()),
        pricingType: data.get("pricingType") !== "UNSET",
      });
    };
    update();
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    return () => {
      form.removeEventListener("input", update);
      form.removeEventListener("change", update);
    };
  }, [formRef]);
  const requirements = [
    ["shortDescription", "توضیح کوتاه"],
    ["fullDescription", "توضیح کامل"],
    ["goal", "هدف دوره"],
    ["audience", "مخاطبان"],
    ["outcomes", "حداقل یک دستاورد"],
    ["pricingType", "وضعیت شهریه"],
  ] as const;
  return (
    <aside
      className="admin-publication-readiness"
      aria-labelledby="course-readiness-title"
    >
      <h2 id="course-readiness-title">آماده‌سازی انتشار</h2>
      <ul>
        {requirements.map(([key, label]) => (
          <li
            className={ready[key] ? "is-complete" : "is-incomplete"}
            key={key}
          >
            <span aria-hidden="true">{ready[key] ? "✓" : "!"}</span> {label}
          </li>
        ))}
      </ul>
      <p>
        پیش‌نویس با اطلاعات ناقص ذخیره می‌شود؛ انتشار به تکمیل همه موارد بالا
        نیاز دارد.
      </p>
    </aside>
  );
}

export function CourseEditorClient({
  course,
  options,
  canPublish,
  initialMessage,
}: {
  course?: CourseEditorValue | undefined;
  options: CourseEditorOptions;
  canPublish: boolean;
  initialMessage?: string | undefined;
}) {
  const initialState: CatalogActionState = {
    ok: Boolean(initialMessage),
    message: initialMessage ?? "",
  };
  const [title, setTitle] = useState(course?.title ?? "");
  const [slug, setSlug] = useState(course?.slug ?? "");
  const [schedules, setSchedules] = useState<ScheduleRow[]>(
    course?.schedules ?? [],
  );
  const slugManuallyEdited = useRef(Boolean(course?.slug));
  const nextScheduleKey = useRef(0);
  const authoring = useAdminAuthoringForm({
    action: saveCourseAction,
    initialState,
    draftKey: adminRecoveryKey("course", course?.id ?? "new"),
    serverUpdatedAt: course?.updatedAt ?? null,
    onBeforeRestore: (draft) => {
      setTitle(draft.fields.title?.[0] ?? "");
      setSlug(draft.fields.slug?.[0] ?? "");
      setSchedules(schedulesFromRecovery(draft));
    },
  });
  const { state, pending, formRef } = authoring;
  const router = useRouter();
  const currentStatus = state.savedStatus ?? course?.status ?? "DRAFT";

  useEffect(() => {
    if (state.ok && state.redirectTo) {
      router.replace(state.redirectTo);
      return;
    }
    if (state.ok && state.savedStatus) router.refresh();
  }, [router, state.ok, state.redirectTo, state.savedStatus]);

  useEffect(() => {
    const firstInvalidName = Object.keys(state.fieldErrors ?? {})[0];
    if (!firstInvalidName) return;
    const selector =
      firstInvalidName === "schedules"
        ? '[name="scheduleStartDate"]'
        : `[name="${firstInvalidName}"]`;
    const control = formRef.current?.querySelector(selector);
    if (control instanceof HTMLElement) control.focus();
  }, [formRef, state.fieldErrors]);

  const error = (name: string) => state.fieldErrors?.[name];
  const selectedModes = new Set(course?.modes ?? []);
  const selectedInstructors = new Set(course?.instructorIds ?? []);
  const selectedGallery = new Set(course?.galleryMediaIds ?? []);
  const hasAdvancedContent = Boolean(
    course?.books ||
    course?.prerequisites ||
    course?.syllabus ||
    course?.instructorIds.length,
  );
  const hasMediaOrSeo = Boolean(
    course?.coverMediaId ||
    course?.galleryMediaIds.length ||
    course?.seoTitle ||
    course?.seoDescription ||
    course?.featured,
  );

  function updateTitle(value: string) {
    setTitle(value);
    if (!slugManuallyEdited.current) setSlug(normalizeCourseSlug(value));
  }

  function addSchedule() {
    if (schedules.length >= 30) return;
    nextScheduleKey.current += 1;
    setSchedules((rows) => [
      ...rows,
      {
        key: `new-${nextScheduleKey.current}`,
        startDate: "",
        endDate: "",
        dayOfWeek: "0",
        startTime: "",
        endTime: "",
        branchId: "",
      },
    ]);
    authoring.markDirty();
  }

  return (
    <form
      {...authoring.formProps}
      aria-busy={pending || undefined}
      className="catalog-editor"
      noValidate
    >
      <input name="id" type="hidden" value={course?.id ?? ""} />
      <input name="updatedAt" type="hidden" value={course?.updatedAt ?? ""} />

      {authoring.recoveryDraft ? (
        <AdminRecoveryNotice
          draft={authoring.recoveryDraft}
          conflictsWithServer={authoring.recoveryConflictsWithServer}
          onRestore={authoring.restoreRecovery}
          onDiscard={authoring.discardRecovery}
        />
      ) : null}

      <CoursePublicationReadiness formRef={formRef} />

      <section
        aria-labelledby="course-essential"
        className="catalog-editor__section"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-essential">اطلاعات ضروری</h2>
            <p>برای ذخیرهٔ پیش‌نویس، همین بخش را کامل کنید.</p>
          </div>
          <span className="catalog-section-badge">گام ۱</span>
        </div>
        <div className="catalog-form-grid">
          <Input
            autoFocus={!course}
            description={guidanceText(courseFieldGuidance.title)}
            error={error("title")}
            label="عنوان دوره"
            maxLength={180}
            minLength={2}
            name="title"
            onChange={(event) => updateTitle(event.target.value)}
            required
            value={title}
          />
          <Input
            description={guidanceText(courseFieldGuidance.slug)}
            dir="ltr"
            error={error("slug")}
            label="نامک و آدرس دوره"
            maxLength={140}
            minLength={2}
            name="slug"
            onBlur={() => setSlug(normalizeCourseSlug(slug))}
            onChange={(event) => {
              slugManuallyEdited.current = true;
              setSlug(event.target.value);
            }}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            required
            title="فقط حروف کوچک انگلیسی، عدد و خط تیره؛ بدون فاصله"
            value={slug}
          />
          <Select
            defaultValue={course?.categoryId ?? ""}
            description={guidanceText(courseFieldGuidance.categoryId)}
            error={error("categoryId")}
            label="دسته‌بندی"
            name="categoryId"
            required
          >
            <option value="">انتخاب کنید</option>
            {options.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title} · {item.status}
              </option>
            ))}
          </Select>
          <Select
            defaultValue={course?.registrationStatus ?? "CLOSED"}
            description={guidanceText(courseFieldGuidance.registrationStatus)}
            error={error("registrationStatus")}
            label="وضعیت ثبت‌نام"
            name="registrationStatus"
          >
            <option value="CLOSED">بسته</option>
            <option value="CONTACT">نیازمند تماس</option>
            <option value="OPEN">باز</option>
          </Select>
        </div>
        <fieldset
          aria-describedby={`course-modes-help${error("modes") ? " course-modes-error" : ""}`}
          aria-invalid={error("modes") ? true : undefined}
          className="catalog-check-grid catalog-fieldset"
        >
          <legend>
            شیوهٔ برگزاری <span aria-label="الزامی">*</span>
          </legend>
          {Object.entries(courseModeLabels).map(([value, label]) => (
            <Checkbox
              defaultChecked={selectedModes.has(value as CourseMode)}
              key={value}
              label={label}
              name="modes"
              value={value}
            />
          ))}
        </fieldset>
        <p className="catalog-help" id="course-modes-help">
          {guidanceText(courseFieldGuidance.modes)}
        </p>
        {groupError("course-modes-error", error("modes"))}
        <Textarea
          defaultValue={course?.shortDescription ?? ""}
          description={guidanceText(courseFieldGuidance.shortDescription)}
          error={error("shortDescription")}
          label="توضیح کوتاه"
          maxLength={420}
          name="shortDescription"
          optional
        />
      </section>

      <section
        aria-labelledby="course-registration"
        className="catalog-editor__section"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-registration">مشخصات و شهریه</h2>
            <p>اطلاعات اجرایی دوره و نحوهٔ ثبت‌نام را مشخص کنید.</p>
          </div>
          <span className="catalog-section-badge">گام ۲</span>
        </div>
        <div className="catalog-form-grid">
          <Input
            defaultValue={course?.language ?? ""}
            description={guidanceText(courseFieldGuidance.language)}
            error={error("language")}
            label="زبان"
            maxLength={80}
            name="language"
            optional
          />
          <Input
            defaultValue={course?.level ?? ""}
            description={guidanceText(courseFieldGuidance.level)}
            error={error("level")}
            label="سطح"
            maxLength={120}
            name="level"
            optional
          />
          <Input
            defaultValue={course?.suitableAgeText ?? ""}
            description={guidanceText(courseFieldGuidance.suitableAgeText)}
            error={error("suitableAgeText")}
            label="سن مناسب"
            maxLength={160}
            name="suitableAgeText"
            optional
          />
          <Input
            defaultValue={course?.durationText ?? ""}
            description={guidanceText(courseFieldGuidance.durationText)}
            error={error("durationText")}
            label="مدت دوره"
            maxLength={160}
            name="durationText"
            optional
          />
          <Input
            defaultValue={course?.sessionCount ?? ""}
            description={guidanceText(courseFieldGuidance.sessionCount)}
            dir="ltr"
            error={error("sessionCount")}
            inputMode="numeric"
            label="تعداد جلسه"
            name="sessionCount"
            optional
          />
          <Input
            defaultValue={course?.capacity ?? ""}
            description={guidanceText(courseFieldGuidance.capacity)}
            dir="ltr"
            error={error("capacity")}
            inputMode="numeric"
            label="ظرفیت"
            name="capacity"
            optional
          />
          <Select
            defaultValue={course?.pricingType ?? "UNSET"}
            description={guidanceText(courseFieldGuidance.pricingType)}
            error={error("pricingType")}
            label="نوع شهریه"
            name="pricingType"
          >
            <option value="UNSET">تعیین‌نشده</option>
            <option value="FIXED">مبلغ ثابت</option>
            <option value="CONTACT">تماس برای شهریه</option>
          </Select>
          <Input
            defaultValue={course?.priceMinor ?? ""}
            description={guidanceText(courseFieldGuidance.priceMinor)}
            dir="ltr"
            error={error("priceMinor")}
            inputMode="numeric"
            label="شهریه در کوچک‌ترین واحد پول"
            name="priceMinor"
            optional
          />
          <Input
            defaultValue={course?.discountPriceMinor ?? ""}
            description={guidanceText(courseFieldGuidance.discountPriceMinor)}
            dir="ltr"
            error={error("discountPriceMinor")}
            inputMode="numeric"
            label="مبلغ تخفیف"
            name="discountPriceMinor"
            optional
          />
          <Input
            defaultValue={course?.currency ?? "IRR"}
            description={guidanceText(courseFieldGuidance.currency)}
            dir="ltr"
            error={error("currency")}
            label="واحد پول"
            maxLength={3}
            name="currency"
            optional
          />
        </div>
        <Textarea
          defaultValue={course?.registrationInstructions ?? ""}
          description={guidanceText(
            courseFieldGuidance.registrationInstructions,
          )}
          error={error("registrationInstructions")}
          label="راهنمای ثبت‌نام یا مشاوره"
          maxLength={4_000}
          name="registrationInstructions"
          optional
        />
      </section>

      <section
        aria-labelledby="course-public-content"
        className="catalog-editor__section"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-public-content">محتوای لازم برای انتشار</h2>
            <p>این اطلاعات پیش از نمایش عمومی دوره بررسی می‌شوند.</p>
          </div>
          <span className="catalog-section-badge">گام ۳</span>
        </div>
        <Textarea
          defaultValue={course?.fullDescription ?? ""}
          description={guidanceText(courseFieldGuidance.fullDescription)}
          error={error("fullDescription")}
          label="توضیح کامل"
          maxLength={10_000}
          name="fullDescription"
          optional
          rows={7}
        />
        <div className="catalog-form-grid">
          <Textarea
            defaultValue={course?.goal ?? ""}
            description={guidanceText(courseFieldGuidance.goal)}
            error={error("goal")}
            label="هدف دوره"
            maxLength={4_000}
            name="goal"
            optional
            rows={4}
          />
          <Textarea
            defaultValue={course?.audience ?? ""}
            description={guidanceText(courseFieldGuidance.audience)}
            error={error("audience")}
            label="مخاطبان"
            maxLength={320}
            name="audience"
            optional
          />
        </div>
        <Textarea
          defaultValue={course?.outcomes ?? ""}
          description={guidanceText(courseFieldGuidance.outcomes)}
          error={error("outcomes")}
          label="دستاوردهای یادگیری"
          name="outcomes"
          optional
        />
      </section>

      <details className="catalog-editor__disclosure" open={hasAdvancedContent}>
        <summary>جزئیات آموزشی و مدرس‌ها</summary>
        <div className="catalog-editor__disclosure-body">
          <p className="catalog-help">
            در فهرست‌های متنی، هر مورد را در یک خط بنویسید.
          </p>
          <Textarea
            defaultValue={course?.books ?? ""}
            description={guidanceText(courseFieldGuidance.books)}
            error={error("books")}
            label="کتاب‌ها و منابع"
            name="books"
            optional
          />
          <Textarea
            defaultValue={course?.prerequisites ?? ""}
            description={guidanceText(courseFieldGuidance.prerequisites)}
            error={error("prerequisites")}
            label="پیش‌نیازها"
            name="prerequisites"
            optional
          />
          <Textarea
            defaultValue={course?.syllabus ?? ""}
            description={guidanceText(courseFieldGuidance.syllabus)}
            error={error("syllabus")}
            label="سرفصل‌ها"
            name="syllabus"
            optional
          />
          <fieldset
            aria-describedby={
              error("instructorIds") ? "course-instructors-error" : undefined
            }
            aria-invalid={error("instructorIds") ? true : undefined}
            className="catalog-check-grid catalog-fieldset"
          >
            <legend>مدرس‌های دوره (اختیاری)</legend>
            {options.instructors.length ? (
              options.instructors.map((item) => (
                <Checkbox
                  defaultChecked={selectedInstructors.has(item.id)}
                  key={item.id}
                  label={`${item.displayName} · ${item.status}`}
                  name="instructorIds"
                  value={item.id}
                />
              ))
            ) : (
              <p>هنوز مدرسی ثبت نشده است.</p>
            )}
          </fieldset>
          {groupError("course-instructors-error", error("instructorIds"))}
          <p className="catalog-help">
            {guidanceText(courseFieldGuidance.instructorIds)}
          </p>
        </div>
      </details>

      <details
        className="catalog-editor__disclosure"
        open={Boolean(course?.schedules.length) || Boolean(error("schedules"))}
      >
        <summary>برنامهٔ کلاس و شعبه‌ها</summary>
        <div className="catalog-editor__disclosure-body">
          <p className="catalog-help">
            {guidanceText(courseFieldGuidance.schedules)}
          </p>
          <div className="catalog-schedule-list">
            {schedules.map((schedule, index) => (
              <fieldset className="catalog-schedule-row" key={schedule.key}>
                <legend>برنامه {index + 1}</legend>
                <div className="catalog-form-grid">
                  <Input
                    defaultValue={schedule.startDate}
                    error={index === 0 ? error("schedules") : undefined}
                    label={`تاریخ شروع برنامه ${index + 1}`}
                    name="scheduleStartDate"
                    type="date"
                  />
                  <Input
                    defaultValue={schedule.endDate}
                    label={`تاریخ پایان برنامه ${index + 1}`}
                    name="scheduleEndDate"
                    optional
                    type="date"
                  />
                  <Select
                    defaultValue={schedule.dayOfWeek}
                    label={`روز هفته برنامه ${index + 1}`}
                    name="scheduleDayOfWeek"
                  >
                    {weekdays.map((label, value) => (
                      <option key={label} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                  <Input
                    defaultValue={schedule.startTime}
                    label={`زمان شروع برنامه ${index + 1}`}
                    name="scheduleStartTime"
                    type="time"
                  />
                  <Input
                    defaultValue={schedule.endTime}
                    label={`زمان پایان برنامه ${index + 1}`}
                    name="scheduleEndTime"
                    type="time"
                  />
                  <Select
                    defaultValue={schedule.branchId}
                    label={`شعبه برنامه ${index + 1}`}
                    name="scheduleBranchId"
                    optional
                  >
                    <option value="">بدون شعبه</option>
                    {options.branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.title} · {branch.status}
                      </option>
                    ))}
                  </Select>
                </div>
                <button
                  className="ui-button ui-button--ghost ui-button--small"
                  onClick={() => {
                    authoring.markDirty();
                    setSchedules((rows) =>
                      rows.filter((row) => row.key !== schedule.key),
                    );
                  }}
                  type="button"
                >
                  حذف این برنامه
                </button>
              </fieldset>
            ))}
          </div>
          {!schedules.length
            ? groupError("course-schedules-error", error("schedules"))
            : null}
          <button
            className="ui-button ui-button--outline ui-button--medium"
            disabled={schedules.length >= 30}
            onClick={addSchedule}
            type="button"
          >
            افزودن برنامهٔ کلاس
          </button>
        </div>
      </details>

      <details className="catalog-editor__disclosure" open={hasMediaOrSeo}>
        <summary>رسانه، گالری و SEO</summary>
        <div className="catalog-editor__disclosure-body">
          <p className="catalog-help">
            این فرم فقط رسانهٔ موجود را به دوره متصل می‌کند و فایلی بارگذاری
            نمی‌کند.
          </p>
          <Select
            defaultValue={course?.coverMediaId ?? ""}
            description={guidanceText(courseFieldGuidance.coverMediaId)}
            error={error("coverMediaId")}
            label="تصویر کاور"
            name="coverMediaId"
            optional
          >
            <option value="">بدون تصویر</option>
            {options.media.map((item) => (
              <option key={item.id} value={item.id}>
                {item.fileName} · {item.status} ·{" "}
                {item.altText ?? "بدون متن جایگزین"}
              </option>
            ))}
          </Select>
          <fieldset
            aria-describedby={
              error("galleryMediaIds") ? "course-gallery-error" : undefined
            }
            aria-invalid={error("galleryMediaIds") ? true : undefined}
            className="catalog-check-grid catalog-fieldset"
          >
            <legend>گالری دوره (اختیاری)</legend>
            {options.media.length ? (
              options.media.map((item) => (
                <Checkbox
                  defaultChecked={selectedGallery.has(item.id)}
                  description={item.altText ?? "بدون متن جایگزین"}
                  key={item.id}
                  label={`${item.fileName} · ${item.status}`}
                  name="galleryMediaIds"
                  value={item.id}
                />
              ))
            ) : (
              <p>رسانهٔ آماده‌ای برای انتخاب وجود ندارد.</p>
            )}
          </fieldset>
          {groupError("course-gallery-error", error("galleryMediaIds"))}
          <p className="catalog-help">
            {guidanceText(courseFieldGuidance.galleryMediaIds)}
          </p>
          <div className="catalog-form-grid">
            <Input
              defaultValue={course?.seoTitle ?? ""}
              description={guidanceText(courseFieldGuidance.seoTitle)}
              error={error("seoTitle")}
              label="عنوان SEO"
              maxLength={180}
              name="seoTitle"
              optional
            />
            <Input
              defaultValue={course?.seoDescription ?? ""}
              description={guidanceText(courseFieldGuidance.seoDescription)}
              error={error("seoDescription")}
              label="توضیح SEO"
              maxLength={320}
              name="seoDescription"
              optional
            />
          </div>
          <Checkbox
            defaultChecked={course?.featured}
            label="دوره ویژه"
            name="featured"
          />
        </div>
      </details>

      <div className="catalog-editor__actions">
        {!state.ok && state.message ? (
          <AdminErrorSummary
            message={state.message}
            fieldErrors={state.fieldErrors}
            fieldLabels={courseFieldLabels}
            formRef={formRef}
          />
        ) : state.message ? (
          <p className="catalog-message is-success" role="status">
            {state.message}
          </p>
        ) : null}
        <div className="admin-authoring-status-block">
          <AdminSaveStatus status={authoring.saveStatus} />
          <p>
            ذخیره پیش‌نویس اطلاعات ناقص را عمومی نمی‌کند. انتشار همه الزامات
            مشخص‌شده را بررسی می‌کند.
          </p>
          {authoring.storageWarning ? (
            <p className="catalog-incomplete" role="status">
              مرورگر نتوانست نسخهٔ بازیابی محلی را نگه دارد؛ پیش از خروج، ذخیره
              سمت سرور را انجام دهید.
            </p>
          ) : null}
        </div>
        <button
          className="ui-button ui-button--primary ui-button--medium"
          disabled={pending}
          name="intent"
          value={currentStatus === "ARCHIVED" ? "restore" : "save"}
        >
          {pending
            ? "در حال ذخیره…"
            : currentStatus === "PUBLISHED"
              ? "ذخیره تغییرات منتشرشده"
              : currentStatus === "ARCHIVED"
                ? "بازگردانی به پیش‌نویس"
                : "ذخیره پیش‌نویس"}
        </button>
        {canPublish && currentStatus === "DRAFT" ? (
          <button
            className="ui-button ui-button--secondary ui-button--medium"
            disabled={pending}
            name="intent"
            value="publish"
          >
            {pending ? "در حال بررسی…" : "انتشار"}
          </button>
        ) : null}
        {canPublish && currentStatus === "PUBLISHED" ? (
          <button
            className="ui-button ui-button--outline ui-button--medium"
            disabled={pending}
            name="intent"
            value="unpublish"
          >
            لغو انتشار
          </button>
        ) : null}
        {canPublish && course && currentStatus !== "ARCHIVED" ? (
          <button
            className="ui-button ui-button--danger ui-button--medium"
            disabled={pending}
            name="intent"
            value="archive"
          >
            آرشیو
          </button>
        ) : null}
        <span aria-live="polite" className="catalog-action-status">
          {pending ? "ذخیرهٔ اطلاعات دوره در حال انجام است." : ""}
        </span>
      </div>
    </form>
  );
}
