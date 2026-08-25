import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertDisposableTestDatabase } from "@/server/database/database-url";
import { CourseFieldError } from "../domain/course-errors";
import { courseInputSchema, type CourseInput } from "../domain/validation";
import { getCourseEditorOptions } from "../infrastructure/queries";
import { persistCourse } from "./course-service";

describe("managed catalog persistence", () => {
  let prisma: PrismaClient;
  let categoryId: string;
  let actorUserId: string;
  let requestSequence = 0;

  function draftInput(overrides: Partial<CourseInput> = {}) {
    return courseInputSchema.parse({
      title: "پیش‌نویس سرویس دوره",
      slug: `test-service-${++requestSequence}`,
      categoryId,
      shortDescription: "",
      fullDescription: "",
      goal: "",
      audience: "",
      suitableAgeText: "",
      language: "",
      level: "",
      durationText: "",
      sessionCount: "",
      capacity: "",
      pricingType: "UNSET",
      priceMinor: "",
      discountPriceMinor: "",
      currency: "IRR",
      registrationStatus: "CLOSED",
      registrationInstructions: "",
      seoTitle: "",
      seoDescription: "",
      featured: false,
      modes: ["ONLINE"],
      books: [],
      prerequisites: [],
      outcomes: [],
      syllabus: [],
      instructorIds: [],
      coverMediaId: "",
      galleryMediaIds: [],
      schedules: [],
      ...overrides,
    });
  }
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
    const actor = await prisma.user.upsert({
      where: { phoneNumber: "+989000009999" },
      create: { phoneNumber: "+989000009999" },
      update: {},
    });
    actorUserId = actor.id;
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
    await prisma.auditLog.deleteMany({
      where: { requestId: { startsWith: "test-course-service-" } },
    });
    await prisma.user.deleteMany({
      where: { phoneNumber: "+989000009999" },
    });
    await prisma.$disconnect();
  });

  it("creates and updates a minimal draft without invoking media storage", async () => {
    const previousProvider = process.env.MEDIA_STORAGE_PROVIDER;
    process.env.MEDIA_STORAGE_PROVIDER = "disabled";
    try {
      const input = draftInput({ slug: "test-service-media-disabled" });
      const created = await persistCourse(prisma, {
        intent: "save",
        input,
        actorUserId,
        requestId: "test-course-service-media-disabled-create",
      });
      expect(created.course).toMatchObject({
        status: "DRAFT",
        coverMediaId: null,
        sessionCount: null,
        capacity: null,
      });
      const updated = await persistCourse(prisma, {
        id: created.course.id,
        expectedUpdatedAt: created.course.updatedAt.toISOString(),
        intent: "save",
        input: { ...input, title: "پیش‌نویس ویرایش‌شده" },
        actorUserId,
        requestId: "test-course-service-media-disabled-update",
      });
      expect(updated.course).toMatchObject({
        title: "پیش‌نویس ویرایش‌شده",
        status: "DRAFT",
        coverMediaId: null,
      });
    } finally {
      if (previousProvider === undefined)
        delete process.env.MEDIA_STORAGE_PROVIDER;
      else process.env.MEDIA_STORAGE_PROVIDER = previousProvider;
    }
  });

  it("round-trips and clears optional relationships atomically", async () => {
    const [instructor, media, branch] = await Promise.all([
      prisma.instructor.create({
        data: {
          displayName: "مدرس رابطه سرویس",
          slug: "test-service-relation-instructor",
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
      }),
      prisma.mediaAsset.create({
        data: {
          storageProvider: "test",
          storageKey: "test-service-relation-media.png",
          publicUrl: "/test-service-relation-media.png",
          fileName: "test-service-relation-media.png",
          mimeType: "image/png",
          fileSize: 100,
          width: 32,
          height: 32,
          altText: "تصویر رابطه سرویس",
          status: "READY",
        },
      }),
      prisma.branch.update({
        where: { key: "main-branch" },
        data: { status: "PUBLISHED", publishedAt: new Date() },
      }),
    ]);
    const relatedInput = draftInput({
      slug: "test-service-relations",
      instructorIds: [instructor.id],
      coverMediaId: media.id,
      galleryMediaIds: [media.id],
      schedules: [
        {
          startDate: new Date("2026-09-01T00:00:00.000Z"),
          endDate: new Date("2026-12-01T00:00:00.000Z"),
          dayOfWeek: 2,
          startMinutes: 1080,
          endMinutes: 1170,
          branchId: branch.id,
        },
      ],
    });
    const created = await persistCourse(prisma, {
      intent: "save",
      input: relatedInput,
      actorUserId,
      requestId: "test-course-service-relations-create",
    });
    const preserved = await persistCourse(prisma, {
      id: created.course.id,
      expectedUpdatedAt: created.course.updatedAt.toISOString(),
      intent: "save",
      input: { ...relatedInput, title: "ویرایش بدون حذف رابطه" },
      actorUserId,
      requestId: "test-course-service-relations-preserve",
    });
    expect(
      await prisma.course.findUniqueOrThrow({
        where: { id: preserved.course.id },
        include: { instructors: true, galleryItems: true, schedules: true },
      }),
    ).toMatchObject({
      coverMediaId: media.id,
      instructors: [{ instructorId: instructor.id }],
      galleryItems: [{ mediaId: media.id }],
      schedules: [
        {
          branchId: branch.id,
          endDate: new Date("2026-12-01T00:00:00.000Z"),
        },
      ],
    });
    await Promise.all([
      prisma.instructor.update({
        where: { id: instructor.id },
        data: { status: "ARCHIVED", archivedAt: new Date() },
      }),
      prisma.mediaAsset.update({
        where: { id: media.id },
        data: { status: "DRAFT" },
      }),
      prisma.branch.update({
        where: { id: branch.id },
        data: { status: "ARCHIVED", archivedAt: new Date() },
      }),
    ]);
    const editOptions = await getCourseEditorOptions(preserved.course.id);
    expect(editOptions.instructors.map(({ id }) => id)).toContain(
      instructor.id,
    );
    expect(editOptions.media.map(({ id }) => id)).toContain(media.id);
    expect(editOptions.branches.map(({ id }) => id)).toContain(branch.id);
    await persistCourse(prisma, {
      id: preserved.course.id,
      expectedUpdatedAt: preserved.course.updatedAt.toISOString(),
      intent: "save",
      input: {
        ...relatedInput,
        coverMediaId: "",
        galleryMediaIds: [],
        instructorIds: [],
        schedules: [],
      },
      actorUserId,
      requestId: "test-course-service-relations-clear",
    });
    const cleared = await prisma.course.findUniqueOrThrow({
      where: { id: preserved.course.id },
      include: { instructors: true, galleryItems: true, schedules: true },
    });
    expect(cleared.coverMediaId).toBeNull();
    expect(cleared.instructors).toHaveLength(0);
    expect(cleared.galleryItems).toHaveLength(0);
    expect(cleared.schedules).toHaveLength(0);
    await prisma.instructor.delete({ where: { id: instructor.id } });
    await prisma.mediaAsset.delete({ where: { id: media.id } });
    await prisma.branch.update({
      where: { id: branch.id },
      data: {
        status: "DRAFT",
        publishedAt: null,
        archivedAt: null,
      },
    });
  });

  it("rejects stale relationships and incomplete publication, then preserves a valid publication on edit", async () => {
    const invalidRelation = draftInput({
      slug: "test-service-invalid-relation",
      categoryId: "11111111-1111-4111-8111-111111111111",
    });
    await expect(
      persistCourse(prisma, {
        intent: "save",
        input: invalidRelation,
        actorUserId,
        requestId: "test-course-service-invalid-relation",
      }),
    ).rejects.toBeInstanceOf(CourseFieldError);

    const draft = draftInput({ slug: "test-service-publication" });
    await expect(
      persistCourse(prisma, {
        intent: "publish",
        input: draft,
        actorUserId,
        requestId: "test-course-service-invalid-publication",
      }),
    ).rejects.toMatchObject({
      fieldErrors: expect.objectContaining({
        shortDescription: expect.any(String),
        outcomes: expect.any(String),
      }),
    });
    const complete = {
      ...draft,
      shortDescription: "معرفی انتشار",
      fullDescription: "توضیح کامل انتشار",
      goal: "هدف انتشار",
      audience: "مخاطب انتشار",
      outcomes: ["دستاورد انتشار"],
      pricingType: "CONTACT" as const,
    };
    const published = await persistCourse(prisma, {
      intent: "publish",
      input: complete,
      actorUserId,
      requestId: "test-course-service-valid-publication",
    });
    const publishedAt = published.course.publishedAt;
    const edited = await persistCourse(prisma, {
      id: published.course.id,
      expectedUpdatedAt: published.course.updatedAt.toISOString(),
      intent: "save",
      input: { ...complete, title: "ویرایش دوره منتشرشده" },
      actorUserId,
      requestId: "test-course-service-published-edit",
    });
    expect(edited.course.status).toBe("PUBLISHED");
    expect(edited.course.publishedAt).toEqual(publishedAt);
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
