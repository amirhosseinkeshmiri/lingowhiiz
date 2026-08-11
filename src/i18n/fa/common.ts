import { officialBrand } from "../../config/brand";

export const fa = {
  metadata: {
    title: officialBrand.bilingualName,
    description: officialBrand.persianDescription,
  },
  shell: {
    skipToContent: "رفتن به محتوای اصلی",
    eyebrow: "آکادمی زبان",
    title: officialBrand.persianName,
    description: "مسیرهای آموزش زبان حضوری، آنلاین و خصوصی برای ارتباط مؤثر.",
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
