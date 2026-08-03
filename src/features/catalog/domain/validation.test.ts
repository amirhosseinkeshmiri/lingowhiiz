import { describe, expect, it } from "vitest";
import {
  branchInputSchema,
  courseInputSchema,
  instructorInputSchema,
  slugSchema,
  validateBranchPublication,
  validateCoursePublication,
  validateInstructorPublication,
} from "./validation";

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
  it("validates stable slugs and integer money discounts", () => {
    expect(slugSchema.safeParse("valid-slug").success).toBe(true);
    expect(slugSchema.safeParse("نامک").success).toBe(false);
    expect(courseInputSchema.safeParse(course).success).toBe(true);
    expect(
      courseInputSchema.safeParse({ ...course, discountPriceMinor: "1000" })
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
});
