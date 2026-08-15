import { z } from "zod";

export const publicationStatuses = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const publicationStatusSchema = z.enum(publicationStatuses);

export const blogCategories = {
  grammar: "دستور زبان",
  vocabulary: "واژگان",
  speaking: "مکالمه",
  ielts: "آیلتس",
  kids: "کودکان",
  "business-english": "انگلیسی تجاری",
  "learning-tips": "نکته‌های یادگیری",
} as const;

export type BlogCategory = keyof typeof blogCategories;
export const blogCategorySchema = z.enum(
  Object.keys(blogCategories) as [BlogCategory, ...BlogCategory[]],
);

export const contentSlugSchema = z
  .string()
  .trim()
  .min(2, "نامک باید دست‌کم ۲ نویسه باشد.")
  .max(120, "نامک نباید بیشتر از ۱۲۰ نویسه باشد.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "نامک فقط می‌تواند شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.",
  );

const optionalTrimmed = (maximum: number) =>
  z
    .string()
    .trim()
    .max(maximum)
    .transform((value) => value || null);

export const blogPostInputSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]),
  title: z.string().trim().min(3).max(180),
  slug: contentSlugSchema,
  excerpt: z.string().trim().min(20).max(420),
  body: z.string().trim().min(40).max(50_000),
  category: z.union([z.literal(""), blogCategorySchema]),
  status: publicationStatusSchema,
  seoTitle: optionalTrimmed(70),
  seoDescription: optionalTrimmed(170),
});

export const faqInputSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]),
  question: z.string().trim().min(5).max(240),
  answer: z.string().trim().min(10).max(4_000),
  status: publicationStatusSchema,
  sortOrder: z.coerce.number().int().min(0).max(10_000),
});

export const testimonialInputSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]),
  quote: z.string().trim().min(10).max(1_200),
  displayName: optionalTrimmed(120),
  context: optionalTrimmed(180),
  status: publicationStatusSchema,
  sortOrder: z.coerce.number().int().min(0).max(10_000),
  occurredAt: z
    .union([z.literal(""), z.iso.date()])
    .transform((value) => (value ? new Date(`${value}T00:00:00.000Z`) : null)),
});

export function normalizeSlug(value: string) {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

export function nextPublishedAt(
  status: (typeof publicationStatuses)[number],
  current: Date | null | undefined,
  now = new Date(),
) {
  return status === "PUBLISHED" ? (current ?? now) : null;
}

export function deriveBlogMetadata(input: {
  title: string;
  excerpt: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
}) {
  return {
    title: input.seoTitle?.trim() || input.title.trim(),
    description: input.seoDescription?.trim() || input.excerpt.trim(),
  };
}
