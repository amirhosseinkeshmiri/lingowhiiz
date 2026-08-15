import { z } from "zod";

import { blogCategorySchema, publicationStatusSchema } from "./validation";

const pageSchema = z.coerce.number().int().min(1).max(1_000).catch(1);

export const adminContentFilterSchema = z.object({
  q: z.string().trim().max(120).catch(""),
  status: z.union([z.literal("ALL"), publicationStatusSchema]).catch("ALL"),
  page: pageSchema,
});

export const publicBlogFilterSchema = z.object({
  category: z.union([z.literal(""), blogCategorySchema]).catch(""),
  page: pageSchema,
});

export function parseContentSearchParams(
  raw: Record<string, string | string[] | undefined>,
) {
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
}
