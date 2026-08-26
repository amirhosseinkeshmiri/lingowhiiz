"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { AppError, ValidationError } from "@/server/errors/app-error";
import { createLogger } from "@/server/logging/logger";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

import {
  branchInputSchema,
  CourseScheduleParseError,
  courseInputSchema,
  instructorInputSchema,
  lines,
  parseScheduleLines,
  validateBranchPublication,
  validateInstructorPublication,
} from "../domain/validation";
import {
  CourseFieldError,
  courseFieldFailure,
  courseValidationFailure,
} from "../domain/course-errors";
import { instructorValidationFailure } from "../domain/instructor-errors";
import {
  courseSaveIntents,
  persistCourse,
  type CourseSaveIntent,
} from "./course-service";

export type CatalogActionState = {
  ok: boolean;
  message: string;
  redirectTo?: string;
  fieldErrors?: Record<string, string>;
  savedStatus?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  savedUpdatedAt?: string;
};
const initialFailure = (message: string): CatalogActionState => ({
  ok: false,
  message,
});
const logger = createLogger();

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
  const scheduleStarts = form.getAll("scheduleStartDate").map(String);
  const scheduleLines = scheduleStarts.length
    ? scheduleStarts
        .map((startDate, index) =>
          [
            startDate,
            String(form.getAll("scheduleEndDate")[index] ?? ""),
            String(form.getAll("scheduleDayOfWeek")[index] ?? ""),
            String(form.getAll("scheduleStartTime")[index] ?? ""),
            String(form.getAll("scheduleEndTime")[index] ?? ""),
            String(form.getAll("scheduleBranchId")[index] ?? ""),
          ].join(" | "),
        )
        .filter((line) => line.replace(/[|\s]/g, ""))
        .join("\n")
    : form.get("schedules");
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
    schedules: parseScheduleLines(scheduleLines),
  });
}

function courseSuccessMessage(
  intent: CourseSaveIntent,
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED",
  creating: boolean,
) {
  if (intent === "publish") return "دوره با موفقیت منتشر شد.";
  if (intent === "unpublish")
    return "انتشار دوره لغو شد و دوره به پیش‌نویس منتقل شد.";
  if (intent === "archive") return "دوره با موفقیت آرشیو شد.";
  if (intent === "restore") return "دوره به پیش‌نویس بازگردانده شد.";
  if (status === "PUBLISHED") return "تغییرات دوره منتشرشده ذخیره شد.";
  return creating
    ? "پیش‌نویس دوره ذخیره شد."
    : "تغییرات پیش‌نویس دوره ذخیره شد.";
}

function isExpectedCourseError(error: unknown) {
  return (
    error instanceof z.ZodError ||
    error instanceof CourseScheduleParseError ||
    error instanceof CourseFieldError ||
    error instanceof AppError ||
    (error instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2002", "P2003", "P2025"].includes(error.code))
  );
}

function courseActionFailure(
  error: unknown,
  requestId: string | undefined,
): CatalogActionState {
  if (error instanceof z.ZodError) return courseValidationFailure(error);
  if (error instanceof CourseScheduleParseError)
    return courseFieldFailure({ schedules: error.message });
  if (error instanceof CourseFieldError)
    return courseFieldFailure(error.fieldErrors, error.message);
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  )
    return courseFieldFailure(
      {
        slug: "این آدرس قبلاً برای دوره دیگری استفاده شده است. یک آدرس متفاوت انتخاب کنید.",
      },
      "ذخیره دوره انجام نشد. نامک دوره تکراری است.",
    );
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2003"
  )
    return initialFailure(
      "یکی از دسته‌بندی‌ها، مدرس‌ها، شعبه‌ها یا رسانه‌های انتخاب‌شده دیگر در دسترس نیست. صفحه را تازه‌سازی و دوباره بررسی کنید.",
    );
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  )
    return initialFailure("دوره پیدا نشد یا قبلاً حذف شده است.");
  if (error instanceof AppError)
    return initialFailure(actionErrorMessage(error, "ذخیره دوره انجام نشد."));
  return initialFailure(
    requestId
      ? `ذخیره دوره به دلیل یک خطای غیرمنتظره انجام نشد. شناسه پیگیری: ${requestId}`
      : "ذخیره دوره به دلیل یک خطای غیرمنتظره انجام نشد.",
  );
}

export async function saveCourseAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  let requestId: string | undefined;
  let actorUserId: string | undefined;
  let courseId = String(form.get("id") ?? "");
  let action = String(form.get("intent") ?? "save");
  let validationStage = "request";
  try {
    const idResult = z
      .union([z.literal(""), z.string().uuid()])
      .safeParse(courseId);
    if (!idResult.success)
      return initialFailure("شناسه دوره معتبر نیست. صفحه را تازه‌سازی کنید.");
    courseId = idResult.data;
    const intentResult = z.enum(courseSaveIntents).safeParse(action);
    if (!intentResult.success)
      return initialFailure("عملیات درخواستی دوره معتبر نیست.");
    const intent = intentResult.data;
    action = intent;
    const permission = courseId ? "courses.edit" : "courses.create";
    const actor = await requireAdminRoutePermission(permission);
    actorUserId = actor.userId;
    if (["publish", "unpublish", "archive", "restore"].includes(intent))
      await requireAdminRoutePermission("courses.publish");
    ({ requestId } = await requestContext());
    validationStage = "form";
    const input = parseCourseForm(form);
    const expectedUpdatedAtResult = z
      .union([z.literal(""), z.string().datetime()])
      .safeParse(String(form.get("updatedAt") ?? ""));
    if (!expectedUpdatedAtResult.success)
      return initialFailure("نسخه فرم معتبر نیست. صفحه را تازه‌سازی کنید.");
    validationStage = "persistence";
    const saved = await persistCourse(getPrisma(), {
      ...(courseId ? { id: courseId } : {}),
      ...(expectedUpdatedAtResult.data
        ? { expectedUpdatedAt: expectedUpdatedAtResult.data }
        : {}),
      intent,
      input,
      actorUserId: actor.userId,
      requestId,
    });
    revalidatePath("/courses");
    revalidatePath("/online-courses");
    revalidatePath("/in-person-courses");
    revalidatePath("/admin/courses");
    revalidatePath(`/courses/${saved.course.slug}`);
    if (saved.previousSlug && saved.previousSlug !== saved.course.slug)
      revalidatePath(`/courses/${saved.previousSlug}`);
    const message = courseSuccessMessage(intent, saved.status, !courseId);
    return {
      ok: true,
      message,
      savedStatus: saved.status,
      ...(!courseId
        ? {
            redirectTo: `/admin/courses/${saved.course.id}/edit?saved=${saved.status.toLowerCase()}`,
          }
        : {}),
    };
  } catch (error) {
    logger[isExpectedCourseError(error) ? "warn" : "error"](
      "catalog_course_save_failed",
      {
        requestId,
        courseId: courseId || undefined,
        action,
        actorUserId,
        validationStage,
        errorCode:
          error instanceof Prisma.PrismaClientKnownRequestError
            ? error.code
            : error instanceof AppError
              ? error.code
              : error instanceof z.ZodError
                ? "ZOD_VALIDATION"
                : error instanceof CourseScheduleParseError
                  ? "SCHEDULE_VALIDATION"
                  : "UNEXPECTED",
      },
    );
    return courseActionFailure(error, requestId);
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
