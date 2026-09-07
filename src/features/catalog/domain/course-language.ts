import { z } from "zod";

import { normalizeLocalizedDigits, slugSchema } from "./validation";

export const courseLanguageImagePaths = [
  "/images/langs/english.svg.webp",
  "/images/langs/deutch.svg.webp",
  "/images/langs/chinese.svg.webp",
  "/images/langs/italy.svg.webp",
  "/images/langs/spanish.svg.webp",
  "/images/langs/japanese.svg.webp",
  "/images/langs/russian.svg.webp",
  "/images/langs/french.svg.webp",
] as const;

export const courseLanguageImages = [
  { label: "پرچم انگلیس", path: "/images/langs/english.svg.webp" },
  { label: "پرچم آلمان", path: "/images/langs/deutch.svg.webp" },
  { label: "پرچم چین", path: "/images/langs/chinese.svg.webp" },
  { label: "پرچم ایتالیا", path: "/images/langs/italy.svg.webp" },
  { label: "پرچم اسپانیا", path: "/images/langs/spanish.svg.webp" },
  { label: "پرچم ژاپن", path: "/images/langs/japanese.svg.webp" },
  { label: "پرچم روسیه", path: "/images/langs/russian.svg.webp" },
  { label: "پرچم فرانسه", path: "/images/langs/french.svg.webp" },
] as const;

export const courseLanguageInputSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]),
  title: z.string().trim().min(2, "نام زبان لازم است.").max(160),
  slug: slugSchema.max(120, "اسلاگ زبان حداکثر ۱۲۰ نویسه است."),
  imagePath: z.enum(courseLanguageImagePaths, {
    error: "تصویر زبان باید یکی از تصاویر امن موجود باشد.",
  }),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  sortOrder: z.preprocess(
    (value) => normalizeLocalizedDigits(String(value ?? "")),
    z.coerce.number().int().min(0).max(10_000),
  ),
});

export type CourseLanguageInput = z.infer<typeof courseLanguageInputSchema>;
