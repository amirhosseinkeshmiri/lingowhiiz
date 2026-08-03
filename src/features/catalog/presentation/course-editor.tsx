import type { CourseMode, Prisma } from "@prisma/client";

import { Checkbox, Input, Select, Textarea } from "@/components/ui";
import { saveCourseAction } from "../application/actions";
import { ActionForm } from "./action-form";

type CourseRecord = Prisma.CourseGetPayload<{
  include: {
    modes: true;
    books: true;
    prerequisites: true;
    outcomes: true;
    syllabusItems: true;
    instructors: true;
    schedules: true;
    galleryItems: true;
  };
}>;
type Options = Awaited<
  ReturnType<typeof import("../infrastructure/queries").getCourseEditorOptions>
>;

const modeLabels: Record<CourseMode, string> = {
  ONLINE: "آنلاین",
  IN_PERSON: "حضوری",
  PRIVATE: "خصوصی",
  HYBRID: "ترکیبی",
};
function join<T>(items: readonly T[] | undefined, pick: (item: T) => string) {
  return items?.map(pick).join("\n") ?? "";
}
function time(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function CourseEditor({
  course,
  options,
  canPublish,
}: {
  course?: CourseRecord;
  options: Options;
  canPublish: boolean;
}) {
  const selectedModes = new Set(course?.modes.map(({ mode }) => mode));
  const selectedInstructors = new Set(
    course?.instructors.map(({ instructorId }) => instructorId),
  );
  const selectedGallery = new Set(
    course?.galleryItems.map(({ mediaId }) => mediaId),
  );
  return (
    <ActionForm action={saveCourseAction}>
      <input type="hidden" name="id" value={course?.id ?? ""} />
      <section
        className="catalog-editor__section"
        aria-labelledby="course-basic"
      >
        <h2 id="course-basic">اطلاعات پایه</h2>
        <div className="catalog-form-grid">
          <Input
            label="عنوان دوره"
            name="title"
            required
            defaultValue={course?.title}
            maxLength={180}
          />
          <Input
            label="نامک انگلیسی"
            name="slug"
            required
            dir="ltr"
            defaultValue={course?.slug}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          />
          <Select
            label="دسته‌بندی"
            name="categoryId"
            required
            defaultValue={course?.categoryId}
          >
            <option value="">انتخاب کنید</option>
            {options.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title} · {item.status}
              </option>
            ))}
          </Select>
          <Input
            label="زبان"
            name="language"
            defaultValue={course?.language ?? ""}
            maxLength={80}
          />
          <Input
            label="سطح"
            name="level"
            defaultValue={course?.level ?? ""}
            maxLength={120}
          />
          <Input
            label="سن مناسب"
            name="suitableAgeText"
            defaultValue={course?.suitableAgeText ?? ""}
            maxLength={160}
          />
        </div>
        <Textarea
          label="توضیح کوتاه"
          name="shortDescription"
          defaultValue={course?.shortDescription ?? ""}
          maxLength={420}
        />
        <Textarea
          label="توضیح کامل"
          name="fullDescription"
          defaultValue={course?.fullDescription ?? ""}
          rows={7}
          maxLength={10000}
        />
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-purpose"
      >
        <h2 id="course-purpose">هدف و مخاطب</h2>
        <Textarea
          label="هدف دوره"
          name="goal"
          defaultValue={course?.goal ?? ""}
          rows={4}
        />
        <Textarea
          label="مخاطبان"
          name="audience"
          defaultValue={course?.audience ?? ""}
        />
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-mode"
      >
        <h2 id="course-mode">شیوه برگزاری</h2>
        <fieldset className="catalog-check-grid">
          <legend>حداقل یک شیوه را انتخاب کنید</legend>
          {Object.entries(modeLabels).map(([value, label]) => (
            <Checkbox
              key={value}
              label={label}
              name="modes"
              value={value}
              defaultChecked={selectedModes.has(value as CourseMode)}
            />
          ))}
        </fieldset>
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-price"
      >
        <h2 id="course-price">مدت، ظرفیت و شهریه</h2>
        <div className="catalog-form-grid">
          <Input
            label="مدت دوره"
            name="durationText"
            defaultValue={course?.durationText ?? ""}
          />
          <Input
            label="تعداد جلسه"
            name="sessionCount"
            type="number"
            min={1}
            defaultValue={course?.sessionCount ?? ""}
          />
          <Input
            label="ظرفیت"
            name="capacity"
            type="number"
            min={1}
            defaultValue={course?.capacity ?? ""}
          />
          <Select
            label="نوع شهریه"
            name="pricingType"
            defaultValue={course?.pricingType ?? "UNSET"}
          >
            <option value="UNSET">تعیین‌نشده</option>
            <option value="FIXED">مبلغ ثابت</option>
            <option value="CONTACT">تماس برای شهریه</option>
          </Select>
          <Input
            label="شهریه در کوچک‌ترین واحد پول"
            name="priceMinor"
            inputMode="numeric"
            dir="ltr"
            defaultValue={course?.priceMinor?.toString() ?? ""}
          />
          <Input
            label="مبلغ تخفیف"
            name="discountPriceMinor"
            inputMode="numeric"
            dir="ltr"
            defaultValue={course?.discountPriceMinor?.toString() ?? ""}
          />
          <Input
            label="واحد پول"
            name="currency"
            dir="ltr"
            defaultValue={course?.currency ?? "IRR"}
            maxLength={3}
          />
          <Select
            label="وضعیت ثبت‌نام"
            name="registrationStatus"
            defaultValue={course?.registrationStatus ?? "CLOSED"}
          >
            <option value="CLOSED">بسته</option>
            <option value="CONTACT">نیازمند تماس</option>
            <option value="OPEN">باز</option>
          </Select>
        </div>
        <Textarea
          label="راهنمای ثبت‌نام یا مشاوره"
          name="registrationInstructions"
          defaultValue={course?.registrationInstructions ?? ""}
        />
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-content"
      >
        <h2 id="course-content">جزئیات آموزشی</h2>
        <p className="catalog-help">
          هر مورد را در یک خط بنویسید؛ ترتیب خطوط، ترتیب نمایش است.
        </p>
        <Textarea
          label="کتاب‌ها و منابع"
          name="books"
          defaultValue={join(course?.books, (item) => item.title)}
        />
        <Textarea
          label="پیش‌نیازها"
          name="prerequisites"
          defaultValue={join(course?.prerequisites, (item) => item.text)}
        />
        <Textarea
          label="دستاوردهای یادگیری"
          name="outcomes"
          defaultValue={join(course?.outcomes, (item) => item.text)}
        />
        <Textarea
          label="سرفصل‌ها"
          name="syllabus"
          defaultValue={join(course?.syllabusItems, (item) => item.title)}
        />
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-team"
      >
        <h2 id="course-team">مدرس‌ها و برنامه کلاس</h2>
        <fieldset className="catalog-check-grid">
          <legend>مدرس‌های دوره</legend>
          {options.instructors.length ? (
            options.instructors.map((item) => (
              <Checkbox
                key={item.id}
                label={`${item.displayName} · ${item.status}`}
                name="instructorIds"
                value={item.id}
                defaultChecked={selectedInstructors.has(item.id)}
              />
            ))
          ) : (
            <p>هنوز مدرسی ثبت نشده است.</p>
          )}
        </fieldset>
        <Textarea
          label="برنامه‌های کلاس"
          name="schedules"
          description="هر خط: YYYY-MM-DD | روز هفته ۰ تا ۶ | HH:MM | HH:MM | شناسه شعبه اختیاری"
          defaultValue={join(
            course?.schedules,
            (item) =>
              `${item.startDate.toISOString().slice(0, 10)} | ${item.dayOfWeek} | ${time(item.startMinutes)} | ${time(item.endMinutes)} | ${item.branchId ?? ""}`,
          )}
        />
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-media"
      >
        <h2 id="course-media">رسانه و SEO</h2>
        <Select
          label="تصویر کاور"
          name="coverMediaId"
          defaultValue={course?.coverMediaId ?? ""}
        >
          <option value="">بدون تصویر</option>
          {options.media.map((item) => (
            <option key={item.id} value={item.id}>
              {item.fileName} · {item.altText ?? "بدون alt"}
            </option>
          ))}
        </Select>
        <fieldset className="catalog-check-grid">
          <legend>گالری دوره</legend>
          {options.media.map((item) => (
            <Checkbox
              key={item.id}
              label={item.fileName}
              description={item.altText ?? "بدون متن جایگزین"}
              name="galleryMediaIds"
              value={item.id}
              defaultChecked={selectedGallery.has(item.id)}
            />
          ))}
        </fieldset>
        <div className="catalog-form-grid">
          <Input
            label="عنوان SEO"
            name="seoTitle"
            defaultValue={course?.seoTitle ?? ""}
            maxLength={180}
          />
          <Input
            label="توضیح SEO"
            name="seoDescription"
            defaultValue={course?.seoDescription ?? ""}
            maxLength={320}
          />
        </div>
        <Checkbox
          label="دوره ویژه"
          name="featured"
          defaultChecked={course?.featured}
        />
      </section>
      <div className="catalog-editor__actions">
        <button
          className="ui-button ui-button--primary ui-button--medium"
          name="intent"
          value="save"
        >
          ذخیره پیش‌نویس
        </button>
        {canPublish ? (
          <>
            <button
              className="ui-button ui-button--secondary ui-button--medium"
              name="intent"
              value="publish"
            >
              انتشار
            </button>
            {course?.status === "PUBLISHED" ? (
              <button
                className="ui-button ui-button--outline ui-button--medium"
                name="intent"
                value="unpublish"
              >
                لغو انتشار
              </button>
            ) : null}
            {course ? (
              <button
                className="ui-button ui-button--danger ui-button--medium"
                name="intent"
                value="archive"
              >
                آرشیو
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </ActionForm>
  );
}
