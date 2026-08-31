import type { z } from "zod";

import { ValidationError } from "@/server/errors/app-error";

const messages: Record<string, string> = {
  title: "عنوان دوره باید بین ۲ تا ۱۸۰ نویسه باشد.",
  slug: "نامک باید بین ۲ تا ۱۴۰ نویسه و فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.",
  categoryId: "یک دسته‌بندی معتبر برای دوره انتخاب کنید.",
  shortDescription: "توضیح کوتاه باید حداکثر ۴۲۰ نویسه باشد.",
  fullDescription: "توضیح کامل باید حداکثر ۱۰٬۰۰۰ نویسه باشد.",
  goal: "هدف دوره باید حداکثر ۴٬۰۰۰ نویسه باشد.",
  audience: "مخاطبان باید حداکثر ۳۲۰ نویسه باشد.",
  suitableAgeText: "سن مناسب باید حداکثر ۱۶۰ نویسه باشد.",
  language: "زبان باید حداکثر ۸۰ نویسه باشد.",
  level: "سطح باید حداکثر ۱۲۰ نویسه باشد.",
  durationText: "مدت دوره باید حداکثر ۱۶۰ نویسه باشد.",
  sessionCount: "تعداد جلسه باید یک عدد صحیح بزرگ‌تر از صفر باشد.",
  capacity: "ظرفیت دوره باید یک عدد صحیح بزرگ‌تر از صفر باشد.",
  pricingType: "نوع شهریه را انتخاب کنید.",
  priceMinor: "شهریه باید یک عدد صحیح معتبر و بدون علامت باشد.",
  discountPriceMinor: "مبلغ تخفیف باید یک عدد صحیح معتبر و بدون علامت باشد.",
  currency: "واحد پول باید سه حرف انگلیسی مانند IRR باشد.",
  registrationStatus: "وضعیت ثبت‌نام را انتخاب کنید.",
  registrationInstructions: "راهنمای ثبت‌نام باید حداکثر ۴٬۰۰۰ نویسه باشد.",
  seoTitle: "عنوان SEO باید حداکثر ۱۸۰ نویسه باشد.",
  seoDescription: "توضیح SEO باید حداکثر ۳۲۰ نویسه باشد.",
  modes: "حداقل یک شیوهٔ برگزاری دوره را انتخاب کنید.",
  books: "حداکثر ۵۰ منبع، هر کدام حداکثر ۲۰۰ نویسه، وارد کنید.",
  prerequisites: "حداکثر ۵۰ پیش‌نیاز، هر کدام حداکثر ۵۰۰ نویسه، وارد کنید.",
  outcomes: "حداکثر ۵۰ دستاورد، هر کدام حداکثر ۵۰۰ نویسه، وارد کنید.",
  syllabus: "حداکثر ۱۰۰ سرفصل، هر کدام حداکثر ۲۰۰ نویسه، وارد کنید.",
  instructorIds: "مدرس‌های انتخاب‌شده معتبر نیستند.",
  coverMediaId: "تصویر کاور انتخاب‌شده معتبر نیست.",
  galleryMediaIds: "تصاویر گالری انتخاب‌شده معتبر نیستند.",
  schedules: "اطلاعات برنامهٔ کلاس معتبر نیست.",
  descriptionDocument: "توضیحات دوره معتبر نیست.",
  placementScoreMin: "حداقل امتیاز تعیین سطح باید عدد صحیح صفر یا بیشتر باشد.",
  placementScoreMax: "حداکثر امتیاز تعیین سطح معتبر نیست.",
  priceRial: "قیمت دوره باید مبلغ صحیح و بدون علامت به ریال باشد.",
};

function failureMessage(fieldErrors: Record<string, string>) {
  const count = Object.keys(fieldErrors).length;
  return `ذخیره دوره انجام نشد. ${new Intl.NumberFormat("fa-IR").format(count)} مورد نیاز به اصلاح دارد.`;
}

export class CourseFieldError extends ValidationError {
  readonly fieldErrors: Record<string, string>;

  constructor(fieldErrors: Record<string, string>, message?: string) {
    super(message ?? failureMessage(fieldErrors));
    this.fieldErrors = fieldErrors;
  }
}

export function courseFieldFailure(
  fieldErrors: Record<string, string>,
  message?: string,
) {
  return {
    ok: false as const,
    message: message ?? failureMessage(fieldErrors),
    fieldErrors,
  };
}

export function courseValidationFailure(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    if (!field || fieldErrors[field]) continue;
    fieldErrors[field] =
      issue.code === "custom" && issue.message !== "Invalid input"
        ? issue.message
        : (messages[field] ?? "این مقدار معتبر نیست.");
  }
  return courseFieldFailure(fieldErrors);
}
