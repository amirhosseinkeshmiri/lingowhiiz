"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { getEnvironment } from "@/config/env";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import type { CatalogActionState } from "@/features/catalog/application/actions";
import { getPrisma } from "@/server/database/prisma";
import { resolveRequestId } from "@/server/security/request-id";

import {
  parseLevelRuleLines,
  placementQuestionInputSchema,
  placementTestInputSchema,
} from "../domain/validation";
import { PlacementPublicationError, publishPlacementTest } from "./publication";

const fail = (message: string): CatalogActionState => ({ ok: false, message });
const checked = (form: FormData, key: string) => form.get(key) === "on";

async function context(
  permission: Parameters<typeof requireAdminRoutePermission>[0],
) {
  const actor = await requireAdminRoutePermission(permission);
  const incoming = await headers();
  const origin = incoming.get("origin");
  if (origin && new URL(origin).origin !== getEnvironment().appUrl.origin)
    throw new Error("مبدأ درخواست معتبر نیست.");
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

export async function savePlacementTestAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const id = String(form.get("id") ?? "");
    const { actor, requestId } = await context(
      id ? "placement_tests.edit" : "placement_tests.create",
    );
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
        throw new Error("یک دوره پیشنهادی معتبر نیست.");
    }
    const saved = await prisma.$transaction(async (tx) => {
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
    return {
      ok: true,
      message: "پیش‌نویس آزمون ذخیره شد.",
      redirectTo: `/admin/placement-tests/${saved.id}/edit`,
    };
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "ذخیره آزمون انجام نشد.",
    );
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
      throw new Error("عملیات معتبر نیست.");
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
    return fail(
      error instanceof PlacementPublicationError || error instanceof Error
        ? error.message
        : "عملیات انتشار انجام نشد.",
    );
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
    return fail(
      error instanceof Error ? error.message : "کپی آزمون انجام نشد.",
    );
  }
}

export async function savePlacementQuestionAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const id = String(form.get("id") ?? "");
    const testId = String(form.get("testId"));
    const { actor, requestId } = await context("placement_tests.edit");
    const input = placementQuestionInputSchema.parse({
      prompt: form.get("prompt"),
      supportingText: form.get("supportingText"),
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
        throw new Error("آزمون آرشیوشده قابل ویرایش نیست.");
      const sortOrder = id
        ? (await tx.placementQuestion.findUniqueOrThrow({ where: { id } }))
            .sortOrder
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
    return fail(
      error instanceof Error ? error.message : "ذخیره سؤال انجام نشد.",
    );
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
    } else throw new Error("دستور سؤال معتبر نیست.");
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
  if (!allowed.has(status)) throw new Error("وضعیت بررسی معتبر نیست.");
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
      throw new Error("گذار وضعیت بررسی مجاز نیست.");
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
    throw new Error("یادداشت باید بین ۲ و ۴۰۰۰ نویسه باشد.");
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
