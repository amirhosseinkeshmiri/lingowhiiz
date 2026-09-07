import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertDisposableTestDatabase } from "@/server/database/database-url";
import type { SimplifiedCourseInput } from "../domain/validation";
import { persistCourse } from "./course-service";

describe("simplified course persistence", () => {
  let prisma: PrismaClient;
  let actorUserId: string;
  let coverMediaId: string;
  let firstCategoryId: string;
  let selectedCategoryId: string;
  let activeLanguageId: string;
  let alternateLanguageId: string;
  let inactiveLanguageId: string;
  const courseIds: string[] = [];

  const input = (
    overrides: Partial<SimplifiedCourseInput> = {},
  ): SimplifiedCourseInput => ({
    title: "دوره یکپارچه آزمون",
    languageId: activeLanguageId,
    categoryId: selectedCategoryId,
    coverMediaId,
    descriptionDocument: {
      version: 1,
      blocks: [
        {
          id: "intro",
          type: "paragraph",
          text: "توضیح امن دوره",
          bold: false,
          size: "normal",
        },
      ],
    },
    priceRial: "12000000",
    ...overrides,
  });

  beforeAll(async () => {
    const url = process.env.DATABASE_URL;
    if (!url)
      throw new Error(
        "DATABASE_URL is required for catalog integration tests.",
      );
    assertDisposableTestDatabase(url);
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    const actor = await prisma.user.upsert({
      where: { phoneNumber: "+989000009999" },
      create: { phoneNumber: "+989000009999" },
      update: {},
    });
    actorUserId = actor.id;
    const [firstCategory, selectedCategory] = await Promise.all([
      prisma.courseCategory.upsert({
        where: { key: "test-simplified-first-category" },
        create: {
          key: "test-simplified-first-category",
          title: "دسته نخست آزمون",
          slug: "test-simplified-first-category",
          status: "PUBLISHED",
          sortOrder: -20,
          publishedAt: new Date(),
        },
        update: {
          status: "PUBLISHED",
          sortOrder: -20,
          publishedAt: new Date(),
          archivedAt: null,
        },
      }),
      prisma.courseCategory.upsert({
        where: { key: "test-simplified-selected-category" },
        create: {
          key: "test-simplified-selected-category",
          title: "دسته انتخاب‌شده آزمون",
          slug: "test-simplified-selected-category",
          status: "PUBLISHED",
          sortOrder: 20,
          publishedAt: new Date(),
        },
        update: {
          status: "PUBLISHED",
          sortOrder: 20,
          publishedAt: new Date(),
          archivedAt: null,
        },
      }),
    ]);
    firstCategoryId = firstCategory.id;
    selectedCategoryId = selectedCategory.id;
    const [activeLanguage, alternateLanguage, inactiveLanguage] =
      await Promise.all([
        prisma.courseLanguage.upsert({
          where: { slug: "test-course-language-active" },
          create: {
            title: "زبان فعال آزمون",
            slug: "test-course-language-active",
            imagePath: "/images/langs/english.svg.webp",
            isActive: true,
          },
          update: { isActive: true },
        }),
        prisma.courseLanguage.upsert({
          where: { slug: "test-course-language-alternate" },
          create: {
            title: "زبان جایگزین آزمون",
            slug: "test-course-language-alternate",
            imagePath: "/images/langs/deutch.svg.webp",
            isActive: true,
          },
          update: { isActive: true },
        }),
        prisma.courseLanguage.upsert({
          where: { slug: "test-course-language-inactive" },
          create: {
            title: "زبان غیرفعال آزمون",
            slug: "test-course-language-inactive",
            imagePath: "/images/langs/french.svg.webp",
            isActive: false,
          },
          update: { isActive: false },
        }),
      ]);
    activeLanguageId = activeLanguage.id;
    alternateLanguageId = alternateLanguage.id;
    inactiveLanguageId = inactiveLanguage.id;
    const media = await prisma.mediaAsset.upsert({
      where: { storageKey: "test-simplified-course-cover.png" },
      create: {
        storageProvider: "test",
        storageKey: "test-simplified-course-cover.png",
        publicUrl: "/test-simplified-course-cover.png",
        fileName: "test-simplified-course-cover.png",
        mimeType: "image/png",
        fileSize: 100,
        width: 32,
        height: 32,
        altText: "تصویر کتاب تست",
        status: "READY",
      },
      update: { status: "READY", altText: "تصویر کتاب تست" },
    });
    coverMediaId = media.id;
  });

  afterAll(async () => {
    if (!prisma) return;
    await prisma.course.deleteMany({ where: { id: { in: courseIds } } });
    await prisma.auditLog.deleteMany({
      where: { requestId: { startsWith: "test-course-simplified-" } },
    });
    await prisma.mediaAsset.deleteMany({
      where: { storageKey: "test-simplified-course-cover.png" },
    });
    await prisma.courseCategory.deleteMany({
      where: { id: { in: [firstCategoryId, selectedCategoryId] } },
    });
    await prisma.courseLanguage.deleteMany({
      where: {
        id: {
          in: [activeLanguageId, alternateLanguageId, inactiveLanguageId],
        },
      },
    });
    await prisma.user.deleteMany({ where: { phoneNumber: "+989000009999" } });
    await prisma.$disconnect();
  });

  it("stores the selected category instead of the first ordered category", async () => {
    const saved = await persistCourse(prisma, {
      intent: "publish",
      input: input(),
      actorUserId,
      requestId: "test-course-simplified-create",
    });
    courseIds.push(saved.course.id);
    expect(saved.course).toMatchObject({
      status: "PUBLISHED",
      languageId: activeLanguageId,
      categoryId: selectedCategoryId,
      coverMediaId,
      priceRial: 12000000n,
    });
    expect(saved.course.descriptionDocument).toMatchObject({ version: 1 });
    expect(saved.course.categoryId).not.toBe(firstCategoryId);
  });

  it("requires an active language and preserves or changes it explicitly", async () => {
    const created = await persistCourse(prisma, {
      intent: "save",
      input: input({ title: "دوره ویرایش زبان" }),
      actorUserId,
      requestId: "test-course-simplified-language-create",
    });
    courseIds.push(created.course.id);
    expect(created.course.languageId).toBe(activeLanguageId);

    const unchanged = await persistCourse(prisma, {
      id: created.course.id,
      expectedUpdatedAt: created.course.updatedAt.toISOString(),
      intent: "save",
      input: input({ title: "دوره زبان بدون تغییر" }),
      actorUserId,
      requestId: "test-course-simplified-language-unchanged",
    });
    expect(unchanged.course.languageId).toBe(activeLanguageId);

    const changed = await persistCourse(prisma, {
      id: created.course.id,
      expectedUpdatedAt: unchanged.course.updatedAt.toISOString(),
      intent: "save",
      input: input({
        title: "دوره زبان تغییرکرده",
        languageId: alternateLanguageId,
      }),
      actorUserId,
      requestId: "test-course-simplified-language-changed",
    });
    expect(changed.course.languageId).toBe(alternateLanguageId);

    await expect(
      persistCourse(prisma, {
        intent: "save",
        input: input({
          languageId: "77777777-7777-4777-8777-777777777777",
        }),
        actorUserId,
        requestId: "test-course-simplified-language-missing",
      }),
    ).rejects.toMatchObject({
      fieldErrors: { languageId: expect.stringContaining("معتبر") },
    });
    await expect(
      persistCourse(prisma, {
        intent: "save",
        input: input({ languageId: inactiveLanguageId }),
        actorUserId,
        requestId: "test-course-simplified-language-inactive",
      }),
    ).rejects.toMatchObject({
      fieldErrors: { languageId: expect.stringContaining("قابل استفاده") },
    });
  });

  it("keeps and explicitly changes an existing category", async () => {
    const created = await persistCourse(prisma, {
      intent: "save",
      input: input({ title: "دوره ویرایش دسته" }),
      actorUserId,
      requestId: "test-course-simplified-category-create",
    });
    courseIds.push(created.course.id);
    const unchanged = await persistCourse(prisma, {
      id: created.course.id,
      expectedUpdatedAt: created.course.updatedAt.toISOString(),
      intent: "save",
      input: input({ title: "دوره ویرایش دسته بدون تغییر" }),
      actorUserId,
      requestId: "test-course-simplified-category-unchanged",
    });
    expect(unchanged.course.categoryId).toBe(selectedCategoryId);
    const changed = await persistCourse(prisma, {
      id: created.course.id,
      expectedUpdatedAt: unchanged.course.updatedAt.toISOString(),
      intent: "save",
      input: input({
        title: "دوره ویرایش دسته تغییرکرده",
        categoryId: firstCategoryId,
      }),
      actorUserId,
      requestId: "test-course-simplified-category-changed",
    });
    expect(changed.course.categoryId).toBe(firstCategoryId);
  });

  it("rejects nonexistent and archived category assignments", async () => {
    await expect(
      persistCourse(prisma, {
        intent: "save",
        input: input({
          categoryId: "33333333-3333-4333-8333-333333333333",
        }),
        actorUserId,
        requestId: "test-course-simplified-category-missing",
      }),
    ).rejects.toMatchObject({
      fieldErrors: { categoryId: expect.stringContaining("معتبر") },
    });
    const existing = await persistCourse(prisma, {
      intent: "save",
      input: input({
        title: "دوره با دسته‌ای که بعداً آرشیو می‌شود",
        categoryId: firstCategoryId,
      }),
      actorUserId,
      requestId: "test-course-simplified-category-before-archive",
    });
    courseIds.push(existing.course.id);
    await prisma.courseCategory.update({
      where: { id: firstCategoryId },
      data: { status: "ARCHIVED", archivedAt: new Date() },
    });
    const preserved = await persistCourse(prisma, {
      id: existing.course.id,
      expectedUpdatedAt: existing.course.updatedAt.toISOString(),
      intent: "save",
      input: input({
        title: "دوره با دسته آرشیوشده فعلی",
        categoryId: firstCategoryId,
      }),
      actorUserId,
      requestId: "test-course-simplified-category-current-archived",
    });
    expect(preserved.course.categoryId).toBe(firstCategoryId);
    await expect(
      persistCourse(prisma, {
        intent: "save",
        input: input({ categoryId: firstCategoryId }),
        actorUserId,
        requestId: "test-course-simplified-category-archived",
      }),
    ).rejects.toMatchObject({
      fieldErrors: { categoryId: expect.stringContaining("قابل استفاده") },
    });
  });

  it("rejects an optimistic-lock conflict", async () => {
    const saved = await persistCourse(prisma, {
      intent: "save",
      input: input({ title: "پیش‌نویس آزمون قفل" }),
      actorUserId,
      requestId: "test-course-simplified-lock-create",
    });
    courseIds.push(saved.course.id);
    await expect(
      persistCourse(prisma, {
        id: saved.course.id,
        expectedUpdatedAt: new Date(0).toISOString(),
        intent: "save",
        input: input({ title: "ویرایش کهنه" }),
        actorUserId,
        requestId: "test-course-simplified-lock-update",
      }),
    ).rejects.toThrow();
  });
});
