import { z } from "zod";

import { courseDescriptionDocumentSchema } from "./course-rich-text";

export const slugSchema = z
  .string()
  .trim()
  .min(2, "نامک لازم است.")
  .max(140)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "نامک باید انگلیسی و خط‌تیره‌دار باشد.");

export const categorySlugSchema = slugSchema.max(
  120,
  "نامک دسته‌بندی حداکثر ۱۲۰ نویسه است.",
);

const MAX_POSTGRES_INTEGER = 2_147_483_647;
const MAX_POSTGRES_BIGINT = 9_223_372_036_854_775_807n;

export function normalizeLocalizedDigits(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function normalizeNumericText(value: unknown) {
  return normalizeLocalizedDigits(String(value ?? ""))
    .trim()
    .replace(/[\s,٬]/g, "");
}

export function normalizeCourseSlug(value: string) {
  return normalizeLocalizedDigits(value)
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);
const optionalPositiveInteger = z.preprocess((value) => {
  const normalized = normalizeNumericText(value);
  if (!normalized) return null;
  return /^\d+$/.test(normalized) ? Number(normalized) : Number.NaN;
}, z.number().int().positive().max(MAX_POSTGRES_INTEGER).nullable());
const moneyText = z.preprocess(
  normalizeNumericText,
  z
    .string()
    .regex(/^\d*$/)
    .refine((value) => {
      return (
        !value || !/^\d+$/.test(value) || BigInt(value) <= MAX_POSTGRES_BIGINT
      );
    }),
);

const requiredMoneyText = z.preprocess(
  normalizeNumericText,
  z
    .string()
    .regex(/^\d+$/, "قیمت باید عدد صحیح و بدون علامت باشد.")
    .refine(
      (value) => !/^\d+$/.test(value) || BigInt(value) <= MAX_POSTGRES_BIGINT,
      "قیمت از محدوده مجاز بیشتر است.",
    ),
);

const localizedNonNegativeInteger = z.preprocess(
  (value) => normalizeNumericText(value),
  z.coerce.number().int().nonnegative().max(MAX_POSTGRES_INTEGER),
);

export const simplifiedCourseInputSchema = z
  .object({
    title: z.string().trim().min(2).max(180),
    coverMediaId: z.string().uuid(),
    descriptionDocument: z.preprocess((value) => {
      if (typeof value !== "string") return value;
      try {
        return JSON.parse(value) as unknown;
      } catch {
        return null;
      }
    }, courseDescriptionDocumentSchema),
    placementScoreMin: localizedNonNegativeInteger,
    placementScoreMax: localizedNonNegativeInteger,
    priceRial: requiredMoneyText,
  })
  .superRefine((value, context) => {
    if (value.placementScoreMax < value.placementScoreMin)
      context.addIssue({
        code: "custom",
        path: ["placementScoreMax"],
        message: "حداکثر امتیاز باید مساوی یا بیشتر از حداقل امتیاز باشد.",
      });
  });

export type SimplifiedCourseInput = z.infer<typeof simplifiedCourseInputSchema>;

export type PlacementRange = {
  id?: string;
  title: string;
  minimum: number;
  maximum: number;
};

export function findOverlappingPlacementRange(
  candidate: PlacementRange,
  existing: readonly PlacementRange[],
) {
  return existing.find(
    (range) =>
      range.id !== candidate.id &&
      candidate.minimum <= range.maximum &&
      candidate.maximum >= range.minimum,
  );
}
const optionalCoordinate = (minimum: number, maximum: number) =>
  z.preprocess(
    (value) => value ?? "",
    z
      .union([z.literal(""), z.coerce.number().min(minimum).max(maximum)])
      .transform((value) => (value === "" ? null : String(value))),
  );

export const courseInputSchema = z
  .object({
    title: z.string().trim().min(2).max(180),
    slug: z.preprocess(
      (value) => normalizeCourseSlug(String(value ?? "")),
      slugSchema,
    ),
    categoryId: z.string().uuid(),
    shortDescription: optionalText(420),
    fullDescription: optionalText(10_000),
    goal: optionalText(4_000),
    audience: optionalText(320),
    suitableAgeText: optionalText(160),
    language: optionalText(80),
    level: optionalText(120),
    durationText: optionalText(160),
    sessionCount: optionalPositiveInteger,
    capacity: optionalPositiveInteger,
    pricingType: z.enum(["UNSET", "FIXED", "CONTACT"]),
    priceMinor: moneyText,
    discountPriceMinor: moneyText,
    currency: z.preprocess(
      (value) =>
        String(value ?? "")
          .trim()
          .toUpperCase(),
      z.union([z.literal(""), z.string().regex(/^[A-Z]{3}$/)]),
    ),
    registrationStatus: z.enum(["CLOSED", "CONTACT", "OPEN"]),
    registrationInstructions: optionalText(4_000),
    seoTitle: optionalText(180),
    seoDescription: optionalText(320),
    featured: z.boolean(),
    modes: z.array(z.enum(["ONLINE", "IN_PERSON", "PRIVATE", "HYBRID"])).min(1),
    books: z.array(z.string().trim().min(1).max(200)).max(50),
    prerequisites: z.array(z.string().trim().min(1).max(500)).max(50),
    outcomes: z.array(z.string().trim().min(1).max(500)).max(50),
    syllabus: z.array(z.string().trim().min(1).max(200)).max(100),
    instructorIds: z.array(z.string().uuid()).max(20),
    coverMediaId: z.union([z.literal(""), z.string().uuid()]),
    galleryMediaIds: z.array(z.string().uuid()).max(30),
    schedules: z
      .array(
        z.object({
          startDate: z.date(),
          endDate: z.date().nullable(),
          dayOfWeek: z.number().int().min(0).max(6),
          startMinutes: z.number().int().min(0).max(1439),
          endMinutes: z.number().int().min(1).max(1440),
          branchId: z.string().uuid().nullable(),
        }),
      )
      .max(30),
  })
  .superRefine((value, context) => {
    const uniqueFields = [
      ["instructorIds", value.instructorIds],
      ["galleryMediaIds", value.galleryMediaIds],
    ] as const;
    for (const [field, values] of uniqueFields) {
      if (new Set(values).size !== values.length)
        context.addIssue({
          code: "custom",
          path: [field],
          message: "انتخاب تکراری مجاز نیست.",
        });
    }
    if (value.pricingType === "FIXED") {
      if (!value.priceMinor || BigInt(value.priceMinor) <= 0n)
        context.addIssue({
          code: "custom",
          path: ["priceMinor"],
          message: "شهریه ثابت باید مثبت باشد.",
        });
      if (!value.currency)
        context.addIssue({
          code: "custom",
          path: ["currency"],
          message: "واحد پول لازم است.",
        });
    }
    if (value.discountPriceMinor) {
      if (
        !value.priceMinor ||
        BigInt(value.discountPriceMinor) >= BigInt(value.priceMinor)
      )
        context.addIssue({
          code: "custom",
          path: ["discountPriceMinor"],
          message: "قیمت تخفیف باید کمتر از شهریه باشد.",
        });
    }
    value.schedules.forEach((schedule, index) => {
      if (schedule.endMinutes <= schedule.startMinutes)
        context.addIssue({
          code: "custom",
          path: ["schedules", index],
          message: "زمان پایان باید پس از شروع باشد.",
        });
      if (schedule.endDate && schedule.endDate < schedule.startDate)
        context.addIssue({
          code: "custom",
          path: ["schedules", index],
          message: "تاریخ پایان باید پس از شروع باشد.",
        });
    });
  });

export type CourseInput = z.infer<typeof courseInputSchema>;

export const instructorInputSchema = z.object({
  firstName: optionalText(100),
  lastName: optionalText(120),
  displayName: z.string().trim().min(2).max(180),
  slug: slugSchema,
  shortBio: optionalText(420),
  biography: optionalText(10_000),
  experienceSummary: optionalText(4_000),
  yearsOfExperience: optionalPositiveInteger,
  seoTitle: optionalText(180),
  seoDescription: optionalText(320),
  expertise: z.array(z.string().trim().min(1).max(180)).max(50),
  certificates: z.array(z.string().trim().min(1).max(200)).max(50),
  profileMediaId: z.union([z.literal(""), z.string().uuid()]),
});

export type InstructorInput = z.infer<typeof instructorInputSchema>;

export const branchInputSchema = z.object({
  title: z.string().trim().min(2).max(180),
  slug: slugSchema,
  shortDescription: optionalText(420),
  fullDescription: optionalText(10_000),
  address: optionalText(500),
  phone: optionalText(32),
  email: z
    .union([z.literal(""), z.string().trim().email()])
    .transform((v) => v || null),
  latitude: optionalCoordinate(-90, 90),
  longitude: optionalCoordinate(-180, 180),
  mapUrl: z
    .union([z.literal(""), z.string().trim().url().max(500)])
    .transform((v) => v || null),
  businessHours: optionalText(2_000),
  seoTitle: optionalText(180),
  seoDescription: optionalText(320),
  coverMediaId: z.union([z.literal(""), z.string().uuid()]),
});

export type BranchInput = z.infer<typeof branchInputSchema>;

export function validateCoursePublication(input: CourseInput) {
  const missing: string[] = [];
  if (!input.shortDescription) missing.push("توضیح کوتاه");
  if (!input.fullDescription) missing.push("توضیح کامل");
  if (!input.goal) missing.push("هدف دوره");
  if (!input.audience) missing.push("مخاطب دوره");
  if (input.outcomes.length === 0) missing.push("حداقل یک دستاورد");
  if (input.pricingType === "UNSET") missing.push("وضعیت شهریه");
  return missing;
}

export function coursePublicationFieldErrors(input: CourseInput) {
  const errors: Record<string, string> = {};
  if (!input.shortDescription)
    errors.shortDescription = "برای انتشار، توضیح کوتاه دوره را وارد کنید.";
  if (!input.fullDescription)
    errors.fullDescription = "برای انتشار، توضیح کامل دوره را وارد کنید.";
  if (!input.goal) errors.goal = "برای انتشار، هدف دوره را وارد کنید.";
  if (!input.audience)
    errors.audience = "برای انتشار، مخاطبان دوره را مشخص کنید.";
  if (input.outcomes.length === 0)
    errors.outcomes = "برای انتشار، حداقل یک دستاورد یادگیری وارد کنید.";
  if (input.pricingType === "UNSET")
    errors.pricingType = "برای انتشار، وضعیت شهریه را مشخص کنید.";
  return errors;
}

export function validateInstructorPublication(input: InstructorInput) {
  const missing: string[] = [];
  if (!input.shortBio) missing.push("معرفی کوتاه");
  if (!input.biography) missing.push("زندگی‌نامه");
  if (input.expertise.length === 0) missing.push("حداقل یک تخصص");
  return missing;
}

export function validateBranchPublication(input: BranchInput) {
  const missing: string[] = [];
  if (!input.shortDescription) missing.push("توضیح کوتاه");
  if (!input.address) missing.push("نشانی");
  if (!input.phone && !input.email) missing.push("حداقل یک راه ارتباطی");
  return missing;
}

export function lines(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export class CourseScheduleParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CourseScheduleParseError";
  }
}

function parseDateOnly(value: string, lineNumber: number, label: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match)
    throw new CourseScheduleParseError(
      `${label} در برنامهٔ خط ${lineNumber} باید به شکل YYYY-MM-DD باشد.`,
    );
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    throw new CourseScheduleParseError(
      `${label} در برنامهٔ خط ${lineNumber} یک تاریخ تقویمی معتبر نیست.`,
    );
  return date;
}

function parseTime(value: string, lineNumber: number, label: string) {
  if (value === "24:00" && label === "زمان پایان") return 1440;
  const match = /^(?:([01]\d|2[0-3])):([0-5]\d)$/.exec(value);
  if (!match)
    throw new CourseScheduleParseError(
      `${label} در برنامهٔ خط ${lineNumber} باید به شکل HH:MM معتبر باشد.`,
    );
  return Number(match[1]) * 60 + Number(match[2]);
}

export function parseScheduleLines(value: FormDataEntryValue | null) {
  return lines(value).map((line, index) => {
    const parts = normalizeLocalizedDigits(line)
      .split("|")
      .map((part) => part.trim());
    const [startDate, endDate, day, startTime, endTime, branch = ""] =
      parts.length === 5
        ? [parts[0], "", parts[1], parts[2], parts[3], parts[4]]
        : parts;
    const lineNumber = index + 1;
    if (
      parts.length < 5 ||
      parts.length > 6 ||
      !startDate ||
      !day ||
      !startTime ||
      !endTime
    )
      throw new CourseScheduleParseError(
        `ساختار برنامه در خط ${lineNumber} کامل نیست.`,
      );
    if (!/^[0-6]$/.test(day))
      throw new CourseScheduleParseError(
        `روز هفته در برنامهٔ خط ${lineNumber} باید عددی بین ۰ تا ۶ باشد.`,
      );
    return {
      startDate: parseDateOnly(startDate, lineNumber, "تاریخ شروع"),
      endDate: endDate
        ? parseDateOnly(endDate, lineNumber, "تاریخ پایان")
        : null,
      dayOfWeek: Number(day),
      startMinutes: parseTime(startTime, lineNumber, "زمان شروع"),
      endMinutes: parseTime(endTime, lineNumber, "زمان پایان"),
      branchId: branch || null,
    };
  });
}

export function formatDateOnly(value: Date) {
  return value.toISOString().slice(0, 10);
}
