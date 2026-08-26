"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import type { CatalogActionState } from "@/features/catalog/application/actions";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { ConflictError, ValidationError } from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

import {
  LevelRuleParseError,
  parseLevelRuleLines,
  placementQuestionInputSchema,
  placementTestInputSchema,
} from "../domain/validation";
import {
  placementFieldFailure,
  placementQuestionFieldFailure,
  placementValidationFailure,
} from "../domain/field-errors";
import { publishPlacementTest } from "./publication";

const fail = (message: string): CatalogActionState => ({ ok: false, message });
const checked = (form: FormData, key: string) => form.get(key) === "on";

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

function parseTest(form: FormData) {
  return placementTestInputSchema.parse({
    key: form.get("key"),
    title: form.get("title"),
    slug: form.get("slug"),
    shortDescription: form.get("shortDescription"),
    fullDescription: form.get("fullDescription"),
    instructions: form.get("instructions"),
    language: form.get("language"),
    timeLimitMinutes: form.get("timeLimitMinutes"),
    attemptLimit: form.get("attemptLimit"),
    retakeCooldownHours: form.get("retakeCooldownHours"),
    randomizeQuestions: checked(form, "randomizeQuestions"),
    randomizeOptions: checked(form, "randomizeOptions"),
    showProgress: checked(form, "showProgress"),
    allowPreviousNavigation: checked(form, "allowPreviousNavigation"),
    requireAuthentication: checked(form, "requireAuthentication"),
    speakingReviewMode: checked(form, "speakingReviewMode"),
    writingReviewMode: checked(form, "writingReviewMode"),
    activeFrom: form.get("activeFrom"),
    activeUntil: form.get("activeUntil"),
    seoTitle: form.get("seoTitle"),
    seoDescription: form.get("seoDescription"),
    levelRules: parseLevelRuleLines(form.get("levelRules")),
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
  if (error instanceof z.ZodError)
    return placementValidationFailure(error, "test");
  if (error instanceof LevelRuleParseError)
    return placementFieldFailure({ levelRules: error.message });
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
      levelRules:
        "یکی از دوره‌های پیشنهادی دیگر در دسترس نیست؛ شناسه‌ها را به‌روزرسانی کنید.",
    });
  if (error instanceof ConflictError)
    return fail(
      `${error.message} تغییرات محلی و نسخهٔ بازیابی شما حفظ شده است.`,
    );
  if (error instanceof ValidationError)
    return placementFieldFailure({ levelRules: error.message }, error.message);
  return fail(actionErrorMessage(error, "ذخیره آزمون انجام نشد."));
}

function placementQuestionFailure(error: unknown): CatalogActionState {
  if (error instanceof z.ZodError)
    return placementValidationFailure(error, "question");
  if (error instanceof ConflictError) return fail(error.message);
  if (error instanceof ValidationError)
    return placementQuestionFieldFailure({ mediaId: error.message });
  return fail(actionErrorMessage(error, "ذخیره سؤال انجام نشد."));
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
    if (intent === "publish" && !id)
      return fail("ابتدا پیش‌نویس آزمون را ذخیره و سؤال‌ها را اضافه کنید.");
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
    const input = parseTest(form);
    const prisma = getPrisma();
    const allCourseIds = [
      ...new Set(input.levelRules.flatMap((rule) => rule.courseIds)),
    ];
    if (allCourseIds.length) {
      const count = await prisma.course.count({
        where: { id: { in: allCourseIds } },
      });
      if (count !== allCourseIds.length)
        throw new ValidationError("یک دوره پیشنهادی معتبر نیست.");
    }
    const saved = await prisma.$transaction(async (tx) => {
      const current = id
        ? await tx.placementTest.findUnique({
            where: { id },
            select: { updatedAt: true },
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
      const data = {
        key: input.key,
        title: input.title,
        slug: input.slug,
        shortDescription: input.shortDescription,
        fullDescription: input.fullDescription,
        instructions: input.instructions,
        language: input.language,
        timeLimitMinutes: input.timeLimitMinutes,
        attemptLimit: input.attemptLimit,
        retakeCooldownHours: input.retakeCooldownHours,
        randomizeQuestions: input.randomizeQuestions,
        randomizeOptions: input.randomizeOptions,
        showProgress: input.showProgress,
        allowPreviousNavigation: input.allowPreviousNavigation,
        requireAuthentication: input.requireAuthentication,
        speakingReviewMode: input.speakingReviewMode,
        writingReviewMode: input.writingReviewMode,
        activeFrom: input.activeFrom === "" ? null : input.activeFrom,
        activeUntil: input.activeUntil === "" ? null : input.activeUntil,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
      };
      const test = id
        ? await tx.placementTest.update({ where: { id }, data })
        : await tx.placementTest.create({
            data: { id: randomUUID(), ...data },
          });
      await tx.placementLevelRule.deleteMany({ where: { testId: test.id } });
      for (const [sortOrder, rule] of input.levelRules.entries()) {
        await tx.placementLevelRule.create({
          data: {
            testId: test.id,
            key: rule.key,
            title: rule.title,
            minimumScore: rule.minimumScore,
            maximumScore: rule.maximumScore,
            description: rule.description || null,
            recommendationText: rule.recommendationText || null,
            sortOrder,
            recommendations: {
              create: rule.courseIds.map((courseId, recommendationOrder) => ({
                courseId,
                sortOrder: recommendationOrder,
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
            fields: ["definition", "policy", "levelRules", "recommendations"],
          },
        },
      });
      return test;
    });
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

export async function duplicatePlacementTestAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const sourceId = String(form.get("testId"));
    const { actor, requestId } = await context("placement_tests.create");
    const prisma = getPrisma();
    const source = await prisma.placementTest.findUniqueOrThrow({
      where: { id: sourceId },
      include: {
        questions: {
          include: { options: true },
          orderBy: { sortOrder: "asc" },
        },
        levelRules: {
          include: { recommendations: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    });
    const suffix = Date.now().toString(36);
    const copy = await prisma.$transaction(async (tx) => {
      const test = await tx.placementTest.create({
        data: {
          id: randomUUID(),
          key: `${source.key}-copy-${suffix}`,
          title: `${source.title} — نسخه کپی`,
          slug: `${source.slug}-copy-${suffix}`,
          shortDescription: source.shortDescription,
          fullDescription: source.fullDescription,
          instructions: source.instructions,
          language: source.language,
          timeLimitMinutes: source.timeLimitMinutes,
          attemptLimit: source.attemptLimit,
          retakeCooldownHours: source.retakeCooldownHours,
          randomizeQuestions: source.randomizeQuestions,
          randomizeOptions: source.randomizeOptions,
          showProgress: source.showProgress,
          allowPreviousNavigation: source.allowPreviousNavigation,
          requireAuthentication: source.requireAuthentication,
          speakingReviewMode: source.speakingReviewMode,
          writingReviewMode: source.writingReviewMode,
          seoTitle: source.seoTitle,
          seoDescription: source.seoDescription,
        },
      });
      for (const question of source.questions)
        await tx.placementQuestion.create({
          data: {
            testId: test.id,
            questionType: question.questionType,
            prompt: question.prompt,
            supportingText: question.supportingText,
            mediaId: question.mediaId,
            skillCategoryId: question.skillCategoryId,
            difficulty: question.difficulty,
            scoreWeight: question.scoreWeight,
            explanation: question.explanation,
            sortOrder: question.sortOrder,
            status: question.status,
            options: {
              create: question.options.map((option) => ({
                label: option.label,
                content: option.content,
                isCorrect: option.isCorrect,
                sortOrder: option.sortOrder,
              })),
            },
          },
        });
      for (const rule of source.levelRules)
        await tx.placementLevelRule.create({
          data: {
            testId: test.id,
            key: rule.key,
            title: rule.title,
            minimumScore: rule.minimumScore,
            maximumScore: rule.maximumScore,
            description: rule.description,
            recommendationText: rule.recommendationText,
            sortOrder: rule.sortOrder,
            recommendations: {
              create: rule.recommendations.map((item) => ({
                courseId: item.courseId,
                sortOrder: item.sortOrder,
              })),
            },
          },
        });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: "placement.test_duplicated",
          entityType: "PlacementTest",
          entityId: test.id,
          metadata: { sourceTestId: source.id },
        },
      });
      return test;
    });
    return {
      ok: true,
      message: "کپی پیش‌نویس ساخته شد؛ عنوان و نامک را بازبینی کنید.",
      redirectTo: `/admin/placement-tests/${copy.id}/edit`,
    };
  } catch (error) {
    return fail(actionErrorMessage(error, "کپی آزمون انجام نشد."));
  }
}

export async function savePlacementQuestionAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const id = String(form.get("id") ?? "");
    const testId = String(form.get("testId"));
    const expectedUpdatedAt = String(form.get("updatedAt") ?? "");
    if (
      !z
        .union([z.literal(""), z.string().datetime()])
        .safeParse(expectedUpdatedAt).success
    )
      return fail("نسخه فرم سؤال معتبر نیست. اطلاعات شما حفظ شده است.");
    const { actor, requestId } = await context("placement_tests.edit");
    const input = placementQuestionInputSchema.parse({
      prompt: form.get("prompt"),
      supportingText: form.get("supportingText"),
      mediaId: form.get("mediaId"),
      skillCategoryId: form.get("skillCategoryId"),
      difficulty: form.get("difficulty"),
      scoreWeight: form.get("scoreWeight"),
      explanation: form.get("explanation"),
      options: [0, 1, 2, 3].map((index) => form.get(`option${index}`)),
      correctIndex: form.get("correctIndex"),
    });
    const saved = await getPrisma().$transaction(async (tx) => {
      const test = await tx.placementTest.findUniqueOrThrow({
        where: { id: testId },
      });
      if (test.status === "ARCHIVED")
        throw new ConflictError("آزمون آرشیوشده قابل ویرایش نیست.");
      if (input.mediaId) {
        const media = await tx.mediaAsset.findUnique({
          where: { id: input.mediaId },
          select: { status: true },
        });
        if (!media || media.status === "ARCHIVED")
          throw new ValidationError(
            "رسانه انتخاب‌شده دیگر در دسترس نیست؛ رسانه دیگری انتخاب کنید.",
          );
      }
      const currentQuestion = id
        ? await tx.placementQuestion.findUniqueOrThrow({
            where: { id, testId },
          })
        : null;
      if (
        currentQuestion &&
        expectedUpdatedAt &&
        currentQuestion.updatedAt.toISOString() !== expectedUpdatedAt
      )
        throw new ConflictError(
          "این سؤال پس از بازشدن فرم تغییر کرده است. تغییرات محلی شما حفظ شده است.",
        );
      const sortOrder = currentQuestion
        ? currentQuestion.sortOrder
        : ((
            await tx.placementQuestion.aggregate({
              where: { testId },
              _max: { sortOrder: true },
            })
          )._max.sortOrder ?? -1);
      const data = {
        testId,
        prompt: input.prompt,
        supportingText: input.supportingText,
        mediaId: input.mediaId,
        skillCategoryId: input.skillCategoryId,
        difficulty: input.difficulty,
        scoreWeight: input.scoreWeight,
        explanation: input.explanation,
        sortOrder: id ? sortOrder : sortOrder + 1,
      };
      const question = id
        ? await tx.placementQuestion.update({ where: { id, testId }, data })
        : await tx.placementQuestion.create({ data });
      await tx.placementQuestionOption.deleteMany({
        where: { questionId: question.id },
      });
      await tx.placementQuestionOption.createMany({
        data: input.options.map((content, optionOrder) => ({
          questionId: question.id,
          label: String.fromCharCode(65 + optionOrder),
          content,
          sortOrder: optionOrder,
          isCorrect: optionOrder === input.correctIndex,
        })),
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: id
            ? "placement.question_edited"
            : "placement.question_created",
          entityType: "PlacementQuestion",
          entityId: question.id,
          metadata: {
            testId,
            fields: [
              "prompt",
              "options",
              "correctAnswer",
              "score",
              "skill",
              "difficulty",
            ],
          },
        },
      });
      return question;
    });
    revalidatePath(`/admin/placement-tests/${testId}/questions`);
    return {
      ok: true,
      message: "سؤال و چهار گزینه ذخیره شدند.",
      redirectTo: `/admin/placement-tests/${testId}/questions/${saved.id}/edit`,
    };
  } catch (error) {
    return placementQuestionFailure(error);
  }
}

export async function placementQuestionCommandAction(form: FormData) {
  const questionId = String(form.get("questionId"));
  const testId = String(form.get("testId"));
  const command = String(form.get("command"));
  const { actor, requestId } = await context("placement_tests.edit");
  await getPrisma().$transaction(async (tx) => {
    const question = await tx.placementQuestion.findUniqueOrThrow({
      where: { id: questionId, testId },
      include: { options: true },
    });
    if (command === "duplicate") {
      const maximum = await tx.placementQuestion.aggregate({
        where: { testId },
        _max: { sortOrder: true },
      });
      await tx.placementQuestion.create({
        data: {
          testId,
          prompt: `${question.prompt} — کپی`,
          supportingText: question.supportingText,
          mediaId: question.mediaId,
          skillCategoryId: question.skillCategoryId,
          difficulty: question.difficulty,
          scoreWeight: question.scoreWeight,
          explanation: question.explanation,
          sortOrder: (maximum._max.sortOrder ?? -1) + 1,
          options: {
            create: question.options.map((option) => ({
              label: option.label,
              content: option.content,
              isCorrect: option.isCorrect,
              sortOrder: option.sortOrder,
            })),
          },
        },
      });
    } else if (command === "archive") {
      await tx.placementQuestion.update({
        where: { id: questionId },
        data: { status: "ARCHIVED" },
      });
    } else if (command === "up" || command === "down") {
      const direction = command === "up" ? -1 : 1;
      const neighbor = await tx.placementQuestion.findFirst({
        where: {
          testId,
          status: "ACTIVE",
          sortOrder:
            direction < 0
              ? { lt: question.sortOrder }
              : { gt: question.sortOrder },
        },
        orderBy: { sortOrder: direction < 0 ? "desc" : "asc" },
      });
      if (neighbor) {
        await tx.placementQuestion.update({
          where: { id: question.id },
          data: { sortOrder: -1 },
        });
        await tx.placementQuestion.update({
          where: { id: neighbor.id },
          data: { sortOrder: question.sortOrder },
        });
        await tx.placementQuestion.update({
          where: { id: question.id },
          data: { sortOrder: neighbor.sortOrder },
        });
      }
    } else throw new ValidationError("دستور سؤال معتبر نیست.");
    await tx.auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: `placement.question_${command}`,
        entityType: "PlacementQuestion",
        entityId: questionId,
        metadata: { testId },
      },
    });
  });
  revalidatePath(`/admin/placement-tests/${testId}/questions`);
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
