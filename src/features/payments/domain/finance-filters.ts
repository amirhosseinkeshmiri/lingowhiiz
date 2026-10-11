import { z } from "zod";

const datePattern = /^\d{4}-\d{2}-\d{2}$/u;

function dateOnly(value: unknown) {
  if (typeof value !== "string" || !datePattern.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00+03:30`);
  return Number.isNaN(parsed.valueOf()) ? undefined : value;
}

function defaultRange(now = new Date()) {
  const iran = new Date(now.valueOf() + 3.5 * 60 * 60 * 1000);
  const to = iran.toISOString().slice(0, 10);
  iran.setUTCDate(iran.getUTCDate() - 29);
  return { from: iran.toISOString().slice(0, 10), to };
}

export const financeFilterSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  q: z.string().trim().max(120).catch(""),
  from: z.preprocess(dateOnly, z.string().optional()),
  to: z.preprocess(dateOnly, z.string().optional()),
  course: z.string().uuid().optional().catch(undefined),
  language: z.string().uuid().optional().catch(undefined),
  category: z.string().uuid().optional().catch(undefined),
  type: z.enum(["ALL", "CASH", "FREE"]).catch("ALL"),
});

export type FinanceFilters = z.infer<typeof financeFilterSchema> & {
  from: string;
  to: string;
};

export function parseFinanceFilters(
  raw: Record<string, string | string[] | undefined>,
  now = new Date(),
): FinanceFilters {
  const defaults = defaultRange(now);
  const parsed = financeFilterSchema.parse({
    page: raw.page,
    q: Array.isArray(raw.q) ? raw.q[0] : raw.q,
    from: Array.isArray(raw.from) ? raw.from[0] : raw.from,
    to: Array.isArray(raw.to) ? raw.to[0] : raw.to,
    course: Array.isArray(raw.course) ? raw.course[0] : raw.course,
    language: Array.isArray(raw.language) ? raw.language[0] : raw.language,
    category: Array.isArray(raw.category) ? raw.category[0] : raw.category,
    type: Array.isArray(raw.type) ? raw.type[0] : raw.type,
  });
  const from = parsed.from ?? defaults.from;
  const to = parsed.to ?? defaults.to;
  return from <= to ? { ...parsed, from, to } : { ...parsed, ...defaults };
}

export function financeDateBounds(
  filters: Pick<FinanceFilters, "from" | "to">,
) {
  const from = new Date(`${filters.from}T00:00:00+03:30`);
  const toExclusive = new Date(`${filters.to}T00:00:00+03:30`);
  toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
  return { from, toExclusive };
}

export function financeSearchParams(
  filters: FinanceFilters,
  includePage = true,
) {
  const params = new URLSearchParams({ from: filters.from, to: filters.to });
  if (includePage && filters.page > 1) params.set("page", String(filters.page));
  if (filters.q) params.set("q", filters.q);
  if (filters.course) params.set("course", filters.course);
  if (filters.language) params.set("language", filters.language);
  if (filters.category) params.set("category", filters.category);
  if (filters.type !== "ALL") params.set("type", filters.type);
  return params;
}
