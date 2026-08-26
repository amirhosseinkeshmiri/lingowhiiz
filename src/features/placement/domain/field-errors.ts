import type { z } from "zod";

const testMessages: Record<string, string> = {
  key: "کلید پایدار باید ۲ تا ۸۰ نویسه و فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.",
  title: "عنوان آزمون باید بین ۲ تا ۱۸۰ نویسه باشد.",
  slug: "نامک باید بین ۲ تا ۱۴۰ نویسه و فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.",
  language: "زبان آزمون باید بین ۲ تا ۲۰ نویسه باشد.",
  shortDescription: "توضیح کوتاه باید حداکثر ۴۲۰ نویسه باشد.",
  fullDescription: "توضیح کامل باید حداکثر ۱۰٬۰۰۰ نویسه باشد.",
  instructions: "راهنمای آزمون باید حداکثر ۱۰٬۰۰۰ نویسه باشد.",
  timeLimitMinutes:
    "محدودیت زمان باید یک عدد صحیح بزرگ‌تر از صفر بر حسب دقیقه باشد.",
  attemptLimit: "تعداد تلاش باید یک عدد صحیح بزرگ‌تر از صفر باشد.",
  retakeCooldownHours:
    "فاصله تلاش مجدد باید یک عدد صحیح صفر یا بیشتر بر حسب ساعت باشد.",
  activeFrom: "زمان شروع دسترسی معتبر نیست.",
  activeUntil: "زمان پایان دسترسی معتبر نیست.",
  levelRules:
    "قواعد سطح معتبر نیستند؛ قالب، بازه امتیاز و شناسه دوره‌ها را بررسی کنید.",
  seoTitle: "عنوان SEO باید حداکثر ۱۸۰ نویسه باشد.",
  seoDescription: "توضیح SEO باید حداکثر ۳۲۰ نویسه باشد.",
};

const questionMessages: Record<string, string> = {
  prompt: "صورت سؤال باید بین ۲ تا ۱۰٬۰۰۰ نویسه باشد.",
  supportingText: "متن پشتیبان باید حداکثر ۱۰٬۰۰۰ نویسه باشد.",
  mediaId: "یک رسانه موجود و معتبر انتخاب کنید.",
  skillCategoryId: "یک مهارت معتبر انتخاب کنید.",
  difficulty: "سطح دشواری معتبر نیست.",
  scoreWeight: "امتیاز سؤال باید یک عدد صحیح بین ۱ تا ۱۰٬۰۰۰ باشد.",
  explanation: "توضیح پاسخ باید حداکثر ۱۰٬۰۰۰ نویسه باشد.",
  options: "هر سؤال باید دقیقاً چهار گزینه غیرخالی داشته باشد.",
  correctIndex: "برای سؤال دقیقاً یک پاسخ صحیح انتخاب کنید.",
};

function failureMessage(fieldErrors: Record<string, string>, noun: string) {
  const count = new Intl.NumberFormat("fa-IR").format(
    Object.keys(fieldErrors).length,
  );
  return `ذخیره ${noun} انجام نشد. ${count} مورد نیاز به اصلاح دارد.`;
}

export function placementValidationFailure(
  error: z.ZodError,
  kind: "test" | "question",
) {
  const messages = kind === "test" ? testMessages : questionMessages;
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    if (!field || fieldErrors[field]) continue;
    fieldErrors[field] =
      issue.code === "custom" && issue.message !== "Invalid input"
        ? issue.message
        : (messages[field] ?? "این مقدار معتبر نیست.");
  }
  return {
    ok: false as const,
    message: failureMessage(fieldErrors, kind === "test" ? "آزمون" : "سؤال"),
    fieldErrors,
  };
}

export function placementFieldFailure(
  fieldErrors: Record<string, string>,
  message?: string,
) {
  return {
    ok: false as const,
    message: message ?? failureMessage(fieldErrors, "آزمون"),
    fieldErrors,
  };
}

export function placementQuestionFieldFailure(
  fieldErrors: Record<string, string>,
  message?: string,
) {
  return {
    ok: false as const,
    message: message ?? failureMessage(fieldErrors, "سؤال"),
    fieldErrors,
  };
}
