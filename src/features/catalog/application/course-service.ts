import "server-only";

import type { Prisma, PrismaClient, PublicationStatus } from "@prisma/client";

import { ConflictError, NotFoundError } from "@/server/errors/app-error";

import { CourseFieldError } from "../domain/course-errors";
import {
  coursePublicationFieldErrors,
  type CourseInput,
} from "../domain/validation";

export const courseSaveIntents = [
  "save",
  "publish",
  "unpublish",
  "archive",
  "restore",
] as const;
export type CourseSaveIntent = (typeof courseSaveIntents)[number];

export function nextCourseStatus(
  currentStatus: PublicationStatus | undefined,
  intent: CourseSaveIntent,
): PublicationStatus {
  if (intent === "publish") return "PUBLISHED";
  if (intent === "archive") return "ARCHIVED";
  if (intent === "unpublish" || intent === "restore") return "DRAFT";
  return currentStatus ?? "DRAFT";
}

function courseData(input: CourseInput) {
  return {
    categoryId: input.categoryId,
    title: input.title,
    slug: input.slug,
    shortDescription: input.shortDescription,
    fullDescription: input.fullDescription,
    goal: input.goal,
    audience: input.audience,
    suitableAgeText: input.suitableAgeText,
    language: input.language,
    level: input.level,
    durationText: input.durationText,
    sessionCount: input.sessionCount,
    capacity: input.capacity,
    pricingType: input.pricingType,
    priceMinor: input.priceMinor ? BigInt(input.priceMinor) : null,
    discountPriceMinor: input.discountPriceMinor
      ? BigInt(input.discountPriceMinor)
      : null,
    currency: input.currency || null,
    registrationStatus: input.registrationStatus,
    registrationInstructions: input.registrationInstructions,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    featured: input.featured,
    coverMediaId: input.coverMediaId || null,
  } satisfies Prisma.CourseUncheckedUpdateInput;
}

async function validateRelations(
  tx: Prisma.TransactionClient,
  input: CourseInput,
  targetStatus: PublicationStatus,
) {
  const publishing = targetStatus === "PUBLISHED";
  const category = await tx.courseCategory.findUnique({
    where: { id: input.categoryId },
    select: { status: true },
  });
  if (!category || category.status === "ARCHIVED")
    throw new CourseFieldError({
      categoryId: "دسته‌بندی انتخاب‌شده دیگر قابل استفاده نیست.",
    });
  if (publishing && category.status !== "PUBLISHED")
    throw new CourseFieldError({
      categoryId: "برای انتشار دوره، ابتدا دسته‌بندی را منتشر کنید.",
    });

  if (input.instructorIds.length) {
    const eligible = await tx.instructor.count({
      where: {
        id: { in: input.instructorIds },
        status: publishing ? "PUBLISHED" : { not: "ARCHIVED" },
      },
    });
    if (eligible !== input.instructorIds.length)
      throw new CourseFieldError({
        instructorIds: publishing
          ? "همهٔ مدرس‌های انتخاب‌شده باید پیش از انتشار دوره منتشر شده باشند."
          : "یک مدرس انتخاب‌شده دیگر قابل استفاده نیست.",
      });
  }

  if (
    publishing &&
    input.modes.includes("IN_PERSON") &&
    input.schedules.some((schedule) => !schedule.branchId)
  )
    throw new CourseFieldError({
      schedules: "برای هر برنامهٔ حضوری یک شعبه انتخاب کنید.",
    });

  const branchIds = [
    ...new Set(
      input.schedules.flatMap((schedule) =>
        schedule.branchId ? [schedule.branchId] : [],
      ),
    ),
  ];
  if (branchIds.length) {
    const eligibleBranches = await tx.branch.count({
      where: {
        id: { in: branchIds },
        status: publishing ? "PUBLISHED" : { not: "ARCHIVED" },
      },
    });
    if (eligibleBranches !== branchIds.length)
      throw new CourseFieldError({
        schedules: publishing
          ? "همهٔ شعبه‌های برنامه باید پیش از انتشار دوره منتشر شده باشند."
          : "یک شعبهٔ انتخاب‌شده دیگر قابل استفاده نیست.",
      });
  }

  if (input.coverMediaId) {
    const media = await tx.mediaAsset.findUnique({
      where: { id: input.coverMediaId },
      select: { status: true, altText: true, isDecorative: true },
    });
    if (!media || media.status === "ARCHIVED")
      throw new CourseFieldError({
        coverMediaId: "تصویر کاور انتخاب‌شده دیگر در دسترس نیست.",
      });
    if (
      publishing &&
      (media.status !== "READY" || (!media.isDecorative && !media.altText))
    )
      throw new CourseFieldError({
        coverMediaId:
          "برای انتشار، تصویر کاور باید آماده و دارای متن جایگزین باشد.",
      });
  }

  if (input.galleryMediaIds.length) {
    const gallery = await tx.mediaAsset.findMany({
      where: { id: { in: input.galleryMediaIds } },
      select: { status: true, altText: true, isDecorative: true },
    });
    if (
      gallery.length !== input.galleryMediaIds.length ||
      gallery.some((media) => media.status === "ARCHIVED")
    )
      throw new CourseFieldError({
        galleryMediaIds: "یک تصویر گالری انتخاب‌شده دیگر در دسترس نیست.",
      });
    if (
      publishing &&
      gallery.some(
        (media) =>
          media.status !== "READY" || (!media.isDecorative && !media.altText),
      )
    )
      throw new CourseFieldError({
        galleryMediaIds:
          "برای انتشار، همهٔ تصاویر گالری باید آماده و دارای متن جایگزین باشند.",
      });
  }
}

function auditData(
  actorUserId: string,
  requestId: string,
  action: string,
  entityId: string,
) {
  return {
    actorUserId,
    requestId,
    action,
    entityType: "Course",
    entityId,
    metadata: { fields: ["content", "relations", "status"] },
  };
}

export type PersistCourseInput = {
  id?: string;
  expectedUpdatedAt?: string;
  intent: CourseSaveIntent;
  input: CourseInput;
  actorUserId: string;
  requestId: string;
};

export async function persistCourse(
  prisma: PrismaClient,
  command: PersistCourseInput,
) {
  return prisma.$transaction(async (tx) => {
    const current = command.id
      ? await tx.course.findUnique({
          where: { id: command.id },
          select: {
            id: true,
            slug: true,
            status: true,
            publishedAt: true,
            archivedAt: true,
            updatedAt: true,
          },
        })
      : null;
    if (command.id && !current)
      throw new NotFoundError("دوره پیدا نشد یا قبلاً حذف شده است.");
    if (
      current &&
      command.expectedUpdatedAt &&
      current.updatedAt.toISOString() !== command.expectedUpdatedAt
    )
      throw new ConflictError(
        "این دوره پس از بازشدن فرم تغییر کرده است. صفحه را تازه‌سازی و دوباره بررسی کنید.",
      );

    const targetStatus = nextCourseStatus(current?.status, command.intent);
    if (targetStatus === "PUBLISHED") {
      const publicationErrors = coursePublicationFieldErrors(command.input);
      if (Object.keys(publicationErrors).length)
        throw new CourseFieldError(
          publicationErrors,
          "برای انتشار دوره، موارد مشخص‌شده را تکمیل کنید.",
        );
    }
    await validateRelations(tx, command.input, targetStatus);

    const now = new Date();
    const data = {
      ...courseData(command.input),
      status: targetStatus,
      publishedAt:
        targetStatus === "PUBLISHED" ? (current?.publishedAt ?? now) : null,
      archivedAt:
        targetStatus === "ARCHIVED" ? (current?.archivedAt ?? now) : null,
    } satisfies Prisma.CourseUncheckedUpdateInput;
    const course = current
      ? await tx.course.update({ where: { id: current.id }, data })
      : await tx.course.create({ data });

    await Promise.all([
      tx.courseModeAssignment.deleteMany({ where: { courseId: course.id } }),
      tx.courseBook.deleteMany({ where: { courseId: course.id } }),
      tx.coursePrerequisite.deleteMany({ where: { courseId: course.id } }),
      tx.courseOutcome.deleteMany({ where: { courseId: course.id } }),
      tx.courseSyllabusItem.deleteMany({ where: { courseId: course.id } }),
      tx.courseInstructor.deleteMany({ where: { courseId: course.id } }),
      tx.courseSchedule.deleteMany({ where: { courseId: course.id } }),
      tx.courseGalleryItem.deleteMany({ where: { courseId: course.id } }),
    ]);
    await Promise.all([
      tx.courseModeAssignment.createMany({
        data: command.input.modes.map((mode) => ({
          courseId: course.id,
          mode,
        })),
      }),
      tx.courseBook.createMany({
        data: command.input.books.map((title, sortOrder) => ({
          courseId: course.id,
          title,
          sortOrder,
        })),
      }),
      tx.coursePrerequisite.createMany({
        data: command.input.prerequisites.map((text, sortOrder) => ({
          courseId: course.id,
          text,
          sortOrder,
        })),
      }),
      tx.courseOutcome.createMany({
        data: command.input.outcomes.map((text, sortOrder) => ({
          courseId: course.id,
          text,
          sortOrder,
        })),
      }),
      tx.courseSyllabusItem.createMany({
        data: command.input.syllabus.map((title, sortOrder) => ({
          courseId: course.id,
          title,
          sortOrder,
        })),
      }),
      tx.courseInstructor.createMany({
        data: command.input.instructorIds.map((instructorId, sortOrder) => ({
          courseId: course.id,
          instructorId,
          sortOrder,
          isLead: sortOrder === 0,
        })),
      }),
      tx.courseSchedule.createMany({
        data: command.input.schedules.map((schedule) => ({
          ...schedule,
          courseId: course.id,
          status: targetStatus === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
          timezone: "Asia/Tehran",
        })),
      }),
      tx.courseGalleryItem.createMany({
        data: command.input.galleryMediaIds.map((mediaId, sortOrder) => ({
          courseId: course.id,
          mediaId,
          sortOrder,
        })),
      }),
    ]);

    const action = current
      ? `catalog.course_${command.intent === "save" ? "edited" : command.intent}`
      : "catalog.course_created";
    await tx.auditLog.create({
      data: auditData(
        command.actorUserId,
        command.requestId,
        action,
        course.id,
      ),
    });
    return {
      course,
      previousSlug: current?.slug,
      status: targetStatus,
    };
  });
}
