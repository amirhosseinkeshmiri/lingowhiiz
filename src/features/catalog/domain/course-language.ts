import { z } from "zod";

import { normalizeLocalizedDigits, slugSchema } from "./validation";

type SystemFlag = {
  id: string;
  label: string;
  path: string;
  aliases: readonly string[];
};

const legacyFlags: SystemFlag[] = [
  ["gb", "بریتانیا", "english.svg.webp", ["english", "england", "uk"]],
  ["de", "آلمان", "deutch.svg.webp", ["germany", "german", "deutsch"]],
  ["cn", "چین", "chinese.svg.webp", ["china", "chinese"]],
  ["it", "ایتالیا", "italy.svg.webp", ["italy", "italian"]],
  ["es", "اسپانیا", "spanish.svg.webp", ["spain", "spanish"]],
  ["jp", "ژاپن", "japanese.svg.webp", ["japan", "japanese"]],
  ["ru", "روسیه", "russian.svg.webp", ["russia", "russian"]],
  ["fr", "فرانسه", "french.svg.webp", ["france", "french"]],
].map(([id, label, file, aliases]) => ({
  id: String(id),
  label: String(label),
  path: `/images/langs/${file}`,
  aliases: aliases as string[],
}));

const addedFlags = [
  ["us", "آمریکا", ["usa", "english"]],
  ["mx", "مکزیک", ["mexico", "spanish"]],
  ["pt", "پرتغال", ["portugal", "portuguese"]],
  ["br", "برزیل", ["brazil", "portuguese"]],
  ["tr", "ترکیه", ["turkey", "turkish"]],
  ["sa", "عربستان سعودی", ["saudi arabia", "arabic"]],
  ["ae", "امارات", ["uae", "arabic"]],
  ["ir", "ایران", ["iran", "persian", "farsi"]],
  ["ua", "اوکراین", ["ukraine", "ukrainian"]],
  ["pl", "لهستان", ["poland", "polish"]],
  ["nl", "هلند", ["netherlands", "dutch"]],
  ["se", "سوئد", ["sweden", "swedish"]],
  ["no", "نروژ", ["norway", "norwegian"]],
  ["dk", "دانمارک", ["denmark", "danish"]],
  ["fi", "فنلاند", ["finland", "finnish"]],
  ["gr", "یونان", ["greece", "greek"]],
  ["cz", "جمهوری چک", ["czechia", "czech"]],
  ["sk", "اسلواکی", ["slovakia", "slovak"]],
  ["hu", "مجارستان", ["hungary", "hungarian"]],
  ["ro", "رومانی", ["romania", "romanian"]],
  ["bg", "بلغارستان", ["bulgaria", "bulgarian"]],
  ["hr", "کرواسی", ["croatia", "croatian"]],
  ["rs", "صربستان", ["serbia", "serbian"]],
  ["si", "اسلوونی", ["slovenia", "slovenian"]],
  ["al", "آلبانی", ["albania", "albanian"]],
  ["ba", "بوسنی", ["bosnia", "bosnian"]],
  ["ge", "گرجستان", ["georgia", "georgian"]],
  ["am", "ارمنستان", ["armenia", "armenian"]],
  ["az", "آذربایجان", ["azerbaijan", "azerbaijani"]],
  ["il", "اسرائیل", ["israel", "hebrew"]],
  ["in", "هند", ["india", "hindi"]],
  ["pk", "پاکستان", ["pakistan", "urdu"]],
  ["bd", "بنگلادش", ["bangladesh", "bengali"]],
  ["tw", "تایوان", ["taiwan", "chinese"]],
  ["kr", "کره جنوبی", ["south korea", "korean"]],
  ["th", "تایلند", ["thailand", "thai"]],
  ["vn", "ویتنام", ["vietnam", "vietnamese"]],
  ["id", "اندونزی", ["indonesia", "indonesian"]],
  ["my", "مالزی", ["malaysia", "malay"]],
  ["ph", "فیلیپین", ["philippines", "filipino"]],
  ["ke", "کنیا", ["kenya", "swahili"]],
  ["tz", "تانزانیا", ["tanzania", "swahili"]],
  ["za", "آفریقای جنوبی", ["south africa", "afrikaans"]],
  ["af", "افغانستان", ["afghanistan", "dari", "pashto"]],
  ["kz", "قزاقستان", ["kazakhstan", "kazakh"]],
  ["uz", "ازبکستان", ["uzbekistan", "uzbek"]],
  ["tm", "ترکمنستان", ["turkmenistan", "turkmen"]],
  ["tj", "تاجیکستان", ["tajikistan", "tajik"]],
  ["mn", "مغولستان", ["mongolia", "mongolian"]],
  ["np", "نپال", ["nepal", "nepali"]],
  ["lk", "سری‌لانکا", ["sri lanka", "sinhala", "tamil"]],
  ["ie", "ایرلند", ["ireland", "irish"]],
  ["ca", "کانادا", ["canada", "english", "french"]],
] as const;

export const courseLanguageImages: readonly SystemFlag[] = [
  ...legacyFlags,
  ...addedFlags.map(([id, label, aliases]) => ({
    id,
    label,
    path: `/images/langs/flag-${id}.svg.webp`,
    aliases,
  })),
].sort((a, b) => a.label.localeCompare(b.label, "fa"));

export const courseLanguageImagePaths = courseLanguageImages.map(
  ({ path }) => path,
);

export function getSystemFlagById(id: string) {
  return courseLanguageImages.find((flag) => flag.id === id) ?? null;
}
const systemPaths = new Set(courseLanguageImagePaths);

export function isCourseLanguageSystemImage(path: string) {
  return systemPaths.has(path);
}

export function getCourseLanguageImageUrl(language: {
  imagePath?: string | null;
  imageMediaAsset?: { publicUrl: string; status: string } | null;
}) {
  if (language.imageMediaAsset?.status === "READY")
    return language.imageMediaAsset.publicUrl;
  return language.imagePath && isCourseLanguageSystemImage(language.imagePath)
    ? language.imagePath
    : null;
}

export const courseLanguageInputSchema = z
  .object({
    id: z.union([z.literal(""), z.string().uuid()]),
    title: z.string().trim().min(2, "نام زبان لازم است.").max(160),
    slug: slugSchema.max(120, "اسلاگ زبان حداکثر ۱۲۰ نویسه است."),
    imageSource: z.enum(["SYSTEM", "MEDIA"]),
    imagePath: z.string().trim().max(240),
    imageMediaAssetId: z.union([z.literal(""), z.string().uuid()]),
    status: z.enum(["ACTIVE", "INACTIVE"]),
    sortOrder: z.preprocess(
      (value) => normalizeLocalizedDigits(String(value ?? "")),
      z.coerce.number().int().min(0).max(10_000),
    ),
  })
  .superRefine((input, context) => {
    const validSystem =
      input.imageSource === "SYSTEM" &&
      isCourseLanguageSystemImage(input.imagePath) &&
      !input.imageMediaAssetId;
    const validMedia =
      input.imageSource === "MEDIA" &&
      Boolean(input.imageMediaAssetId) &&
      !input.imagePath;
    if (!validSystem && !validMedia)
      context.addIssue({
        code: "custom",
        path: ["imagePath"],
        message: "یک تصویر امن از پرچم‌های آماده یا رسانه‌ها انتخاب کنید.",
      });
  });

export type CourseLanguageInput = z.infer<typeof courseLanguageInputSchema>;
