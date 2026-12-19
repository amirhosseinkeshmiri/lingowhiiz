import { z } from "zod";
import { tehranDate } from "@/features/crm/domain";
import { ValidationError } from "@/server/errors/app-error";

export const campaignStatuses = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const scheduleStates = ["upcoming", "active", "ended"] as const;
export const heroMimeTypes = ["image/jpeg", "image/png", "image/webp"];
export function heroPreviewPath(storageKey: string) {
  return `/media/${storageKey.split("/").map(encodeURIComponent).join("/")}`;
}
export const contentFields = {
  pageTitle: ["عنوان صفحه", 160],
  headline: ["تیتر اصلی", 240],
  offerText: ["متن پیشنهاد", 500],
  description: ["توضیحات", 4000],
  formTitle: ["عنوان فرم", 160],
  submitButtonText: ["متن دکمه ارسال", 80],
  successMessage: ["پیام موفقیت", 1000],
  endedMessage: ["پیام پایان کمپین", 1000],
} as const;
export const contentKeys = Object.keys(
  contentFields,
) as (keyof typeof contentFields)[];
const mediaId = z.union([z.literal("").transform(() => null), z.uuid()]);
const content = (key: keyof typeof contentFields) =>
  z
    .string()
    .trim()
    .max(contentFields[key][1])
    .transform((value) => value || null);
const campaignInput = z.object({
  internalName: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .trim()
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  desktopHeroMediaId: mediaId,
  mobileHeroMediaId: mediaId,
  pageTitle: content("pageTitle"),
  headline: content("headline"),
  offerText: content("offerText"),
  description: content("description"),
  formTitle: content("formTitle"),
  submitButtonText: content("submitButtonText"),
  successMessage: content("successMessage"),
  endedMessage: content("endedMessage"),
});

export function readCampaignForm(form: FormData) {
  const parsed = campaignInput.safeParse(
    Object.fromEntries(
      [...Object.keys(campaignInput.shape)].map((key) => [
        key,
        form.get(key) ?? "",
      ]),
    ),
  );
  if (!parsed.success) {
    const key = parsed.error.issues[0]?.path[0];
    if (key === "slug")
      throw new ValidationError(
        "اسلاگ را با حروف کوچک انگلیسی، عدد و خط تیره وارد کنید.",
      );
    throw new ValidationError(
      "نام کمپین و طول متن‌ها یا شناسه تصاویر را بررسی کنید.",
    );
  }
  function date(key: string) {
    const value = form.get(key);
    if (value === null || value === "") return null;
    const parsed =
      typeof value === "string" && value.length === 16
        ? tehranDate(value)
        : null;
    if (!parsed)
      throw new ValidationError(
        "تاریخ و ساعت را به‌درستی و به وقت تهران وارد کنید.",
      );
    return parsed;
  }
  const startsAt = date("startsAt");
  const endsAt = date("endsAt");
  if (startsAt && endsAt && startsAt >= endsAt)
    throw new ValidationError("زمان پایان باید بعد از زمان شروع باشد.");
  return { ...parsed.data, startsAt, endsAt };
}

export function validatePublication(
  input: ReturnType<typeof readCampaignForm>,
  now: Date,
  firstPublication: boolean,
) {
  if (!input.startsAt || !input.endsAt)
    throw new ValidationError("برای انتشار، زمان شروع و پایان را تعیین کنید.");
  if (firstPublication && input.endsAt <= now)
    throw new ValidationError(
      "کمپینی که زمان پایان آن گذشته است قابل انتشار نیست.",
    );
  if (!input.desktopHeroMediaId || !input.mobileHeroMediaId)
    throw new ValidationError("تصویر دسکتاپ و تصویر موبایل را انتخاب کنید.");
  const missing = contentKeys.filter((key) => !input[key]);
  if (missing.length)
    throw new ValidationError(
      `این فیلدها برای انتشار الزامی‌اند: ${missing.map((key) => contentFields[key][0]).join("، ")}`,
    );
}

export const publicationLabels = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشرشده",
  ARCHIVED: "آرشیوشده",
};
export const scheduleLabels = {
  upcoming: "شروع نشده",
  active: "فعال از نظر زمان‌بندی",
  ended: "پایان‌یافته",
};
export function getScheduleState(
  startsAt: Date | null,
  endsAt: Date | null,
  now: Date,
) {
  if (!startsAt || !endsAt) return null;
  if (now < startsAt) return "upcoming";
  return now < endsAt ? "active" : "ended";
}
