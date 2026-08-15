import { z } from "zod";

import { normalizeIranianMobile } from "@/features/auth/domain/phone";

const noControlCharacters = (value: string) =>
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
const normalizedOptional = (maximum: number) =>
  z
    .string()
    .trim()
    .max(maximum)
    .refine(noControlCharacters, "مقدار شامل نویسه نامعتبر است.")
    .optional()
    .transform((value) => value || null);

export function normalizeFullName(value: string) {
  return value.trim().replace(/\s+/gu, " ");
}

export function normalizePlainText(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .trim()
    .replace(/[ \t]+\n/g, "\n");
}

export function normalizeSourcePage(value: string) {
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  try {
    const url = new URL(trimmed, "https://lingowhiiz.invalid");
    if (url.origin !== "https://lingowhiiz.invalid") return null;
    if (url.pathname.length > 300 || !noControlCharacters(url.pathname))
      return null;
    return url.pathname;
  } catch {
    return null;
  }
}

const phoneSchema = z.string().transform((value, context) => {
  const normalized = normalizeIranianMobile(value);
  if (!normalized) {
    context.addIssue({ code: "custom", message: "شماره موبایل معتبر نیست." });
    return z.NEVER;
  }
  return normalized;
});

const emailSchema = z
  .union([z.literal(""), z.string().trim().email("ایمیل معتبر نیست.").max(254)])
  .transform((value) => (value ? value.toLocaleLowerCase("en-US") : null));

export const publicContactInputSchema = z
  .strictObject({
    fullName: z
      .string()
      .transform(normalizeFullName)
      .pipe(
        z
          .string()
          .min(2, "نام و نام خانوادگی لازم است.")
          .max(160)
          .refine(noControlCharacters, "نام شامل نویسه نامعتبر است."),
      ),
    phoneNumber: phoneSchema,
    email: emailSchema,
    subject: z
      .string()
      .transform((value) => normalizeFullName(value))
      .pipe(
        z
          .string()
          .min(3, "موضوع باید حداقل ۳ نویسه باشد.")
          .max(160)
          .refine(noControlCharacters, "موضوع شامل نویسه نامعتبر است."),
      ),
    message: z
      .string()
      .transform(normalizePlainText)
      .pipe(
        z
          .string()
          .min(10, "پیام باید حداقل ۱۰ نویسه باشد.")
          .max(5_000)
          .refine(noControlCharacters, "پیام شامل نویسه نامعتبر است."),
      ),
    preferredContactMethod: z.enum(["PHONE", "SMS", "EMAIL", "NO_PREFERENCE"]),
    courseId: z
      .union([z.literal(""), z.string().uuid()])
      .transform((value) => value || null),
    sourcePage: z.string().transform((value, context) => {
      const path = normalizeSourcePage(value);
      if (!path) {
        context.addIssue({ code: "custom", message: "مسیر مبدأ معتبر نیست." });
        return z.NEVER;
      }
      return path;
    }),
    utmSource: normalizedOptional(160),
    utmMedium: normalizedOptional(160),
    utmCampaign: normalizedOptional(160),
    utmTerm: normalizedOptional(160),
    utmContent: normalizedOptional(160),
    website: z.string().max(200),
  })
  .superRefine((value, context) => {
    if (value.preferredContactMethod === "EMAIL" && !value.email)
      context.addIssue({
        code: "custom",
        path: ["email"],
        message: "برای تماس ایمیلی، نشانی ایمیل را وارد کنید.",
      });
  });

export const honeypotProbeSchema = z.object({
  website: z.string().max(200).catch(""),
});

export const contactIdSchema = z.string().uuid();

export const contactStatusInputSchema = z.strictObject({
  contactId: contactIdSchema,
  status: z.enum([
    "NEW",
    "OPEN",
    "IN_PROGRESS",
    "WAITING_FOR_USER",
    "RESOLVED",
    "SPAM",
    "ARCHIVED",
  ]),
});

export const contactPriorityInputSchema = z.strictObject({
  contactId: contactIdSchema,
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]),
});

export const contactAssignmentInputSchema = z.strictObject({
  contactId: contactIdSchema,
  assignedToUserId: z
    .union([z.literal(""), z.string().uuid()])
    .transform((value) => value || null),
});

export const contactNoteInputSchema = z.strictObject({
  contactId: contactIdSchema,
  content: z
    .string()
    .transform(normalizePlainText)
    .pipe(z.string().min(2, "یادداشت خیلی کوتاه است.").max(4_000)),
});

export type PublicContactInput = z.infer<typeof publicContactInputSchema>;
