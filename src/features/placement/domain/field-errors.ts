import type { z } from "zod";

const testMessages: Record<string, string> = {
  title: "عنوان آزمون باید بین ۲ تا ۱۸۰ نویسه باشد.",
  maximumScore: "حداکثر امتیاز باید عدد صحیح مثبت باشد.",
  courses: "دوره‌ها و بازه‌های امتیاز را بررسی کنید.",
  questions: "سؤال‌ها و چهار گزینه هر سؤال را بررسی کنید.",
};

function failureMessage(fieldErrors: Record<string, string>, noun: string) {
  const count = new Intl.NumberFormat("fa-IR").format(
    Object.keys(fieldErrors).length,
  );
  return `ذخیره ${noun} انجام نشد. ${count} مورد نیاز به اصلاح دارد.`;
}

export function placementValidationFailure(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    if (!field || fieldErrors[field]) continue;
    fieldErrors[field] =
      issue.code === "custom" && issue.message !== "Invalid input"
        ? issue.message
        : (testMessages[field] ?? "این مقدار معتبر نیست.");
  }
  return {
    ok: false as const,
    message: failureMessage(fieldErrors, "آزمون"),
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
