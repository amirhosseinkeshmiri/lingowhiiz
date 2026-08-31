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
  const courseIds: string[] = [];

  const input = (
    overrides: Partial<SimplifiedCourseInput> = {},
  ): SimplifiedCourseInput => ({
    title: "دوره یکپارچه آزمون",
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
    placementScoreMin: 1,
    placementScoreMax: 20,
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
    await prisma.user.deleteMany({ where: { phoneNumber: "+989000009999" } });
    await prisma.$disconnect();
  });

  it("stores the four business sections and publishes safely", async () => {
    const saved = await persistCourse(prisma, {
      intent: "publish",
      input: input(),
      actorUserId,
      requestId: "test-course-simplified-create",
    });
    courseIds.push(saved.course.id);
    expect(saved.course).toMatchObject({
      status: "PUBLISHED",
      coverMediaId,
      placementScoreMin: 1,
      placementScoreMax: 20,
      priceRial: 12000000n,
    });
    expect(saved.course.descriptionDocument).toMatchObject({ version: 1 });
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
