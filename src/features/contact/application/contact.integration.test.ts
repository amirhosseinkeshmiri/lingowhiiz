import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { rateLimiter } from "@/features/auth/infrastructure/rate-limit";
import { assertDisposableTestDatabase } from "@/server/database/database-url";
import { RateLimitError } from "@/server/errors/app-error";

import { contactFilterSchema } from "../domain/filters";
import { publicContactInputSchema } from "../domain/validation";
import {
  assertContactStatusTransition,
  contactLifecycleTimestamps,
} from "../domain/workflow";
import { contactWhere } from "../infrastructure/queries";
import { createContactSubmission } from "./submission-service";

describe("contact support persistence", () => {
  let prisma: PrismaClient;
  let publishedCourseId: string;
  let draftCourseId: string;
  let authenticatedUserId: string;
  let supportUserId: string;
  beforeAll(async () => {
    const url = process.env.DATABASE_URL;
    if (!url)
      throw new Error(
        "DATABASE_URL is required for contact integration tests.",
      );
    assertDisposableTestDatabase(url);
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    await prisma.contactSubmission.deleteMany({
      where: { subject: { startsWith: "phase11-" } },
    });
    await prisma.course.deleteMany({
      where: { slug: { startsWith: "phase11-contact-" } },
    });
    await prisma.user.deleteMany({
      where: { phoneNumber: { in: ["+989141118801", "+989141118802"] } },
    });
    const category = await prisma.courseCategory.findFirstOrThrow();
    const [published, draft, authenticated, supportRole] = await Promise.all([
      prisma.course.create({
        data: {
          categoryId: category.id,
          title: "دوره انتشار تست تماس",
          slug: "phase11-contact-published",
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
      }),
      prisma.course.create({
        data: {
          categoryId: category.id,
          title: "دوره پیش‌نویس تست تماس",
          slug: "phase11-contact-draft",
        },
      }),
      prisma.user.create({ data: { phoneNumber: "+989141118801" } }),
      prisma.role.findUniqueOrThrow({ where: { key: "support_agent" } }),
    ]);
    const support = await prisma.user.create({
      data: {
        phoneNumber: "+989141118802",
        roles: { create: { roleId: supportRole.id } },
      },
    });
    publishedCourseId = published.id;
    draftCourseId = draft.id;
    authenticatedUserId = authenticated.id;
    supportUserId = support.id;
  });

  beforeEach(() => rateLimiter.clear());

  afterAll(async () => {
    await prisma.contactSubmission.deleteMany({
      where: { subject: { startsWith: "phase11-" } },
    });
    await prisma.course.deleteMany({
      where: { slug: { startsWith: "phase11-contact-" } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [authenticatedUserId, supportUserId] } },
    });
    await prisma.$disconnect();
  });

  const input = (overrides: Record<string, unknown> = {}) =>
    publicContactInputSchema.parse({
      fullName: "کاربر آزمون تماس",
      phoneNumber: "۰۹۱۴۱۱۱۸۸۰۳",
      email: "contact-test@example.test",
      subject: "phase11-guest",
      message: "این پیام فقط برای آزمون یکپارچگی تماس ثبت می‌شود.",
      preferredContactMethod: "PHONE",
      courseId: publishedCourseId,
      sourcePage: "/contact?utm_source=test",
      utmSource: "integration",
      website: "",
      ...overrides,
    });

  it("persists a normalized guest request, published course snapshot, UTM, and initial history", async () => {
    const data = input();
    await createContactSubmission({
      prisma,
      data,
      networkIdentity: "integration-network-guest",
      requestId: "phase11-integration-guest",
    });
    const stored = await prisma.contactSubmission.findFirstOrThrow({
      where: { subject: "phase11-guest" },
      include: { statusHistory: true },
    });
    expect(stored).toMatchObject({
      userId: null,
      normalizedPhoneNumber: "+989141118803",
      normalizedEmail: "contact-test@example.test",
      courseId: publishedCourseId,
      courseTitleSnapshot: "دوره انتشار تست تماس",
      sourcePage: "/contact",
      utmSource: "integration",
      status: "NEW",
      priority: "NORMAL",
    });
    expect(stored.statusHistory).toHaveLength(1);
    expect(stored.statusHistory[0]).toMatchObject({
      previousStatus: null,
      newStatus: "NEW",
    });
  });

  it("links only a server-supplied authenticated user and suppresses short-window duplicates", async () => {
    const data = input({
      phoneNumber: "+989141118804",
      subject: "phase11-auth",
      message: "پیام یکسان برای بررسی جلوگیری از ثبت تکراری.",
      courseId: "",
    });
    await createContactSubmission({
      prisma,
      data,
      userId: authenticatedUserId,
      networkIdentity: "integration-network-auth",
      requestId: "phase11-integration-auth-1",
    });
    await expect(
      createContactSubmission({
        prisma,
        data,
        userId: authenticatedUserId,
        networkIdentity: "integration-network-auth",
        requestId: "phase11-integration-auth-2",
      }),
    ).resolves.toEqual({ duplicate: true });
    expect(
      await prisma.contactSubmission.count({
        where: { subject: "phase11-auth" },
      }),
    ).toBe(1);
    expect(
      await prisma.contactSubmission.findFirst({
        where: { subject: "phase11-auth", userId: authenticatedUserId },
      }),
    ).not.toBeNull();
  });

  it("rejects draft course references and rate limits rapid unique submissions", async () => {
    await expect(
      createContactSubmission({
        prisma,
        data: input({
          phoneNumber: "+989141118805",
          subject: "phase11-draft-course",
          courseId: draftCourseId,
        }),
        networkIdentity: "integration-network-draft",
        requestId: "phase11-integration-draft",
      }),
    ).rejects.toThrow("دوره انتخاب‌شده در دسترس نیست");
    rateLimiter.clear();
    for (let index = 0; index < 5; index += 1) {
      await createContactSubmission({
        prisma,
        data: input({
          phoneNumber: "+989141118806",
          subject: `phase11-rate-${index}`,
          message: `پیام یکتای محدودسازی شماره ${index} برای آزمون.`,
          courseId: "",
        }),
        networkIdentity: "integration-network-rate",
        requestId: `phase11-integration-rate-${index}`,
      });
    }
    await expect(
      createContactSubmission({
        prisma,
        data: input({
          phoneNumber: "+989141118806",
          subject: "phase11-rate-6",
          message: "ششمین پیام یکتای سریع باید محدود شود.",
          courseId: "",
        }),
        networkIdentity: "integration-network-rate",
        requestId: "phase11-integration-rate-6",
      }),
    ).rejects.toBeInstanceOf(RateLimitError);
  });

  it("preserves workflow, assignment, notes, histories, filters, and redacted audits", async () => {
    const created = await prisma.contactSubmission.create({
      data: {
        fullName: "گردش کار تماس",
        normalizedPhoneNumber: "+989141118807",
        subject: "phase11-workflow",
        message: "پیام گردش کار برای آزمون تاریخچه و انتساب.",
        preferredContactMethod: "NO_PREFERENCE",
        sourcePage: "/contact",
        deduplicationHash: "a".repeat(64),
        statusHistory: { create: { newStatus: "NEW" } },
      },
    });
    const now = new Date();
    assertContactStatusTransition("NEW", "IN_PROGRESS");
    await prisma.$transaction([
      prisma.contactSubmission.update({
        where: { id: created.id },
        data: {
          status: "IN_PROGRESS",
          priority: "HIGH",
          assignedToUserId: supportUserId,
          ...contactLifecycleTimestamps("NEW", "IN_PROGRESS", now, null),
        },
      }),
      prisma.contactStatusHistory.create({
        data: {
          contactSubmissionId: created.id,
          previousStatus: "NEW",
          newStatus: "IN_PROGRESS",
          actorUserId: supportUserId,
          actorLabelSnapshot: "کارشناس تست",
        },
      }),
      prisma.contactAssignmentHistory.create({
        data: {
          contactSubmissionId: created.id,
          newAssigneeUserId: supportUserId,
          newAssigneeLabelSnapshot: "کارشناس تست",
          actorUserId: supportUserId,
          actorLabelSnapshot: "کارشناس تست",
        },
      }),
      prisma.contactInternalNote.create({
        data: {
          contactSubmissionId: created.id,
          authorUserId: supportUserId,
          authorLabelSnapshot: "کارشناس تست",
          content: "یادداشت داخلی محرمانه تست",
        },
      }),
      prisma.auditLog.create({
        data: {
          actorUserId: supportUserId,
          action: "contact.status_changed",
          entityType: "ContactSubmission",
          entityId: created.id,
          metadata: { from: "NEW", to: "IN_PROGRESS" },
        },
      }),
    ]);
    const detail = await prisma.contactSubmission.findUniqueOrThrow({
      where: { id: created.id },
      include: {
        statusHistory: true,
        assignmentHistory: true,
        internalNotes: true,
      },
    });
    expect(detail).toMatchObject({
      status: "IN_PROGRESS",
      priority: "HIGH",
      assignedToUserId: supportUserId,
    });
    expect(detail.statusHistory).toHaveLength(2);
    expect(detail.assignmentHistory).toHaveLength(1);
    expect(detail.internalNotes).toHaveLength(1);
    const filters = contactFilterSchema.parse({
      q: "phase11-workflow",
      status: "IN_PROGRESS",
    });
    expect(
      await prisma.contactSubmission.count({ where: contactWhere(filters) }),
    ).toBe(1);
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { entityId: created.id, action: "contact.status_changed" },
    });
    expect(JSON.stringify(audit.metadata)).not.toContain(detail.message);
    expect(JSON.stringify(audit.metadata)).not.toContain(
      detail.normalizedPhoneNumber,
    );
    expect(() => assertContactStatusTransition("IN_PROGRESS", "NEW")).toThrow();
  });
});
