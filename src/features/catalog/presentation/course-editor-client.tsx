"use client";

import type {
  CourseMode,
  PricingType,
  PublicationStatus,
  RegistrationStatus,
} from "@prisma/client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Checkbox, Input, Select, Textarea } from "@/components/ui";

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
  const [state, formAction, pending] = useActionState(
    saveCourseAction,
    initialState,
  );
  const [title, setTitle] = useState(course?.title ?? "");
  const [slug, setSlug] = useState(course?.slug ?? "");
  const [schedules, setSchedules] = useState<ScheduleRow[]>(
    course?.schedules ?? [],
  );
  const slugManuallyEdited = useRef(Boolean(course?.slug));
  const nextScheduleKey = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const lastSubmission = useRef<FormData>(null);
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
    const submitted = lastSubmission.current;
    const form = formRef.current;
    if (!submitted || !form) return;
    for (const control of form.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("input, select, textarea")) {
      if (
        !control.name ||
        (control instanceof HTMLInputElement && control.type === "hidden")
      )
        continue;
      const values = submitted.getAll(control.name).map(String);
      if (
        control instanceof HTMLInputElement &&
        ["checkbox", "radio"].includes(control.type)
      ) {
        control.checked = values.includes(control.value);
      } else if (control instanceof HTMLSelectElement && control.multiple) {
        for (const option of control.options)
          option.selected = values.includes(option.value);
      } else if (values[0] !== undefined) {
        control.value = values[0];
      }
    }
  }, [state]);

  useEffect(() => {
    const firstInvalidName = Object.keys(state.fieldErrors ?? {})[0];
    if (!firstInvalidName) return;
    const selector =
      firstInvalidName === "schedules"
        ? '[name="scheduleStartDate"]'
        : `[name="${firstInvalidName}"]`;
    const control = formRef.current?.querySelector(selector);
    if (control instanceof HTMLElement) control.focus();
  }, [state.fieldErrors]);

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
  }

  return (
    <form
      action={formAction}
      aria-busy={pending || undefined}
      className="catalog-editor"
      noValidate
      onSubmit={(event) => {
        lastSubmission.current = new FormData(event.currentTarget);
      }}
      ref={formRef}
    >
      <input name="id" type="hidden" value={course?.id ?? ""} />
      <input name="updatedAt" type="hidden" value={course?.updatedAt ?? ""} />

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
            description="از حروف کوچک انگلیسی، عدد و خط تیره استفاده کنید. برای عنوان انگلیسی به‌صورت خودکار پیشنهاد می‌شود."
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
          aria-describedby={error("modes") ? "course-modes-error" : undefined}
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
        {groupError("course-modes-error", error("modes"))}
        <Textarea
          defaultValue={course?.shortDescription ?? ""}
          description="برای انتشار اجباری است؛ حداکثر ۴۲۰ نویسه"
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
            error={error("language")}
            label="زبان"
            maxLength={80}
            name="language"
            optional
          />
          <Input
            defaultValue={course?.level ?? ""}
            error={error("level")}
            label="سطح"
            maxLength={120}
            name="level"
            optional
          />
          <Input
            defaultValue={course?.suitableAgeText ?? ""}
            error={error("suitableAgeText")}
            label="سن مناسب"
            maxLength={160}
            name="suitableAgeText"
            optional
          />
          <Input
            defaultValue={course?.durationText ?? ""}
            error={error("durationText")}
            label="مدت دوره"
            maxLength={160}
            name="durationText"
            optional
          />
          <Input
            defaultValue={course?.sessionCount ?? ""}
            dir="ltr"
            error={error("sessionCount")}
            inputMode="numeric"
            label="تعداد جلسه"
            name="sessionCount"
            optional
          />
          <Input
            defaultValue={course?.capacity ?? ""}
            dir="ltr"
            error={error("capacity")}
            inputMode="numeric"
            label="ظرفیت"
            name="capacity"
            optional
          />
          <Select
            defaultValue={course?.pricingType ?? "UNSET"}
            description="برای انتشار باید مبلغ ثابت یا تماس برای شهریه را انتخاب کنید."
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
            description="رقم فارسی یا انگلیسی پذیرفته می‌شود."
            dir="ltr"
            error={error("priceMinor")}
            inputMode="numeric"
            label="شهریه در کوچک‌ترین واحد پول"
            name="priceMinor"
            optional
          />
          <Input
            defaultValue={course?.discountPriceMinor ?? ""}
            dir="ltr"
            error={error("discountPriceMinor")}
            inputMode="numeric"
            label="مبلغ تخفیف"
            name="discountPriceMinor"
            optional
          />
          <Input
            defaultValue={course?.currency ?? "IRR"}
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
          description="برای انتشار اجباری است؛ حداکثر ۱۰٬۰۰۰ نویسه"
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
            description="برای انتشار اجباری است."
            error={error("goal")}
            label="هدف دوره"
            maxLength={4_000}
            name="goal"
            optional
            rows={4}
          />
          <Textarea
            defaultValue={course?.audience ?? ""}
            description="برای انتشار اجباری است."
            error={error("audience")}
            label="مخاطبان"
            maxLength={320}
            name="audience"
            optional
          />
        </div>
        <Textarea
          defaultValue={course?.outcomes ?? ""}
          description="هر دستاورد در یک خط؛ برای انتشار حداقل یک مورد لازم است."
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
            error={error("books")}
            label="کتاب‌ها و منابع"
            name="books"
            optional
          />
          <Textarea
            defaultValue={course?.prerequisites ?? ""}
            error={error("prerequisites")}
            label="پیش‌نیازها"
            name="prerequisites"
            optional
          />
          <Textarea
            defaultValue={course?.syllabus ?? ""}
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
        </div>
      </details>

      <details
        className="catalog-editor__disclosure"
        open={Boolean(course?.schedules.length) || Boolean(error("schedules"))}
      >
        <summary>برنامهٔ کلاس و شعبه‌ها</summary>
        <div className="catalog-editor__disclosure-body">
          <p className="catalog-help">
            تاریخ‌ها شمسی نیستند و باید از انتخابگر تاریخ میلادی وارد شوند. برای
            کلاس حضوری، هنگام انتشار انتخاب شعبه اجباری است.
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
                  onClick={() =>
                    setSchedules((rows) =>
                      rows.filter((row) => row.key !== schedule.key),
                    )
                  }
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
          <div className="catalog-form-grid">
            <Input
              defaultValue={course?.seoTitle ?? ""}
              error={error("seoTitle")}
              label="عنوان SEO"
              maxLength={180}
              name="seoTitle"
              optional
            />
            <Input
              defaultValue={course?.seoDescription ?? ""}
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
        {state.message ? (
          <div
            className={`catalog-message ${state.ok ? "is-success" : "is-error"}`}
            role={state.ok ? "status" : "alert"}
          >
            <p>{state.message}</p>
            {state.fieldErrors ? (
              <ul>
                {Object.entries(state.fieldErrors).map(([name, message]) => (
                  <li key={name}>{message}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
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
