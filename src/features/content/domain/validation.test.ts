import { describe, expect, it } from "vitest";

import {
  blogPostInputSchema,
  deriveBlogMetadata,
  faqInputSchema,
  nextPublishedAt,
  normalizeSlug,
  testimonialInputSchema,
} from "./validation";

describe("content validation", () => {
  it("normalizes safe stable slugs and rejects path-like values", () => {
    expect(normalizeSlug("  Learning_Tips 2026 ")).toBe("learning-tips-2026");
    expect(normalizeSlug("../../admin")).toBe("admin");
    expect(
      blogPostInputSchema.safeParse({
        id: "",
        title: "عنوان مقاله",
        slug: "../draft",
        excerpt: "خلاصه‌ای معتبر برای مقاله آموزشی.",
        body: "این بدنه مقاله است و بیش از حداقل طول لازم برای ذخیره محتوا خواهد بود.",
        category: "grammar",
        status: "DRAFT",
        seoTitle: "",
        seoDescription: "",
      }).success,
    ).toBe(false);
  });

  it("enforces bounded FAQ and testimonial ordering/content", () => {
    expect(
      faqInputSchema.safeParse({
        id: "",
        question: "پرسش معتبر چیست؟",
        answer: "یک پاسخ معتبر و روشن.",
        status: "DRAFT",
        sortOrder: 10,
      }).success,
    ).toBe(true);
    expect(
      testimonialInputSchema.safeParse({
        id: "",
        quote: "یک نقل قول مجاز و معتبر.",
        displayName: "",
        context: "",
        status: "DRAFT",
        sortOrder: 10001,
        occurredAt: "",
      }).success,
    ).toBe(false);
  });

  it("keeps the original publication date until unpublishing", () => {
    const publishedAt = new Date("2026-01-01T00:00:00Z");
    expect(nextPublishedAt("PUBLISHED", publishedAt)).toBe(publishedAt);
    expect(nextPublishedAt("DRAFT", publishedAt)).toBeNull();
  });

  it("derives metadata only from approved persisted fields", () => {
    expect(deriveBlogMetadata({ title: "عنوان", excerpt: "خلاصه" })).toEqual({
      title: "عنوان",
      description: "خلاصه",
    });
  });
});
