import "server-only";

import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient, PublicationStatus } from "@prisma/client";

import { ConflictError, NotFoundError } from "@/server/errors/app-error";

import { CourseFieldError } from "../domain/course-errors";
import type { CourseDescriptionDocument } from "../domain/course-rich-text";
import {
  findOverlappingPlacementRange,
  normalizeCourseSlug,
  type SimplifiedCourseInput,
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

function plainDescription(document: CourseDescriptionDocument) {
  return document.blocks
    .flatMap((block) => ("text" in block ? [block.text] : block.items))
    .join("\n")
    .slice(0, 10_000);
}

async function uniqueCourseSlug(
  tx: Prisma.TransactionClient,
  title: string,
  currentId?: string,
) {
  const base = normalizeCourseSlug(title) || "course";
  const existing = await tx.course.findFirst({
    where: { slug: base, ...(currentId ? { id: { not: currentId } } : {}) },
    select: { id: true },
  });
  return existing ? `${base}-${randomUUID().slice(0, 8)}` : base;
}

async function validateBookImage(
  tx: Prisma.TransactionClient,
  mediaId: string,
  publishing: boolean,
) {
  const media = await tx.mediaAsset.findUnique({
    where: { id: mediaId },
    select: {
      status: true,
      mimeType: true,
      altText: true,
      isDecorative: true,
    },
  });
  if (
    !media ||
    media.status === "ARCHIVED" ||
    !media.mimeType.startsWith("image/")
  )
    throw new CourseFieldError({
      coverMediaId: "تصویر کتاب انتخاب‌شده معتبر یا در دسترس نیست.",
    });
  if (
    publishing &&
    (media.status !== "READY" || (!media.isDecorative && !media.altText))
  )
    throw new CourseFieldError({
      coverMediaId:
        "برای انتشار، تصویر کتاب باید آماده و دارای متن جایگزین باشد.",
    });
}

async function validateRangeOverlap(
  tx: Prisma.TransactionClient,
  courseId: string | undefined,
  input: SimplifiedCourseInput,
) {
  if (!courseId) return;
  const scopes = await tx.placementTest.findMany({
    where: {
      OR: [
        {
          levelRules: {
            some: { recommendations: { some: { courseId } } },
          },
        },
        {
          publishedVersion: {
            levelRules: {
              some: { recommendations: { some: { courseId } } },
            },
          },
        },
      ],
    },
    select: { id: true },
  });
  if (!scopes.length) return;
  const scopeIds = scopes.map(({ id }) => id);
  const others = await tx.course.findMany({
    where: {
      id: { not: courseId },
      placementScoreMin: { not: null },
      placementScoreMax: { not: null },
      OR: [
        {
          placementRecommendations: {
            some: { levelRule: { testId: { in: scopeIds } } },
          },
        },
        {
          placementVersionRecommendations: {
            some: {
              levelRule: {
                version: {
                  activeForTest: { id: { in: scopeIds } },
                },
              },
            },
          },
        },
      ],
    },
    select: {
      id: true,
      title: true,
      placementScoreMin: true,
      placementScoreMax: true,
    },
  });
  const conflict = findOverlappingPlacementRange(
    {
      id: courseId,
      title: input.title,
      minimum: input.placementScoreMin,
      maximum: input.placementScoreMax,
    },
    others.flatMap((course) =>
      course.placementScoreMin === null || course.placementScoreMax === null
        ? []
        : [
            {
              id: course.id,
              title: course.title,
              minimum: course.placementScoreMin,
              maximum: course.placementScoreMax,
            },
          ],
    ),
  );
  if (conflict)
    throw new CourseFieldError({
      placementScoreMin: `بازه واردشده با دوره «${conflict.title}» (${conflict.minimum} تا ${conflict.maximum}) هم‌پوشانی دارد.`,
      placementScoreMax: "برای هر امتیاز فقط یک دوره می‌تواند پیشنهاد شود.",
    });
}

export type PersistCourseInput = {
  id?: string;
  expectedUpdatedAt?: string;
  intent: CourseSaveIntent;
  input: SimplifiedCourseInput;
  actorUserId: string;
  requestId: string;
};

export async function persistCourse(
  prisma: PrismaClient,
  command: PersistCourseInput,
) {
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('course-placement-ranges'))`;
      const current = command.id
        ? await tx.course.findUnique({
            where: { id: command.id },
            select: {
              id: true,
              slug: true,
              categoryId: true,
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
      await validateBookImage(
        tx,
        command.input.coverMediaId,
        targetStatus === "PUBLISHED",
      );
      await validateRangeOverlap(tx, current?.id, command.input);
      const categoryId =
        current?.categoryId ??
        (
          await tx.courseCategory.findFirst({
            where: { status: { not: "ARCHIVED" } },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: { id: true },
          })
        )?.id;
      if (!categoryId)
        throw new CourseFieldError(
          {},
          "برای ساخت دوره باید دست‌کم یک دسته‌بندی فعال در سامانه وجود داشته باشد.",
        );
      const now = new Date();
      const description = plainDescription(command.input.descriptionDocument);
      const data = {
        categoryId,
        title: command.input.title,
        slug:
          current?.slug ?? (await uniqueCourseSlug(tx, command.input.title)),
        coverMediaId: command.input.coverMediaId,
        descriptionDocument: command.input.descriptionDocument,
        fullDescription: description,
        shortDescription: description.slice(0, 420),
        placementScoreMin: command.input.placementScoreMin,
        placementScoreMax: command.input.placementScoreMax,
        priceRial: BigInt(command.input.priceRial),
        pricingType: "FIXED" as const,
        status: targetStatus,
        publishedAt:
          targetStatus === "PUBLISHED" ? (current?.publishedAt ?? now) : null,
        archivedAt:
          targetStatus === "ARCHIVED" ? (current?.archivedAt ?? now) : null,
      } satisfies Prisma.CourseUncheckedCreateInput;
      const course = current
        ? await tx.course.update({ where: { id: current.id }, data })
        : await tx.course.create({ data });
      await tx.auditLog.create({
        data: {
          actorUserId: command.actorUserId,
          requestId: command.requestId,
          action: current
            ? `catalog.course_${command.intent === "save" ? "edited" : command.intent}`
            : "catalog.course_created",
          entityType: "Course",
          entityId: course.id,
          metadata: {
            fields: [
              "title",
              "coverMediaId",
              "descriptionDocument",
              "placementScoreRange",
              "priceRial",
              "status",
            ],
          },
        },
      });
      return {
        course,
        previousSlug: current?.slug,
        status: targetStatus,
      };
    },
    { isolationLevel: "Serializable", maxWait: 5_000, timeout: 15_000 },
  );
}
