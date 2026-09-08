import { z } from "zod";

export const mediaLibraryFilterSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  q: z.string().trim().max(120).catch(""),
  status: z.enum(["ALL", "DRAFT", "READY", "ARCHIVED"]).catch("ALL"),
  type: z.enum(["ALL", "JPEG", "PNG", "WEBP"]).catch("ALL"),
  usage: z.enum(["ALL", "USED", "UNUSED"]).catch("ALL"),
  sort: z.enum(["newest", "oldest", "name", "size"]).catch("newest"),
  view: z.enum(["grid", "list"]).catch("grid"),
  asset: z.string().uuid().optional().catch(undefined),
  integrity: z.literal("scan").optional().catch(undefined),
});

export type MediaLibraryFilters = z.infer<typeof mediaLibraryFilterSchema>;

export type MediaReferenceCounts = {
  courseCovers: number;
  instructorProfiles: number;
  branchCovers: number;
  galleryItems: number;
  placementQuestions: number;
  placementVersionQuestions: number;
  courseLanguageImages: number;
};

export type MediaUsageItem = {
  key: string;
  type: string;
  title: string;
  href: string;
};

export function totalMediaReferences(counts: MediaReferenceCounts) {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

export function formatMediaFileSize(bytes: number) {
  if (bytes < 1_000)
    return `${new Intl.NumberFormat("fa-IR").format(bytes)} بایت`;
  const units = ["کیلوبایت", "مگابایت", "گیگابایت"];
  let value = bytes / 1_000;
  let unit = 0;
  while (value >= 1_000 && unit < units.length - 1) {
    value /= 1_000;
    unit += 1;
  }
  return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(value)} ${units[unit]}`;
}

export function formatMediaDate(value: Date) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(value);
}

export const mediaStatusLabels = {
  DRAFT: "پیش‌نویس",
  READY: "آماده",
  ARCHIVED: "آرشیو",
} as const;
