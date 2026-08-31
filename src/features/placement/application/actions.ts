"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import type { CatalogActionState } from "@/features/catalog/application/actions";
import { normalizeCourseSlug } from "@/features/catalog/domain/validation";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { ConflictError, ValidationError } from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

import {
  placementV2DraftInputSchema,
  placementV2InputSchema,
} from "../domain/validation";
import {
  placementFieldFailure,
  placementValidationFailure,
} from "../domain/field-errors";
import { publishPlacementTest } from "./publication";

const fail = (message: string): CatalogActionState => ({ ok: false, message });

async function context(
  permission: Parameters<typeof requireAdminRoutePermission>[0],
) {
  const actor = await requireAdminRoutePermission(permission);
  const incoming = await headers();
  assertSameOriginHeaders(incoming);
  return {
    actor,
    requestId: resolveRequestId(incoming.get("x-request-id")),
  };
}

function parseJson(value: FormDataEntryValue | null) {
  try {
    return JSON.parse(String(value ?? "[]")) as unknown;
  } catch {
    return null;
  }
}

function parseTest(form: FormData, publishing: boolean) {
  return (
    publishing ? placementV2InputSchema : placementV2DraftInputSchema
  ).parse({
    title: form.get("title"),
    maximumScore: form.get("maximumScore"),
    courses: parseJson(form.get("courses")),
    questions: parseJson(form.get("questions")),
  });
}

function duplicatePlacementFailure(
  error: Prisma.PrismaClientKnownRequestError,
) {
  const target = JSON.stringify(error.meta?.target ?? "");
  if (target.includes("slug"))
    return placementFieldFailure(
      { slug: "این نامک برای آزمون دیگری استفاده شده است." },
      "ذخیره آزمون انجام نشد. نامک آزمون تکراری است.",
    );
  if (target.includes("key"))
    return placementFieldFailure(
      { key: "این کلید پایدار برای آزمون دیگری استفاده شده است." },
      "ذخیره آزمون انجام نشد. کلید پایدار تکراری است.",
    );
  return placementFieldFailure(
    {
      key: "کلید پایدار باید یکتا باشد.",
      slug: "نامک باید یکتا باشد.",
    },
    "ذخیره آزمون انجام نشد. کلید پایدار یا نامک تکراری است.",
  );
}

function placementTestFailure(error: unknown): CatalogActionState {
  if (error instanceof z.ZodError) return placementValidationFailure(error);
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  )
    return duplicatePlacementFailure(error);
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2003"
  )
    return placementFieldFailure({
      courses: "یکی از دوره‌های انتخاب‌شده دیگر در دسترس نیست.",
    });
  if (error instanceof ConflictError)
    return fail(
      `${error.message} تغییرات محلی و نسخهٔ بازیابی شما حفظ شده است.`,
    );
  if (error instanceof ValidationError)
    return placementFieldFailure({ courses: error.message }, error.message);
  return fail(actionErrorMessage(error, "ذخیره آزمون انجام نشد."));
}

export async function savePlacementTestAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const id = String(form.get("id") ?? "");
    const intent = String(form.get("intent") ?? "save");
    if (!new Set(["save", "publish"]).has(intent))
      return fail("عملیات ذخیره آزمون معتبر نیست.");
    const expectedUpdatedAt = String(form.get("updatedAt") ?? "");
    if (
      !z
        .union([z.literal(""), z.string().datetime()])
        .safeParse(expectedUpdatedAt).success
    )
      return fail(
        "نسخه فرم معتبر نیست. صفحه را تازه‌سازی نکنید؛ اطلاعات بازیابی‌شده حفظ شده است.",
      );
    const { actor, requestId } = await context(
      id ? "placement_tests.edit" : "placement_tests.create",
    );
    if (intent === "publish")
      await requireAdminRoutePermission("placement_tests.publish");
    const input = parseTest(form, intent === "publish");
    const prisma = getPrisma();
    const saved = await prisma.$transaction(
      async (tx) => {
        const lockKey = id || `placement-v2:${input.title}`;
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`;
        const current = id
          ? await tx.placementTest.findUnique({
              where: { id },
              select: { updatedAt: true, slug: true, key: true, status: true },
            })
          : null;
        if (id && !current)
          throw new ConflictError("آزمون پیدا نشد یا حذف شده است.");
        if (
          current &&
          expectedUpdatedAt &&
          current.updatedAt.toISOString() !== expectedUpdatedAt
        )
          throw new ConflictError(
            "این آزمون پس از بازشدن فرم توسط شخص دیگری تغییر کرده است.",
          );
        if (current?.status === "ARCHIVED")
          throw new ConflictError("آزمون آرشیوشده قابل ویرایش نیست.");
        const selectedCourses = input.courses.filter(
          ({ courseId }) => courseId,
        );
        const selected = await tx.course.findMany({
          where: {
            id: { in: selectedCourses.map(({ courseId }) => courseId) },
          },
          select: { id: true },
        });
        if (selected.length !== selectedCourses.length)
          throw new ValidationError("یکی از دوره‌های انتخاب‌شده معتبر نیست.");
        const generated = normalizeCourseSlug(input.title) || "placement-test";
        const suffix = randomUUID().slice(0, 8);
        const data = {
          key: current?.key ?? `${generated}-${suffix}`.slice(0, 80),
          title: input.title,
          slug: current?.slug ?? `${generated}-${suffix}`.slice(0, 140),
          scoringMode: "NORMALIZED_CORRECT_COUNT" as const,
          maximumScore: input.maximumScore,
          instructions: "برای هر سؤال یک پاسخ انتخاب کنید.",
          randomizeQuestions: false,
          randomizeOptions: false,
          showProgress: true,
          allowPreviousNavigation: true,
          requireAuthentication: true,
          speakingReviewMode: false,
          writingReviewMode: false,
        };
        const test = id
          ? await tx.placementTest.update({ where: { id }, data })
          : await tx.placementTest.create({
              data: { id: randomUUID(), ...data },
            });
        await tx.placementTestCourse.deleteMany({
          where: { placementTestId: test.id },
        });
        if (selectedCourses.length)
          await tx.placementTestCourse.createMany({
            data: selectedCourses.map((course, sortOrder) => ({
              placementTestId: test.id,
              courseId: course.courseId,
              scoreMin: course.scoreMin,
              scoreMax: course.scoreMax,
              sortOrder,
            })),
          });
        await tx.placementQuestion.deleteMany({ where: { testId: test.id } });
        for (const [sortOrder, question] of input.questions.entries()) {
          await tx.placementQuestion.create({
            data: {
              testId: test.id,
              prompt: question.prompt,
              sortOrder,
              scoreWeight: 1,
              options: {
                create: question.options.map((content, optionIndex) => ({
                  label: String(optionIndex + 1),
                  content,
                  isCorrect: optionIndex === question.correctIndex,
                  sortOrder: optionIndex,
                })),
              },
            },
          });
        }
        await tx.auditLog.create({
          data: {
            actorUserId: actor.userId,
            requestId,
            action: id ? "placement.test_edited" : "placement.test_created",
            entityType: "PlacementTest",
            entityId: test.id,
            metadata: {
              fields: ["title", "maximumScore", "courseRanges", "questions"],
              courseCount: input.courses.length,
              questionCount: input.questions.length,
            },
          },
        });
        return test;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5_000,
        timeout: 15_000,
      },
    );
    revalidatePath("/admin/placement-tests");
    revalidatePath(`/admin/placement-tests/${saved.id}/edit`);
    if (intent === "publish") {
      try {
        const version = await publishPlacementTest(
          prisma,
          saved.id,
          actor.userId,
          requestId,
        );
        revalidatePath("/placement-test");
        return {
          ok: true,
          message: `تغییرات ذخیره و نسخه ${version.versionNumber} منتشر شد.`,
          savedStatus: "PUBLISHED",
          savedUpdatedAt: saved.updatedAt.toISOString(),
        };
      } catch (error) {
        const message = actionErrorMessage(error, "انتشار آزمون انجام نشد.");
        return {
          ok: false,
          message: `پیش‌نویس تغییرات ذخیره شد، اما انتشار انجام نشد. ${message}`,
          savedUpdatedAt: saved.updatedAt.toISOString(),
        };
      }
    }
    return {
      ok: true,
      message: "پیش‌نویس آزمون ذخیره شد.",
      redirectTo: `/admin/placement-tests/${saved.id}/edit`,
      savedUpdatedAt: saved.updatedAt.toISOString(),
    };
  } catch (error) {
    return placementTestFailure(error);
  }
}

export async function placementTestLifecycleAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const testId = String(form.get("testId"));
    const intent = String(form.get("intent"));
    const { actor, requestId } = await context("placement_tests.publish");
    if (intent === "publish") {
      const version = await publishPlacementTest(
        getPrisma(),
        testId,
        actor.userId,
        requestId,
      );
      revalidatePath("/placement-test");
      revalidatePath(`/admin/placement-tests/${testId}/edit`);
      return { ok: true, message: `نسخه ${version.versionNumber} منتشر شد.` };
    }
    if (!new Set(["unpublish", "archive", "restore"]).has(intent))
      throw new ValidationError("عملیات معتبر نیست.");
    const status =
      intent === "archive"
        ? "ARCHIVED"
        : intent === "unpublish"
          ? "INACTIVE"
          : "DRAFT";
    await getPrisma().$transaction(async (tx) => {
      await tx.placementTest.update({
        where: { id: testId },
        data: {
          status,
          archivedAt: status === "ARCHIVED" ? new Date() : null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: `placement.test_${intent}`,
          entityType: "PlacementTest",
          entityId: testId,
          metadata: { status },
        },
      });
    });
    revalidatePath("/placement-test");
    revalidatePath("/admin/placement-tests");
    return { ok: true, message: "وضعیت آزمون به‌روزرسانی شد." };
  } catch (error) {
    return fail(actionErrorMessage(error, "عملیات انتشار انجام نشد."));
  }
}

export async function updatePlacementReviewStatusAction(form: FormData) {
  const attemptId = String(form.get("attemptId"));
  const status = String(form.get("reviewStatus"));
  const allowed = new Set([
    "NOT_REQUIRED",
    "PENDING",
    "IN_REVIEW",
    "REVIEWED",
    "FOLLOW_UP_REQUIRED",
  ]);
  if (!allowed.has(status))
    throw new ValidationError("وضعیت بررسی معتبر نیست.");
  const { actor, requestId } = await context("placement_attempts.review");
  await getPrisma().$transaction(async (tx) => {
    const attempt = await tx.placementAttempt.findUniqueOrThrow({
      where: { id: attemptId },
      select: { reviewStatus: true },
    });
    const transitions: Record<string, readonly string[]> = {
      NOT_REQUIRED: [],
      PENDING: ["IN_REVIEW", "FOLLOW_UP_REQUIRED"],
      IN_REVIEW: ["REVIEWED", "FOLLOW_UP_REQUIRED"],
      FOLLOW_UP_REQUIRED: ["IN_REVIEW", "REVIEWED"],
      REVIEWED: ["FOLLOW_UP_REQUIRED"],
    };
    if (
      status !== attempt.reviewStatus &&
      !transitions[attempt.reviewStatus]?.includes(status)
    )
      throw new ConflictError("گذار وضعیت بررسی مجاز نیست.");
    await tx.placementAttempt.update({
      where: { id: attemptId },
      data: {
        reviewStatus: status as
          | "NOT_REQUIRED"
          | "PENDING"
          | "IN_REVIEW"
          | "REVIEWED"
          | "FOLLOW_UP_REQUIRED",
      },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: "placement.attempt_review_status_changed",
        entityType: "PlacementAttempt",
        entityId: attemptId,
        metadata: { reviewStatus: status },
      },
    });
  });
  revalidatePath(`/admin/placement-attempts/${attemptId}`);
}

export async function addPlacementReviewNoteAction(form: FormData) {
  const attemptId = String(form.get("attemptId"));
  const content = String(form.get("content") ?? "").trim();
  if (content.length < 2 || content.length > 4_000)
    throw new ValidationError("یادداشت باید بین ۲ و ۴۰۰۰ نویسه باشد.");
  const { actor, requestId } = await context("placement_attempts.note");
  await getPrisma().$transaction(async (tx) => {
    const note = await tx.placementAttemptReviewNote.create({
      data: { attemptId, authorUserId: actor.userId, content },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: "placement.attempt_review_note_added",
        entityType: "PlacementAttemptReviewNote",
        entityId: note.id,
        metadata: { attemptId },
      },
    });
  });
  revalidatePath(`/admin/placement-attempts/${attemptId}`);
}
