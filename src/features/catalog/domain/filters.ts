import { z } from "zod";

const page = z.coerce.number().int().min(1).max(10_000).catch(1);
const search = z.string().trim().max(100).catch("");

export const courseFilterSchema = z.object({
  page,
  q: search,
  status: z.enum(["ALL", "DRAFT", "PUBLISHED", "ARCHIVED"]).catch("ALL"),
  category: z.string().trim().max(140).catch(""),
  mode: z.enum(["", "ONLINE", "IN_PERSON", "PRIVATE", "HYBRID"]).catch(""),
  sort: z.enum(["newest", "oldest", "title"]).catch("newest"),
});

export const publicCourseFilterSchema = z.object({
  page,
  q: search,
  category: z.string().trim().max(140).catch(""),
  mode: z.enum(["", "ONLINE", "IN_PERSON", "PRIVATE", "HYBRID"]).catch(""),
  level: z.string().trim().max(120).catch(""),
  sort: z.enum(["newest", "title"]).catch("newest"),
});

export const instructorFilterSchema = z.object({
  page,
  q: search,
  status: z.enum(["ALL", "DRAFT", "PUBLISHED", "ARCHIVED"]).catch("ALL"),
});

export function parseSearchParams(
  params: Record<string, string | string[] | undefined>,
) {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
}
