import { z } from "zod";

export const interactionTypes = [
  "PHONE",
  "SMS",
  "WHATSAPP",
  "IN_PERSON",
  "OTHER",
] as const;
export const typeLabels = {
  PHONE: "تماس تلفنی",
  SMS: "پیامک",
  WHATSAPP: "واتساپ",
  IN_PERSON: "مراجعه حضوری",
  OTHER: "سایر",
};
export const statusLabels = {
  ACTIVE: "فعال",
  SUSPENDED: "معلق",
  DISABLED: "غیرفعال",
};
export const userIdSchema = z.uuid();

export function tehranDate(value: string) {
  const iso = value.length === 10 ? `${value}T00:00` : value;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}:00+03:30`);
  if (!Number.isFinite(date.getTime())) return null;
  const local = new Date(date.getTime() + 210 * 60_000)
    .toISOString()
    .slice(0, 16);
  return local === iso ? date : null;
}

export const interactionInput = z.object({
  occurredAt: z.string().transform(tehranDate).pipe(z.date()),
  type: z.enum(interactionTypes),
  subject: z
    .string()
    .trim()
    .max(160)
    .transform((value) => value || null),
  description: z.string().trim().min(1).max(4000),
  followUpAt: z.union([
    z.literal("").transform(() => null),
    z.string().transform(tehranDate).pipe(z.date()),
  ]),
});

export function crmFilters(params: URLSearchParams) {
  const date = (key: string) => {
    const value = params.get(key) ?? "";
    return value.length === 10 && tehranDate(value) ? value : "";
  };
  return {
    q: (params.get("q") ?? "").trim().slice(0, 80),
    history: z.enum(["yes", "no", ""]).catch("").parse(params.get("history")),
    follow: z
      .enum(["due", "yes", "no", ""])
      .catch("")
      .parse(params.get("follow")),
    from: date("from"),
    to: date("to"),
  };
}

export function interactionRange(filters: ReturnType<typeof crmFilters>) {
  const start = tehranDate(filters.from);
  const end = tehranDate(filters.to);
  return {
    ...(start ? { gte: start } : {}),
    ...(end ? { lt: new Date(end.getTime() + 86_400_000) } : {}),
  };
}

export function tehranMinute(now: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Tehran",
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(now)
    .replace(" ", "T");
}
