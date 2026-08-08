import { z } from "zod";

const boundedDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .or(z.literal(""))
  .catch("");

export const contactFilterSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  q: z.string().trim().max(100).catch(""),
  status: z
    .enum([
      "ALL",
      "NEW",
      "OPEN",
      "IN_PROGRESS",
      "WAITING_FOR_USER",
      "RESOLVED",
      "SPAM",
      "ARCHIVED",
    ])
    .catch("ALL"),
  priority: z.enum(["ALL", "LOW", "NORMAL", "HIGH", "URGENT"]).catch("ALL"),
  assignedTo: z
    .union([z.literal(""), z.literal("UNASSIGNED"), z.string().uuid()])
    .catch(""),
  courseId: z.union([z.literal(""), z.string().uuid()]).catch(""),
  method: z.enum(["", "PHONE", "SMS", "EMAIL", "NO_PREFERENCE"]).catch(""),
  identity: z.enum(["ALL", "AUTHENTICATED", "GUEST"]).catch("ALL"),
  from: boundedDate,
  to: boundedDate,
  sort: z.enum(["newest", "oldest", "priority"]).catch("newest"),
});

export function parseContactSearchParams(
  params: Record<string, string | string[] | undefined>,
) {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
}

export type ContactFilters = z.infer<typeof contactFilterSchema>;
