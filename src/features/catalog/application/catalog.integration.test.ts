import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertDisposableTestDatabase } from "@/server/database/database-url";

describe("managed catalog persistence", () => {
  let prisma: PrismaClient;
  let categoryId: string;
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
    await prisma.course.deleteMany({
      where: { slug: { startsWith: "test-" } },
    });
    await prisma.instructor.deleteMany({
      where: { slug: { startsWith: "test-" } },
    });
    const category = await prisma.courseCategory.upsert({
      where: { key: "test-integration" },
      create: {
        key: "test-integration",
        title: "دسته آزمون",
        slug: "test-integration",
        status: "PUBLISHED",
      },
      update: { status: "PUBLISHED" },
    });
    categoryId = category.id;
  });
  afterAll(async () => {
    await prisma.course.deleteMany({
      where: { slug: { startsWith: "test-" } },
    });
    await prisma.instructor.deleteMany({
      where: { slug: { startsWith: "test-" } },
    });
    await prisma.courseCategory.deleteMany({
      where: { key: "test-integration" },
    });
    await prisma.$disconnect();
  });

  it("keeps drafts private and published courses queryable", async () => {
    const draft = await prisma.course.create({
      data: {
        categoryId,
        title: "پیش‌نویس تست",
        slug: "test-draft",
        modes: { create: { mode: "ONLINE" } },
      },
    });
    expect(
      await prisma.course.findFirst({
        where: { id: draft.id, status: "PUBLISHED" },
      }),
    ).toBeNull();
    await prisma.course.update({
      where: { id: draft.id },
      data: {
        status: "PUBLISHED",
        shortDescription: "معرفی تست",
        fullDescription: "توضیح تست",
        goal: "هدف تست",
        audience: "مخاطب تست",
        pricingType: "CONTACT",
        publishedAt: new Date(),
        outcomes: { create: { text: "دستاورد تست" } },
      },
    });
    expect(
      await prisma.course.findFirst({
        where: { slug: "test-draft", status: "PUBLISHED" },
      }),
    ).not.toBeNull();
    await prisma.course.update({
      where: { id: draft.id },
      data: { status: "ARCHIVED", archivedAt: new Date() },
    });
    expect(
      await prisma.course.findFirst({
        where: { slug: "test-draft", status: "PUBLISHED" },
      }),
    ).toBeNull();
  });

  it("supports multiple instructors with composite assignment uniqueness", async () => {
    const [one, two, course] = await Promise.all([
      prisma.instructor.create({
        data: {
          displayName: "مدرس تست یک",
          slug: "test-instructor-one",
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
      }),
      prisma.instructor.create({
        data: {
          displayName: "مدرس تست دو",
          slug: "test-instructor-two",
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
      }),
      prisma.course.create({
        data: { categoryId, title: "دوره مدرس تست", slug: "test-instructors" },
      }),
    ]);
    await prisma.courseInstructor.createMany({
      data: [
        { courseId: course.id, instructorId: one.id, isLead: true },
        { courseId: course.id, instructorId: two.id, sortOrder: 1 },
      ],
    });
    expect(
      await prisma.courseInstructor.count({ where: { courseId: course.id } }),
    ).toBe(2);
    await expect(
      prisma.courseInstructor.create({
        data: { courseId: course.id, instructorId: one.id },
      }),
    ).rejects.toThrow();
  });

  it("keeps the seeded branch private and prevents referenced media deletion", async () => {
    const branch = await prisma.branch.findUniqueOrThrow({
      where: { key: "main-branch" },
    });
    expect(branch).toMatchObject({
      status: "DRAFT",
      address: null,
      phone: null,
      email: null,
    });
    const media = await prisma.mediaAsset.create({
      data: {
        storageProvider: "test",
        storageKey: "test-catalog-image.png",
        publicUrl: "/test.png",
        fileName: "test.png",
        mimeType: "image/png",
        fileSize: 100,
        width: 32,
        height: 32,
        altText: "تصویر تست",
        status: "READY",
      },
    });
    const course = await prisma.course.create({
      data: {
        categoryId,
        title: "دوره رسانه تست",
        slug: "test-media",
        coverMediaId: media.id,
      },
    });
    await expect(
      prisma.mediaAsset.delete({ where: { id: media.id } }),
    ).rejects.toThrow();
    await prisma.course.delete({ where: { id: course.id } });
    await prisma.mediaAsset.delete({ where: { id: media.id } });
  });
});
