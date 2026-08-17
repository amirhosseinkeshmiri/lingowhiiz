import { z } from "zod";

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

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);
const optionalPositiveInteger = z
  .union([z.literal(""), z.coerce.number().int().positive()])
  .transform((value) => (value === "" ? null : value));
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
    slug: slugSchema,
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
    priceMinor: z.string().trim().regex(/^\d*$/),
    discountPriceMinor: z.string().trim().regex(/^\d*$/),
    currency: z.union([
      z.literal(""),
      z
        .string()
        .trim()
        .regex(/^[A-Z]{3}$/),
    ]),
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
          startDate: z.coerce.date(),
          endDate: z.coerce.date().nullable(),
          dayOfWeek: z.number().int().min(0).max(6),
          startMinutes: z.number().int().min(0).max(1439),
          endMinutes: z.number().int().min(1).max(1440),
          branchId: z.string().uuid().nullable(),
        }),
      )
      .max(30),
  })
  .superRefine((value, context) => {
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

export function parseScheduleLines(value: FormDataEntryValue | null) {
  return lines(value).map((line, index) => {
    const [startDate, day, startTime, endTime, branch = ""] = line
      .split("|")
      .map((part) => part.trim());
    const toMinutes = (time = "") => {
      const [hour, minute] = time.split(":").map(Number);
      return (hour ?? Number.NaN) * 60 + (minute ?? Number.NaN);
    };
    if (
      !startDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
      !day ||
      !startTime ||
      !endTime
    )
      throw new Error(`ساختار برنامه در خط ${index + 1} معتبر نیست.`);
    return {
      startDate,
      endDate: null,
      dayOfWeek: Number(day),
      startMinutes: toMinutes(startTime),
      endMinutes: toMinutes(endTime),
      branchId: branch || null,
    };
  });
}
