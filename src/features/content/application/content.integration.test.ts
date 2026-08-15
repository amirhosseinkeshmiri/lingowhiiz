import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertDisposableTestDatabase } from "@/server/database/database-url";
import {
  getPublishedBlogPost,
  getPublishedBlogPosts,
  getPublishedBlogSitemapRecords,
  getPublishedFaqItems,
  getPublishedTestimonials,
} from "../infrastructure/queries";

describe("public content persistence", () => {
  let prisma: PrismaClient;
  beforeAll(async () => {
    const url = process.env.DATABASE_URL;
    if (!url)
      throw new Error(
        "DATABASE_URL is required for content integration tests.",
      );
    assertDisposableTestDatabase(url);
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    await prisma.blogPost.deleteMany({
      where: { slug: { startsWith: "phase13-" } },
    });
    await prisma.faqItem.deleteMany({
      where: { question: { startsWith: "phase13-" } },
    });
    await prisma.testimonial.deleteMany({
      where: { quote: { startsWith: "phase13-" } },
    });
    await prisma.blogPost.createMany({
      data: [
        {
          slug: "phase13-draft",
          title: "مقاله پیش‌نویس",
          excerpt: "خلاصه کافی برای مقاله پیش‌نویس آزمایشی.",
          body: "بدنه کافی برای مقاله پیش‌نویس که نباید در مسیر عمومی نمایش داده شود.",
          status: "DRAFT",
        },
        {
          slug: "phase13-published",
          title: "مقاله منتشرشده",
          excerpt: "خلاصه کافی برای مقاله منتشرشده آزمایشی.",
          body: "بدنه کافی برای مقاله منتشرشده که باید فقط از مسیر عمومی قابل مشاهده باشد.",
          status: "PUBLISHED",
          publishedAt: new Date("2026-08-01T00:00:00Z"),
        },
      ],
    });
    await prisma.faqItem.createMany({
      data: [
        {
          question: "phase13-پرسش دوم چیست؟",
          answer: "پاسخ دوم منتشرشده.",
          status: "PUBLISHED",
          sortOrder: 20,
        },
        {
          question: "phase13-پرسش اول چیست؟",
          answer: "پاسخ اول منتشرشده.",
          status: "PUBLISHED",
          sortOrder: 10,
        },
        {
          question: "phase13-پرسش مخفی چیست؟",
          answer: "پاسخ پیش‌نویس مخفی.",
          status: "DRAFT",
          sortOrder: 0,
        },
      ],
    });
    await prisma.testimonial.createMany({
      data: [
        {
          quote: "phase13-نقل‌قول دوم واقعی",
          status: "PUBLISHED",
          sortOrder: 20,
        },
        {
          quote: "phase13-نقل‌قول اول واقعی",
          displayName: "نام تأییدشده",
          status: "PUBLISHED",
          sortOrder: 10,
        },
        { quote: "phase13-نقل‌قول پیش‌نویس", status: "DRAFT", sortOrder: 0 },
      ],
    });
  });
  afterAll(async () => {
    if (!prisma) return;
    await prisma.blogPost.deleteMany({
      where: { slug: { startsWith: "phase13-" } },
    });
    await prisma.faqItem.deleteMany({
      where: { question: { startsWith: "phase13-" } },
    });
    await prisma.testimonial.deleteMany({
      where: { quote: { startsWith: "phase13-" } },
    });
    await prisma.$disconnect();
  });

  it("exposes only published posts and rejects guessed draft slugs", async () => {
    const list = await getPublishedBlogPosts({ category: "", page: 1 });
    expect(list.items.some((item) => item.slug === "phase13-published")).toBe(
      true,
    );
    expect(list.items.some((item) => item.slug === "phase13-draft")).toBe(
      false,
    );
    await expect(
      getPublishedBlogPost("phase13-published"),
    ).resolves.toMatchObject({ slug: "phase13-published" });
    await expect(getPublishedBlogPost("phase13-draft")).resolves.toBeNull();
    const sitemapRecords = await getPublishedBlogSitemapRecords();
    expect(
      sitemapRecords.some((item) => item.slug === "phase13-published"),
    ).toBe(true);
    expect(sitemapRecords.some((item) => item.slug === "phase13-draft")).toBe(
      false,
    );
  });

  it("orders FAQ and testimonials deterministically without draft leakage", async () => {
    const faqs = (await getPublishedFaqItems()).filter((item) =>
      item.question.startsWith("phase13-"),
    );
    expect(faqs.map((item) => item.question)).toEqual([
      "phase13-پرسش اول چیست؟",
      "phase13-پرسش دوم چیست؟",
    ]);
    const testimonials = (await getPublishedTestimonials(12)).filter((item) =>
      item.quote.startsWith("phase13-"),
    );
    expect(testimonials.map((item) => item.quote)).toEqual([
      "phase13-نقل‌قول اول واقعی",
      "phase13-نقل‌قول دوم واقعی",
    ]);
  });

  it("enforces unique blog slugs at the database boundary", async () => {
    await expect(
      prisma.blogPost.create({
        data: {
          slug: "phase13-published",
          title: "عنوان تکراری",
          excerpt: "خلاصه‌ای به اندازه کافی بلند برای آزمون برخورد.",
          body: "بدنه‌ای به اندازه کافی بلند برای آزمون برخورد نامک مقاله در پایگاه داده.",
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
  });
});
