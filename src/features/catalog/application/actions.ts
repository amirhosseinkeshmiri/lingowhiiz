"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { ValidationError } from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

import {
  branchInputSchema,
  courseInputSchema,
  instructorInputSchema,
  lines,
  parseScheduleLines,
  validateBranchPublication,
  validateCoursePublication,
  validateInstructorPublication,
} from "../domain/validation";
import { instructorValidationFailure } from "../domain/instructor-errors";

export type CatalogActionState = {
  ok: boolean;
  message: string;
  redirectTo?: string;
  fieldErrors?: Record<string, string>;
};
const initialFailure = (message: string): CatalogActionState => ({
  ok: false,
  message,
});

function instructorFailure(error: unknown): CatalogActionState {
  if (error instanceof z.ZodError) return instructorValidationFailure(error);
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  )
    return {
      ok: false,
      message: "فیلدهای مشخص‌شده را اصلاح کنید.",
      fieldErrors: { slug: "این نامک قبلاً استفاده شده است." },
    };
  return initialFailure(actionErrorMessage(error, "ذخیره مدرس انجام نشد."));
}

async function requestContext() {
  const incoming = await headers();
  assertSameOriginHeaders(incoming);
  return { requestId: resolveRequestId(incoming.get("x-request-id")) };
}

function booleanValue(form: FormData, key: string) {
  return form.get(key) === "on" || form.get(key) === "true";
}

function auditData(
  actorUserId: string,
  requestId: string,
  action: string,
  entityType: string,
  entityId: string,
  fields: readonly string[],
) {
  return {
    actorUserId,
    requestId,
    action,
    entityType,
    entityId,
    metadata: { fields: [...fields].slice(0, 30) },
  };
}

function parseCourseForm(form: FormData) {
  return courseInputSchema.parse({
    title: form.get("title"),
    slug: form.get("slug"),
    categoryId: form.get("categoryId"),
    shortDescription: form.get("shortDescription"),
    fullDescription: form.get("fullDescription"),
    goal: form.get("goal"),
    audience: form.get("audience"),
    suitableAgeText: form.get("suitableAgeText"),
    language: form.get("language"),
    level: form.get("level"),
    durationText: form.get("durationText"),
    sessionCount: form.get("sessionCount"),
    capacity: form.get("capacity"),
    pricingType: form.get("pricingType"),
    priceMinor: form.get("priceMinor"),
    discountPriceMinor: form.get("discountPriceMinor"),
    currency: form.get("currency"),
    registrationStatus: form.get("registrationStatus"),
    registrationInstructions: form.get("registrationInstructions"),
    seoTitle: form.get("seoTitle"),
    seoDescription: form.get("seoDescription"),
    featured: booleanValue(form, "featured"),
    modes: form.getAll("modes").map(String),
    books: lines(form.get("books")),
    prerequisites: lines(form.get("prerequisites")),
    outcomes: lines(form.get("outcomes")),
    syllabus: lines(form.get("syllabus")),
    instructorIds: form.getAll("instructorIds").map(String).filter(Boolean),
    coverMediaId: String(form.get("coverMediaId") ?? ""),
    galleryMediaIds: form.getAll("galleryMediaIds").map(String).filter(Boolean),
    schedules: parseScheduleLines(form.get("schedules")),
  });
}

function courseData(input: ReturnType<typeof parseCourseForm>) {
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
  };
}

export async function saveCourseAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const id = String(form.get("id") ?? "");
    const intent = String(form.get("intent") ?? "save");
    const permission = id ? "courses.edit" : "courses.create";
    const actor = await requireAdminRoutePermission(permission);
    if (["publish", "unpublish", "archive", "restore"].includes(intent))
      await requireAdminRoutePermission("courses.publish");
    const { requestId } = await requestContext();
    const input = parseCourseForm(form);
    if (intent === "publish") {
      const missing = validateCoursePublication(input);
      if (missing.length)
        return initialFailure(`برای انتشار تکمیل کنید: ${missing.join("، ")}`);
    }
    const targetStatus =
      intent === "publish"
        ? "PUBLISHED"
        : intent === "archive"
          ? "ARCHIVED"
          : "DRAFT";
    const prisma = getPrisma();
    const saved = await prisma.$transaction(async (tx) => {
      if (input.instructorIds.length) {
        const eligible = await tx.instructor.count({
          where: {
            id: { in: input.instructorIds },
            status: intent === "publish" ? "PUBLISHED" : { not: "ARCHIVED" },
          },
        });
        if (eligible !== input.instructorIds.length)
          throw new ValidationError(
            "مدرس انتخاب‌شده برای این وضعیت قابل استفاده نیست.",
          );
      }
      if (intent === "publish") {
        const category = await tx.courseCategory.findUnique({
          where: { id: input.categoryId },
          select: { status: true },
        });
        if (category?.status !== "PUBLISHED")
          throw new ValidationError("دسته‌بندی دوره باید ابتدا منتشر شود.");
        if (
          input.modes.includes("IN_PERSON") &&
          input.schedules.some((schedule) => !schedule.branchId)
        )
          throw new ValidationError("برنامه حضوری باید شعبه داشته باشد.");
        const branchIds = input.schedules.flatMap((schedule) =>
          schedule.branchId ? [schedule.branchId] : [],
        );
        if (branchIds.length) {
          const publishedBranches = await tx.branch.count({
            where: { id: { in: branchIds }, status: "PUBLISHED" },
          });
          if (publishedBranches !== new Set(branchIds).size)
            throw new ValidationError("شعبه برنامه باید منتشرشده باشد.");
        }
      }
      if (input.coverMediaId) {
        const media = await tx.mediaAsset.findUnique({
          where: { id: input.coverMediaId },
          select: { status: true, altText: true, isDecorative: true },
        });
        if (
          !media ||
          (intent === "publish" &&
            (media.status !== "READY" ||
              (!media.isDecorative && !media.altText)))
        )
          throw new ValidationError("رسانهٔ کاور برای انتشار آماده نیست.");
      }
      if (input.galleryMediaIds.length) {
        const readyGallery = await tx.mediaAsset.count({
          where: {
            id: { in: input.galleryMediaIds },
            status: "READY",
            OR: [{ isDecorative: true }, { altText: { not: null } }],
          },
        });
        if (
          intent === "publish" &&
          readyGallery !== new Set(input.galleryMediaIds).size
        )
          throw new ValidationError(
            "همه تصاویر گالری باید متن جایگزین معتبر داشته باشند.",
          );
      }
      const data = {
        ...courseData(input),
        status: targetStatus as "DRAFT" | "PUBLISHED" | "ARCHIVED",
        publishedAt: targetStatus === "PUBLISHED" ? new Date() : null,
        archivedAt: targetStatus === "ARCHIVED" ? new Date() : null,
      };
      const course = id
        ? await tx.course.update({ where: { id }, data })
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
          data: input.modes.map((mode) => ({ courseId: course.id, mode })),
        }),
        tx.courseBook.createMany({
          data: input.books.map((title, sortOrder) => ({
            courseId: course.id,
            title,
            sortOrder,
          })),
        }),
        tx.coursePrerequisite.createMany({
          data: input.prerequisites.map((text, sortOrder) => ({
            courseId: course.id,
            text,
            sortOrder,
          })),
        }),
        tx.courseOutcome.createMany({
          data: input.outcomes.map((text, sortOrder) => ({
            courseId: course.id,
            text,
            sortOrder,
          })),
        }),
        tx.courseSyllabusItem.createMany({
          data: input.syllabus.map((title, sortOrder) => ({
            courseId: course.id,
            title,
            sortOrder,
          })),
        }),
        tx.courseInstructor.createMany({
          data: input.instructorIds.map((instructorId, sortOrder) => ({
            courseId: course.id,
            instructorId,
            sortOrder,
            isLead: sortOrder === 0,
          })),
        }),
        tx.courseSchedule.createMany({
          data: input.schedules.map((schedule) => ({
            ...schedule,
            courseId: course.id,
            status: targetStatus === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
            timezone: "Asia/Tehran",
          })),
        }),
        tx.courseGalleryItem.createMany({
          data: input.galleryMediaIds.map((mediaId, sortOrder) => ({
            courseId: course.id,
            mediaId,
            sortOrder,
          })),
        }),
      ]);
      const action = id
        ? `catalog.course_${intent === "save" ? "edited" : intent}`
        : "catalog.course_created";
      await tx.auditLog.create({
        data: auditData(actor.userId, requestId, action, "Course", course.id, [
          "content",
          "relations",
          "status",
        ]),
      });
      return course;
    });
    revalidatePath("/courses");
    revalidatePath("/online-courses");
    revalidatePath("/in-person-courses");
    revalidatePath(`/courses/${saved.slug}`);
    return {
      ok: true,
      message: "دوره با موفقیت ذخیره شد.",
      redirectTo: `/admin/courses/${saved.id}/edit`,
    };
  } catch (error) {
    return initialFailure(actionErrorMessage(error, "ذخیره دوره انجام نشد."));
  }
}

export async function saveInstructorAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const id = String(form.get("id") ?? "");
    const intent = String(form.get("intent") ?? "save");
    const actor = await requireAdminRoutePermission(
      id ? "instructors.edit" : "instructors.create",
    );
    if (["publish", "archive", "unpublish", "restore"].includes(intent))
      await requireAdminRoutePermission("instructors.publish");
    const { requestId } = await requestContext();
    const input = instructorInputSchema.parse({
      firstName: form.get("firstName"),
      lastName: form.get("lastName"),
      displayName: form.get("displayName"),
      slug: form.get("slug"),
      shortBio: form.get("shortBio"),
      biography: form.get("biography"),
      experienceSummary: form.get("experienceSummary"),
      yearsOfExperience: form.get("yearsOfExperience"),
      seoTitle: form.get("seoTitle"),
      seoDescription: form.get("seoDescription"),
      expertise: lines(form.get("expertise")),
      certificates: lines(form.get("certificates")),
      profileMediaId: String(form.get("profileMediaId") ?? ""),
    });
    if (intent === "publish") {
      const missing = validateInstructorPublication(input);
      if (missing.length)
        return initialFailure(`برای انتشار تکمیل کنید: ${missing.join("، ")}`);
    }
    const status =
      intent === "publish"
        ? "PUBLISHED"
        : intent === "archive"
          ? "ARCHIVED"
          : "DRAFT";
    const saved = await getPrisma().$transaction(async (tx) => {
      if (input.profileMediaId && intent === "publish") {
        const media = await tx.mediaAsset.findUnique({
          where: { id: input.profileMediaId },
          select: { status: true, altText: true, isDecorative: true },
        });
        if (
          !media ||
          media.status !== "READY" ||
          (!media.isDecorative && !media.altText)
        )
          throw new ValidationError("تصویر پروفایل برای انتشار آماده نیست.");
      }
      const data = {
        firstName: input.firstName,
        lastName: input.lastName,
        displayName: input.displayName,
        slug: input.slug,
        shortBio: input.shortBio,
        biography: input.biography,
        experienceSummary: input.experienceSummary,
        yearsOfExperience: input.yearsOfExperience,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
        profileMediaId: input.profileMediaId || null,
        status: status as "DRAFT" | "PUBLISHED" | "ARCHIVED",
        publishedAt: status === "PUBLISHED" ? new Date() : null,
        archivedAt: status === "ARCHIVED" ? new Date() : null,
      };
      const instructor = id
        ? await tx.instructor.update({ where: { id }, data })
        : await tx.instructor.create({ data });
      await tx.instructorExpertise.deleteMany({
        where: { instructorId: instructor.id },
      });
      await tx.instructorCertificate.deleteMany({
        where: { instructorId: instructor.id },
      });
      await tx.instructorExpertise.createMany({
        data: input.expertise.map((title, sortOrder) => ({
          instructorId: instructor.id,
          title,
          sortOrder,
        })),
      });
      await tx.instructorCertificate.createMany({
        data: input.certificates.map((title, sortOrder) => ({
          instructorId: instructor.id,
          title,
          sortOrder,
          isPublic: status === "PUBLISHED",
        })),
      });
      await tx.auditLog.create({
        data: auditData(
          actor.userId,
          requestId,
          id
            ? `catalog.instructor_${intent === "save" ? "edited" : intent}`
            : "catalog.instructor_created",
          "Instructor",
          instructor.id,
          ["profile", "expertise", "certificates", "status"],
        ),
      });
      return instructor;
    });
    revalidatePath("/instructors");
    revalidatePath(`/instructors/${saved.slug}`);
    revalidatePath("/courses");
    return {
      ok: true,
      message: "پروفایل مدرس ذخیره شد.",
      redirectTo: `/admin/instructors/${saved.id}/edit`,
    };
  } catch (error) {
    return instructorFailure(error);
  }
}

export async function saveBranchAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const id = String(form.get("id"));
    const intent = String(form.get("intent") ?? "save");
    const actor = await requireAdminRoutePermission("branches.edit");
    if (["publish", "archive", "unpublish"].includes(intent))
      await requireAdminRoutePermission("branches.publish");
    const { requestId } = await requestContext();
    const input = branchInputSchema.parse({
      title: form.get("title"),
      slug: form.get("slug"),
      shortDescription: form.get("shortDescription"),
      fullDescription: form.get("fullDescription"),
      address: form.get("address"),
      phone: form.get("phone"),
      email: form.get("email"),
      latitude: form.get("latitude"),
      longitude: form.get("longitude"),
      mapUrl: form.get("mapUrl"),
      businessHours: form.get("businessHours"),
      seoTitle: form.get("seoTitle"),
      seoDescription: form.get("seoDescription"),
      coverMediaId: String(form.get("coverMediaId") ?? ""),
    });
    if (intent === "publish") {
      const missing = validateBranchPublication(input);
      if (missing.length)
        return initialFailure(`برای انتشار تکمیل کنید: ${missing.join("، ")}`);
    }
    const status =
      intent === "publish"
        ? "PUBLISHED"
        : intent === "archive"
          ? "ARCHIVED"
          : "DRAFT";
    const branch = await getPrisma().$transaction(async (tx) => {
      if (input.coverMediaId && intent === "publish") {
        const media = await tx.mediaAsset.findUnique({
          where: { id: input.coverMediaId },
          select: { status: true, altText: true, isDecorative: true },
        });
        if (
          !media ||
          media.status !== "READY" ||
          (!media.isDecorative && !media.altText)
        )
          throw new ValidationError("تصویر شعبه برای انتشار آماده نیست.");
      }
      const saved = await tx.branch.update({
        where: { id },
        data: {
          ...input,
          coverMediaId: input.coverMediaId || null,
          status,
          publishedAt: status === "PUBLISHED" ? new Date() : null,
          archivedAt: status === "ARCHIVED" ? new Date() : null,
        },
      });
      await tx.auditLog.create({
        data: auditData(
          actor.userId,
          requestId,
          `catalog.branch_${intent === "save" ? "edited" : intent}`,
          "Branch",
          saved.id,
          ["content", "contact", "status"],
        ),
      });
      return saved;
    });
    revalidatePath("/branches");
    return {
      ok: true,
      message: "اطلاعات شعبه ذخیره شد.",
      redirectTo: `/admin/branches/${branch.id}/edit`,
    };
  } catch (error) {
    return initialFailure(actionErrorMessage(error, "ذخیره شعبه انجام نشد."));
  }
}
