import { officialBrand } from "../../config/brand";

export const fa = {
  metadata: {
    title: officialBrand.bilingualName,
    description: officialBrand.persianDescription,
  },
  shell: {
    skipToContent: "رفتن به محتوای اصلی",
    eyebrow: "زیرساخت فنی",
    title: `${officialBrand.persianName} در حال آماده‌سازی است`,
    description:
      "این صفحه فقط پوستهٔ فنی فاز نخست است. تجربهٔ نهایی و هویت بصری در فازهای بعد طراحی می‌شود.",
  },
  errors: {
    title: "مشکلی پیش آمد",
    description: "درخواست شما انجام نشد. لطفاً دوباره تلاش کنید.",
    retry: "تلاش دوباره",
    notFoundTitle: "صفحه پیدا نشد",
    notFoundDescription: "نشانی واردشده وجود ندارد یا جابه‌جا شده است.",
    home: "بازگشت به صفحهٔ اصلی",
  },
} as const;
