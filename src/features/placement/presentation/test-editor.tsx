import type { AwaitedPlacementTestEditor } from "./types";

import { Checkbox, Input, Textarea } from "@/components/ui";

import { savePlacementTestAction } from "../application/actions";
import { ActionForm } from "@/features/catalog/presentation/action-form";

const localDateTime = (value: Date | null | undefined) =>
  value
    ? new Date(value.getTime() - value.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16)
    : "";

export function PlacementTestEditor({
  test,
  courses,
}: {
  test: AwaitedPlacementTestEditor | null;
  courses: readonly { id: string; title: string; slug: string }[];
}) {
  const levelRules =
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
  return (
    <ActionForm action={savePlacementTestAction}>
      {test ? <input type="hidden" name="id" value={test.id} /> : null}
      <section className="catalog-editor__section">
        <h2>تعریف آزمون</h2>
        <div className="catalog-form-grid">
          <Input
            label="کلید پایدار"
            name="key"
            required
            dir="ltr"
            defaultValue={test?.key ?? ""}
          />
          <Input
            label="عنوان"
            name="title"
            required
            defaultValue={test?.title ?? ""}
          />
          <Input
            label="نامک"
            name="slug"
            required
            dir="ltr"
            defaultValue={test?.slug ?? ""}
          />
          <Input
            label="زبان"
            name="language"
            required
            dir="ltr"
            defaultValue={test?.language ?? "fa"}
          />
        </div>
        <Textarea
          label="توضیح کوتاه"
          name="shortDescription"
          defaultValue={test?.shortDescription ?? ""}
        />
        <Textarea
          label="توضیح کامل"
          name="fullDescription"
          defaultValue={test?.fullDescription ?? ""}
        />
        <Textarea
          label="راهنمای آزمون"
          name="instructions"
          defaultValue={test?.instructions ?? ""}
          description="برای انتشار الزامی است؛ متن ساده و بدون HTML."
        />
      </section>
      <section className="catalog-editor__section">
        <h2>سیاست اجرا و دسترسی</h2>
        <div className="catalog-form-grid">
          <Input
            label="محدودیت زمان (دقیقه)"
            name="timeLimitMinutes"
            type="number"
            min={1}
            defaultValue={test?.timeLimitMinutes ?? ""}
          />
          <Input
            label="تعداد مجاز تلاش"
            name="attemptLimit"
            type="number"
            min={1}
            defaultValue={test?.attemptLimit ?? ""}
          />
          <Input
            label="فاصله تلاش مجدد (ساعت)"
            name="retakeCooldownHours"
            type="number"
            min={0}
            defaultValue={test?.retakeCooldownHours ?? ""}
          />
          <Input
            label="شروع دسترسی"
            name="activeFrom"
            type="datetime-local"
            defaultValue={localDateTime(test?.activeFrom)}
          />
          <Input
            label="پایان دسترسی"
            name="activeUntil"
            type="datetime-local"
            defaultValue={localDateTime(test?.activeUntil)}
          />
        </div>
        <div className="placement-choice-grid">
          <Checkbox
            label="ترتیب تصادفی سؤال‌ها"
            name="randomizeQuestions"
            defaultChecked={test?.randomizeQuestions}
          />
          <Checkbox
            label="ترتیب تصادفی گزینه‌ها"
            name="randomizeOptions"
            defaultChecked={test?.randomizeOptions}
          />
          <Checkbox
            label="نمایش پیشرفت"
            name="showProgress"
            defaultChecked={test?.showProgress ?? true}
          />
          <Checkbox
            label="اجازه بازگشت"
            name="allowPreviousNavigation"
            defaultChecked={test?.allowPreviousNavigation ?? true}
          />
          <Checkbox
            label="نیازمند ورود"
            name="requireAuthentication"
            defaultChecked={test?.requireAuthentication ?? true}
          />
          <Checkbox
            label="نیازمند بررسی گفتاری"
            name="speakingReviewMode"
            defaultChecked={test?.speakingReviewMode}
          />
          <Checkbox
            label="نیازمند بررسی نوشتاری"
            name="writingReviewMode"
            defaultChecked={test?.writingReviewMode}
          />
        </div>
      </section>
      <section className="catalog-editor__section">
        <h2>سطح‌ها و پیشنهاد دوره</h2>
        <Textarea
          label="قواعد سطح"
          name="levelRules"
          defaultValue={levelRules}
          description="هر خط: key | عنوان | حداقل | حداکثر | توضیح | متن پیشنهاد | شناسه دوره‌ها با کاما. بازه‌ها باید از صفر تا مجموع امتیاز پیوسته باشند."
        />
        {courses.length ? (
          <details>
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
      <section className="catalog-editor__section">
        <h2>SEO</h2>
        <div className="catalog-form-grid">
          <Input
            label="عنوان SEO"
            name="seoTitle"
            defaultValue={test?.seoTitle ?? ""}
          />
          <Input
            label="توضیح SEO"
            name="seoDescription"
            defaultValue={test?.seoDescription ?? ""}
          />
        </div>
      </section>
      <button className="ui-button ui-button--primary ui-button--medium">
        ذخیره پیش‌نویس
      </button>
    </ActionForm>
  );
}
