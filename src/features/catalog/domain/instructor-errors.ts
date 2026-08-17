import type { z } from "zod";

const messages: Record<string, string> = {
  firstName: "نام باید حداکثر ۱۰۰ نویسه باشد.",
  lastName: "نام خانوادگی باید حداکثر ۱۲۰ نویسه باشد.",
  displayName: "نام نمایشی باید بین ۲ تا ۱۸۰ نویسه باشد.",
  slug: "نامک باید بین ۲ تا ۱۴۰ نویسه و فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.",
  shortBio: "معرفی کوتاه باید حداکثر ۴۲۰ نویسه باشد.",
  biography: "زندگی‌نامه باید حداکثر ۱۰٬۰۰۰ نویسه باشد.",
  experienceSummary: "خلاصه تجربه باید حداکثر ۴٬۰۰۰ نویسه باشد.",
  yearsOfExperience: "سال‌های تجربه باید یک عدد صحیح بزرگ‌تر از صفر باشد.",
  seoTitle: "عنوان SEO باید حداکثر ۱۸۰ نویسه باشد.",
  seoDescription: "توضیح SEO باید حداکثر ۳۲۰ نویسه باشد.",
  expertise: "حداکثر ۵۰ تخصص، هر کدام حداکثر ۱۸۰ نویسه، وارد کنید.",
  certificates: "حداکثر ۵۰ مدرک، هر کدام حداکثر ۲۰۰ نویسه، وارد کنید.",
  profileMediaId: "تصویر پروفایل انتخاب‌شده معتبر نیست.",
};

export function instructorValidationFailure(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    if (field && !fieldErrors[field])
      fieldErrors[field] = messages[field] ?? "این مقدار معتبر نیست.";
  }
  return {
    ok: false as const,
    message: "فیلدهای مشخص‌شده را اصلاح کنید.",
    fieldErrors,
  };
}
