import { describe, expect, it } from "vitest";
import { instructorValidationFailure } from "./instructor-errors";
import {
  branchInputSchema,
  categorySlugSchema,
  coursePublicationFieldErrors,
  CourseScheduleParseError,
  courseInputSchema,
  formatDateOnly,
  instructorInputSchema,
  normalizeCourseSlug,
  normalizeLocalizedDigits,
  parseScheduleLines,
  simplifiedCourseInputSchema,
  slugSchema,
  validateBranchPublication,
  validateCoursePublication,
  validateInstructorPublication,
} from "./validation";
import { courseValidationFailure } from "./course-errors";
import { nextCourseStatus } from "../application/course-service";

const course = {
  title: "دوره واقعی",
  slug: "real-course",
  categoryId: "11111111-1111-4111-8111-111111111111",
  shortDescription: "معرفی",
  fullDescription: "توضیح",
  goal: "هدف",
  audience: "مخاطب",
  suitableAgeText: "",
  language: "",
  level: "",
  durationText: "",
  sessionCount: "",
  capacity: "",
  pricingType: "FIXED",
  priceMinor: "1000",
  discountPriceMinor: "900",
  currency: "IRR",
  registrationStatus: "CONTACT",
  registrationInstructions: "",
  seoTitle: "",
  seoDescription: "",
  featured: false,
  modes: ["ONLINE"],
  books: [],
  prerequisites: [],
  outcomes: ["دستاورد"],
  syllabus: [],
  instructorIds: [],
  coverMediaId: "",
  galleryMediaIds: [],
  schedules: [],
};

describe("catalog validation", () => {
  it("validates the simplified category and Rial price", () => {
    const base = {
      title: "دوره ساده",
      languageId: "33333333-3333-4333-8333-333333333333",
      categoryId: "22222222-2222-4222-8222-222222222222",
      coverMediaId: "11111111-1111-4111-8111-111111111111",
      descriptionDocument: JSON.stringify({
        version: 1,
        blocks: [
          {
            id: "description",
            type: "paragraph",
            text: "توضیحات",
            bold: false,
            size: "normal",
          },
        ],
      }),
      priceRial: "۱۲٬۰۰۰٬۰۰۰",
    };
    expect(simplifiedCourseInputSchema.parse(base)).toMatchObject({
      languageId: "33333333-3333-4333-8333-333333333333",
      categoryId: "22222222-2222-4222-8222-222222222222",
      priceRial: "12000000",
    });
    const missingCategory = simplifiedCourseInputSchema.safeParse({
      ...base,
      categoryId: "",
    });
    expect(missingCategory.success).toBe(false);
    if (!missingCategory.success)
      expect(
        courseValidationFailure(missingCategory.error).fieldErrors.categoryId,
      ).toBe("یک دسته‌بندی معتبر برای دوره انتخاب کنید.");
    const missingLanguage = simplifiedCourseInputSchema.safeParse({
      ...base,
      languageId: "",
    });
    expect(missingLanguage.success).toBe(false);
    if (!missingLanguage.success)
      expect(
        courseValidationFailure(missingLanguage.error).fieldErrors.languageId,
      ).toBe("یک زبان معتبر برای دوره انتخاب کنید.");
    expect(
      simplifiedCourseInputSchema.safeParse({
        ...base,
        categoryId: "not-a-category-id",
      }).success,
    ).toBe(false);
    expect(
      simplifiedCourseInputSchema.safeParse({
        ...base,
        priceRial: "12.5",
      }).success,
    ).toBe(false);
  });
  it("validates stable slugs and integer money discounts", () => {
    expect(slugSchema.safeParse("valid-slug").success).toBe(true);
    expect(slugSchema.safeParse("نامک").success).toBe(false);
    expect(courseInputSchema.safeParse(course).success).toBe(true);
    expect(
      courseInputSchema.safeParse({ ...course, discountPriceMinor: "1000" })
        .success,
    ).toBe(false);
  });
  it("normalizes Persian and Arabic digits without turning empty optional numbers into zero", () => {
    expect(normalizeLocalizedDigits("۱۲۳٤٥")).toBe("12345");
    const parsed = courseInputSchema.parse({
      ...course,
      sessionCount: "۱۲",
      capacity: "٢٠",
      priceMinor: "۱٬۲۰۰٬۰۰۰",
      discountPriceMinor: "۹۰۰٬۰۰۰",
      currency: "irr",
    });
    expect(parsed).toMatchObject({
      sessionCount: 12,
      capacity: 20,
      priceMinor: "1200000",
      discountPriceMinor: "900000",
      currency: "IRR",
    });
    const empty = courseInputSchema.parse({
      ...course,
      pricingType: "UNSET",
      priceMinor: "",
      discountPriceMinor: "",
      sessionCount: "",
      capacity: "",
    });
    expect(empty.sessionCount).toBeNull();
    expect(empty.capacity).toBeNull();
    expect(empty.priceMinor).toBe("");
  });
  it("rejects invalid numeric values with field-specific Persian feedback", () => {
    for (const invalid of ["0", "-1", "1.5", "abc"]) {
      const parsed = courseInputSchema.safeParse({
        ...course,
        sessionCount: invalid,
      });
      expect(parsed.success).toBe(false);
      if (parsed.success) continue;
      expect(courseValidationFailure(parsed.error).fieldErrors).toMatchObject({
        sessionCount: expect.stringContaining("عدد صحیح"),
      });
    }
  });
  it("normalizes a safe course slug while preserving the established route alphabet", () => {
    expect(normalizeCourseSlug("  General_English A1  ")).toBe(
      "general-english-a1",
    );
    expect(normalizeCourseSlug("../../Admin")).toBe("admin");
    expect(normalizeCourseSlug("دوره فارسی")).toBe("");
  });
  it("matches category slug and syllabus lengths to their database columns", () => {
    expect(categorySlugSchema.safeParse("a".repeat(120)).success).toBe(true);
    expect(categorySlugSchema.safeParse("a".repeat(121)).success).toBe(false);
    expect(
      courseInputSchema.safeParse({ ...course, syllabus: ["س".repeat(200)] })
        .success,
    ).toBe(true);
    expect(
      courseInputSchema.safeParse({ ...course, syllabus: ["س".repeat(201)] })
        .success,
    ).toBe(false);
  });
  it("reports actionable publication gaps", () => {
    const parsed = courseInputSchema.parse({
      ...course,
      goal: "",
      outcomes: [],
    });
    expect(validateCoursePublication(parsed)).toEqual(
      expect.arrayContaining(["هدف دوره", "حداقل یک دستاورد"]),
    );
    expect(coursePublicationFieldErrors(parsed)).toMatchObject({
      goal: expect.stringContaining("هدف دوره"),
      outcomes: expect.stringContaining("دستاورد"),
    });
  });
  it("strictly parses and round-trips schedule dates, times, and optional end dates", () => {
    const [extended] = parseScheduleLines(
      "2026-09-01 | 2026-12-01 | ۲ | 18:00 | 19:30 | 11111111-1111-4111-8111-111111111111",
    );
    expect(extended).toBeDefined();
    expect(formatDateOnly(extended!.startDate)).toBe("2026-09-01");
    expect(formatDateOnly(extended!.endDate!)).toBe("2026-12-01");
    expect(extended).toMatchObject({
      dayOfWeek: 2,
      startMinutes: 1080,
      endMinutes: 1170,
    });
    const [legacy] = parseScheduleLines("2026-09-01 | 2 | 18:00 | 19:30 | ");
    expect(legacy?.endDate).toBeNull();
    expect(() =>
      parseScheduleLines("2026-02-30 | 2 | 18:00 | 19:30 | "),
    ).toThrow(CourseScheduleParseError);
    expect(() =>
      parseScheduleLines("2026-09-01 | 7 | 25:00 | 19:30 | "),
    ).toThrow(CourseScheduleParseError);
  });
  it("keeps published edits public while explicit transitions remain intentional", () => {
    expect(nextCourseStatus("PUBLISHED", "save")).toBe("PUBLISHED");
    expect(nextCourseStatus("PUBLISHED", "unpublish")).toBe("DRAFT");
    expect(nextCourseStatus("DRAFT", "save")).toBe("DRAFT");
    expect(nextCourseStatus("ARCHIVED", "save")).toBe("ARCHIVED");
    expect(nextCourseStatus("ARCHIVED", "restore")).toBe("DRAFT");
    expect(nextCourseStatus("DRAFT", "publish")).toBe("PUBLISHED");
  });
  it("keeps incomplete instructor and branch drafts publish-safe", () => {
    const instructor = instructorInputSchema.parse({
      firstName: "",
      lastName: "",
      displayName: "مدرس واقعی",
      slug: "real-instructor",
      shortBio: "",
      biography: "",
      experienceSummary: "",
      yearsOfExperience: "",
      seoTitle: "",
      seoDescription: "",
      expertise: [],
      certificates: [],
      profileMediaId: "",
    });
    const branch = branchInputSchema.parse({
      title: "شعبه اصلی",
      slug: "main-branch",
      shortDescription: "",
      fullDescription: "",
      address: "",
      phone: "",
      email: "",
      mapUrl: "",
      businessHours: "",
      seoTitle: "",
      seoDescription: "",
      coverMediaId: "",
    });
    expect(validateInstructorPublication(instructor)).not.toHaveLength(0);
    expect(validateBranchPublication(branch)).toEqual(
      expect.arrayContaining(["نشانی", "حداقل یک راه ارتباطی"]),
    );
  });
  it("maps instructor validation failures to bounded Persian field errors", () => {
    const parsed = instructorInputSchema.safeParse({
      firstName: "",
      lastName: "",
      displayName: "م",
      slug: "Invalid Slug",
      shortBio: "",
      biography: "",
      experienceSummary: "",
      yearsOfExperience: "0",
      seoTitle: "",
      seoDescription: "",
      expertise: [],
      certificates: [],
      profileMediaId: "",
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(instructorValidationFailure(parsed.error)).toMatchObject({
      message: "فیلدهای مشخص‌شده را اصلاح کنید.",
      fieldErrors: {
        displayName: "نام نمایشی باید بین ۲ تا ۱۸۰ نویسه باشد.",
        slug: expect.stringContaining("حروف کوچک انگلیسی"),
        yearsOfExperience: expect.stringContaining("بزرگ‌تر از صفر"),
      },
    });
  });
});
