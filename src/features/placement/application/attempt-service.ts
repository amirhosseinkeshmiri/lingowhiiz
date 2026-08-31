import "server-only";

import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";

import { ConflictError, NotFoundError } from "@/server/errors/app-error";

import {
  activeAttemptStatuses,
  calculateExpiration,
  isAttemptExpired,
} from "../domain/attempt-state";
import { deliveryOrder } from "../domain/ordering";
import { parseOptionOrder } from "../domain/attempt-validation";
import { scorePlacement, selectPlacementLevel } from "../domain/scoring";
import { matchPlacementCourse } from "../domain/course-matching";
import { matchVersionCourse, normalizedPlacementScore } from "../domain/v2";

const transactionOptions = {
  isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  maxWait: 5_000,
  timeout: 15_000,
} as const;

const terminalReference = (attempt: {
  completedAt: Date | null;
  submittedAt: Date | null;
  abandonedAt: Date | null;
  expiresAt: Date | null;
  updatedAt: Date;
}) =>
  attempt.completedAt ??
  attempt.submittedAt ??
  attempt.abandonedAt ??
  attempt.expiresAt ??
  attempt.updatedAt;

async function startOrResumeAttemptOnce(input: {
  prisma: PrismaClient;
  userId: string;
  testSlug: string;
  requestId: string;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  return input.prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${input.userId}:${input.testSlug}`}, 0))`;
    const test = await tx.placementTest.findUnique({
      where: { slug: input.testSlug },
      include: {
        publishedVersion: {
          include: {
            questions: {
              orderBy: { sortOrder: "asc" },
              include: { options: { orderBy: { sortOrder: "asc" } } },
            },
          },
        },
      },
    });
    if (
      !test ||
      test.status !== "PUBLISHED" ||
      !test.publishedVersion ||
      (test.activeFrom && test.activeFrom > now) ||
      (test.activeUntil && test.activeUntil <= now)
    )
      throw new NotFoundError("آزمون در دسترس نیست.");

    const active = await tx.placementAttempt.findFirst({
      where: {
        userId: input.userId,
        testId: test.id,
        status: { in: [...activeAttemptStatuses] },
      },
      orderBy: { startedAt: "desc" },
    });
    if (active && isAttemptExpired(active.expiresAt, now)) {
      await tx.placementAttempt.update({
        where: { id: active.id },
        data: { status: "EXPIRED", lastActivityAt: now },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: input.userId,
          requestId: input.requestId,
          action: "placement.attempt_expired",
          entityType: "PlacementAttempt",
          entityId: active.id,
          metadata: { testId: test.id },
        },
      });
    } else if (active) {
      await tx.auditLog.create({
        data: {
          actorUserId: input.userId,
          requestId: input.requestId,
          action: "placement.attempt_resumed",
          entityType: "PlacementAttempt",
          entityId: active.id,
          metadata: { testId: test.id },
        },
      });
      return { attemptId: active.id, resumed: true };
    }

    const previous = await tx.placementAttempt.findMany({
      where: {
        userId: input.userId,
        testId: test.id,
        status: { not: "ABANDONED" },
      },
      orderBy: { startedAt: "desc" },
      take: 500,
    });
    const version = test.publishedVersion;
    if (
      version.attemptLimit !== null &&
      previous.length >= version.attemptLimit
    )
      throw new ConflictError("سقف تلاش‌های مجاز این آزمون تکمیل شده است.");
    if (version.retakeCooldownHours && previous[0]) {
      const nextAt = new Date(
        terminalReference(previous[0]).getTime() +
          version.retakeCooldownHours * 3_600_000,
      );
      if (nextAt > now)
        throw new ConflictError(
          `امکان تلاش دوباره از ${nextAt.toLocaleString("fa-IR")} فراهم می‌شود.`,
        );
    }

    const attemptId = randomUUID();
    const orderedQuestions = deliveryOrder(
      version.questions,
      version.randomizeQuestions,
    );
    await tx.placementAttempt.create({
      data: {
        id: attemptId,
        userId: input.userId,
        testId: test.id,
        testVersionId: version.id,
        status: "IN_PROGRESS",
        startedAt: now,
        lastActivityAt: now,
        expiresAt: calculateExpiration(now, version.timeLimitMinutes),
        maximumScore: version.maximumScore,
        requiresSpeakingReview: version.speakingReviewMode,
        requiresWritingReview: version.writingReviewMode,
        reviewStatus:
          version.speakingReviewMode || version.writingReviewMode
            ? "PENDING"
            : "NOT_REQUIRED",
      },
    });
    await tx.placementAttemptAnswer.createMany({
      data: orderedQuestions.map((question, displayOrder) => ({
        attemptId,
        testVersionId: version.id,
        versionQuestionId: question.id,
        displayOrder,
        optionOrder: deliveryOrder(
          question.options.map(({ id }) => id),
          version.randomizeOptions,
        ),
        maximumScore: question.scoreWeight,
        skillKeySnapshot: question.skillKeySnapshot ?? "v2",
        questionPromptSnapshot: question.prompt,
      })),
    });
    await tx.auditLog.create({
      data: {
        actorUserId: input.userId,
        requestId: input.requestId,
        action: "placement.attempt_started",
        entityType: "PlacementAttempt",
        entityId: attemptId,
        metadata: { testId: test.id, questionCount: orderedQuestions.length },
      },
    });
    return { attemptId, resumed: false };
  }, transactionOptions);
}

export async function startOrResumeAttempt(
  input: Parameters<typeof startOrResumeAttemptOnce>[0],
) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await startOrResumeAttemptOnce(input);
    } catch (error) {
      const retryable =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2034" || error.code === "P2002");
      if (!retryable || attempt === 4) throw error;
    }
  }
  throw new Error("Attempt start retry exhausted.");
}

async function expireIfNeeded(
  tx: Prisma.TransactionClient,
  attempt: { id: string; status: string; expiresAt: Date | null },
  userId: string,
  requestId: string,
  now: Date,
) {
  if (!isAttemptExpired(attempt.expiresAt, now)) return false;
  if (attempt.status === "STARTED" || attempt.status === "IN_PROGRESS") {
    await tx.placementAttempt.update({
      where: { id: attempt.id },
      data: { status: "EXPIRED", lastActivityAt: now },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: userId,
        requestId,
        action: "placement.attempt_expired",
        entityType: "PlacementAttempt",
        entityId: attempt.id,
      },
    });
  }
  return true;
}

export async function getLearnerAttempt(input: {
  prisma: PrismaClient;
  attemptId: string;
  userId: string;
  requestId: string;
  now?: Date;
  questionOrder?: number;
}) {
  const now = input.now ?? new Date();
  return input.prisma.$transaction(async (tx) => {
    const attempt = await tx.placementAttempt.findFirst({
      where: { id: input.attemptId, userId: input.userId },
      include: {
        testVersion: true,
        answers: {
          orderBy: { displayOrder: "asc" },
          include: {
            versionQuestion: {
              include: {
                options: true,
                media: {
                  select: {
                    id: true,
                    altText: true,
                    storageKey: true,
                    status: true,
                  },
                },
              },
            },
          },
        },
        result: { select: { id: true } },
      },
    });
    if (!attempt) throw new NotFoundError();
    const expired = await expireIfNeeded(
      tx,
      attempt,
      input.userId,
      input.requestId,
      now,
    );
    const status = expired ? "EXPIRED" : attempt.status;
    const questions = attempt.answers.map((answer) => {
      const order = parseOptionOrder(answer.optionOrder);
      const options = new Map(
        answer.versionQuestion.options.map((option) => [option.id, option]),
      );
      return {
        id: answer.versionQuestionId,
        displayOrder: answer.displayOrder,
        questionType: answer.versionQuestion.questionType,
        prompt: answer.versionQuestion.prompt,
        supportingText: answer.versionQuestion.supportingText,
        media:
          answer.versionQuestion.media?.status === "READY"
            ? {
                url: `/api/media/assets/${answer.versionQuestion.media.storageKey}`,
                alt: answer.versionQuestion.media.altText,
              }
            : null,
        options: order.map((id) => {
          const option = options.get(id);
          if (!option) throw new Error("Invalid persisted option order.");
          return {
            id: option.id,
            label: option.label,
            content: option.content,
          };
        }),
        selectedOptionId: answer.selectedVersionOptionId,
      };
    });
    const requestedOrder = Math.min(
      Math.max(input.questionOrder ?? attempt.currentQuestionOrder, 0),
      Math.max(questions.length - 1, 0),
    );
    return {
      attemptId: attempt.id,
      status,
      title: attempt.testVersion.title,
      instructions: attempt.testVersion.instructions,
      showProgress: attempt.testVersion.showProgress,
      allowPreviousNavigation: attempt.testVersion.allowPreviousNavigation,
      currentQuestionOrder: attempt.currentQuestionOrder,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      serverNow: now,
      submitted: Boolean(attempt.result),
      question: questions[requestedOrder] ?? null,
      totalQuestions: questions.length,
      answeredCount: questions.filter(
        ({ selectedOptionId }) => selectedOptionId,
      ).length,
    };
  }, transactionOptions);
}

async function saveAttemptAnswerOnce(input: {
  prisma: PrismaClient;
  attemptId: string;
  questionId: string;
  optionId: string;
  currentQuestionOrder?: number;
  userId: string;
  requestId: string;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  return input.prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.attemptId}, 0))`;
    const attempt = await tx.placementAttempt.findFirst({
      where: { id: input.attemptId, userId: input.userId },
    });
    if (!attempt) throw new NotFoundError();
    if (await expireIfNeeded(tx, attempt, input.userId, input.requestId, now))
      throw new ConflictError("زمان آزمون به پایان رسیده است.");
    if (
      !activeAttemptStatuses.includes(
        attempt.status as "STARTED" | "IN_PROGRESS",
      )
    )
      throw new ConflictError("این تلاش دیگر قابل ویرایش نیست.");
    const answer = await tx.placementAttemptAnswer.findUnique({
      where: {
        attemptId_versionQuestionId: {
          attemptId: attempt.id,
          versionQuestionId: input.questionId,
        },
      },
      include: { versionQuestion: { include: { options: true } } },
    });
    if (!answer) throw new NotFoundError();
    const option = answer.versionQuestion.options.find(
      ({ id }) => id === input.optionId,
    );
    if (!option) throw new ConflictError("گزینه به این سؤال تعلق ندارد.");
    await tx.placementAttemptAnswer.update({
      where: { id: answer.id },
      data: {
        selectedVersionOptionId: option.id,
        selectedOptionSnapshot: option.content,
        answeredAt: now,
      },
    });
    await tx.placementAttempt.update({
      where: { id: attempt.id },
      data: {
        lastActivityAt: now,
        ...(input.currentQuestionOrder === undefined
          ? {}
          : { currentQuestionOrder: input.currentQuestionOrder }),
      },
    });
    return { saved: true, questionId: input.questionId, answeredAt: now };
  }, transactionOptions);
}

export async function saveAttemptAnswer(
  input: Parameters<typeof saveAttemptAnswerOnce>[0],
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await saveAttemptAnswerOnce(input);
    } catch (error) {
      const retryable =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034";
      if (!retryable || attempt === 2) throw error;
    }
  }
  throw new Error("Answer save retry exhausted.");
}

async function submitAttemptOnce(input: {
  prisma: PrismaClient;
  attemptId: string;
  userId: string;
  requestId: string;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  return input.prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.attemptId}, 0))`;
    const attempt = await tx.placementAttempt.findFirst({
      where: { id: input.attemptId, userId: input.userId },
      include: {
        result: true,
        testVersion: {
          include: {
            questions: { include: { options: true } },
            levelRules: {
              orderBy: { sortOrder: "asc" },
              include: { recommendations: { orderBy: { sortOrder: "asc" } } },
            },
            courses: { orderBy: { sortOrder: "asc" } },
          },
        },
        answers: true,
      },
    });
    if (!attempt) throw new NotFoundError();
    if (attempt.result)
      return {
        resultId: attempt.result.id,
        status: attempt.status,
        duplicate: true,
      };
    if (await expireIfNeeded(tx, attempt, input.userId, input.requestId, now))
      throw new ConflictError("زمان آزمون به پایان رسیده است.");
    if (
      !activeAttemptStatuses.includes(
        attempt.status as "STARTED" | "IN_PROGRESS",
      )
    )
      throw new ConflictError("این تلاش قابل ارسال نیست.");

    const answerByQuestion = new Map(
      attempt.answers.map((answer) => [answer.versionQuestionId, answer]),
    );
    const scoredAnswers = attempt.testVersion.questions.map((question) => {
      const correct = question.options.filter((option) => option.isCorrect);
      if (correct.length !== 1)
        throw new Error("Malformed immutable placement options.");
      const selectedOptionId =
        answerByQuestion.get(question.id)?.selectedVersionOptionId ?? null;
      const isCorrect = selectedOptionId === correct[0]!.id;
      return {
        questionId: question.id,
        isCorrect,
        awardedScore: isCorrect ? question.scoreWeight : 0,
        correctOptionContent: correct[0]!.content,
      };
    });
    const isV2 = attempt.testVersion.scoringMode === "NORMALIZED_CORRECT_COUNT";
    if (
      isV2 &&
      attempt.answers.filter(({ selectedVersionOptionId }) =>
        Boolean(selectedVersionOptionId),
      ).length !== attempt.testVersion.questions.length
    )
      throw new ConflictError("برای ثبت آزمون باید به همه سؤال‌ها پاسخ دهید.");
    const legacyScored = isV2
      ? null
      : scorePlacement(
          attempt.testVersion.questions.map((question) => ({
            id: question.id,
            scoreWeight: question.scoreWeight,
            skillCategoryId: question.skillCategoryId!,
            skillKey: question.skillKeySnapshot!,
            skillTitle: question.skillTitleSnapshot!,
            correctOptionId: question.options.find(
              ({ isCorrect }) => isCorrect,
            )!.id,
            selectedOptionId:
              answerByQuestion.get(question.id)?.selectedVersionOptionId ??
              null,
          })),
          attempt.testVersion.maximumScore,
        );
    const correctCount = scoredAnswers.filter(
      ({ isCorrect }) => isCorrect,
    ).length;
    const automaticScore = isV2
      ? normalizedPlacementScore(
          correctCount,
          attempt.testVersion.questions.length,
          attempt.testVersion.maximumScore,
        )
      : legacyScored!.automaticScore;
    const level = isV2
      ? null
      : selectPlacementLevel(attempt.testVersion.levelRules, automaticScore);
    const legacyCandidates = isV2
      ? []
      : await tx.course.findMany({
          where: {
            id: { in: level!.recommendations.map(({ courseId }) => courseId) },
            status: "PUBLISHED",
          },
          select: {
            id: true,
            title: true,
            slug: true,
            placementScoreMin: true,
            placementScoreMax: true,
          },
        });
    const courseMatch = isV2
      ? matchVersionCourse(attempt.testVersion.courses, automaticScore)
      : matchPlacementCourse(legacyCandidates, automaticScore);
    const matchedCourse =
      courseMatch.kind === "matched" ? courseMatch.course : null;
    const matchedCourseId = matchedCourse
      ? "courseId" in matchedCourse
        ? matchedCourse.courseId
        : matchedCourse.id
      : null;
    const matchedTitle = matchedCourse
      ? "courseTitleSnapshot" in matchedCourse
        ? matchedCourse.courseTitleSnapshot
        : matchedCourse.title
      : "نیازمند بررسی";
    const matchedSlug = matchedCourse
      ? "courseSlugSnapshot" in matchedCourse
        ? matchedCourse.courseSlugSnapshot
        : matchedCourse.slug
      : null;
    const recommendations = matchedCourseId
      ? [{ courseId: matchedCourseId, title: matchedTitle, slug: matchedSlug! }]
      : [];
    const finalStatus =
      attempt.requiresSpeakingReview || attempt.requiresWritingReview
        ? "REVIEW_PENDING"
        : "COMPLETED";
    await tx.placementAttempt.update({
      where: { id: attempt.id },
      data: { status: "SUBMITTED", submittedAt: now, lastActivityAt: now },
    });
    for (const result of scoredAnswers) {
      await tx.placementAttemptAnswer.update({
        where: {
          attemptId_versionQuestionId: {
            attemptId: attempt.id,
            versionQuestionId: result.questionId,
          },
        },
        data: {
          isCorrect: result.isCorrect,
          awardedScore: isV2 ? (result.isCorrect ? 1 : 0) : result.awardedScore,
          correctOptionSnapshot: result.correctOptionContent,
        },
      });
    }
    const result = await tx.placementResult.create({
      data: {
        attemptId: attempt.id,
        automaticScore,
        totalScore: automaticScore,
        maximumScore: attempt.testVersion.maximumScore,
        levelKey: isV2 ? "course" : level!.key,
        levelTitle: isV2 ? matchedTitle : level!.title,
        description: isV2 ? null : level!.description,
        recommendationText: isV2
          ? "برای تأیید نهایی سطح، منتظر تماس ما جهت انجام مصاحبه آنلاین باشید."
          : level!.recommendationText,
        recommendationsSnapshot: recommendations,
        correctCount: isV2 ? correctCount : null,
        totalQuestions: isV2 ? attempt.testVersion.questions.length : null,
        suggestedCourseId: isV2 ? matchedCourseId : null,
        finalizedAt: now,
        ...(isV2
          ? {}
          : {
              skillResults: {
                create: legacyScored!.skills.map(
                  ({ skillTitle, ...skill }, sortOrder) => ({
                    ...skill,
                    skillTitleSnapshot: skillTitle,
                    sortOrder,
                  }),
                ),
              },
            }),
      },
    });
    if (courseMatch.kind === "matched") {
      const approval = await tx.placementApprovalRequest.create({
        data: {
          userId: input.userId,
          placementAttemptId: attempt.id,
          suggestedCourseId: matchedCourseId!,
          score: automaticScore,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: input.userId,
          requestId: input.requestId,
          action: "placement.approval_requested",
          entityType: "PlacementApprovalRequest",
          entityId: approval.id,
          metadata: {
            attemptId: attempt.id,
            courseId: matchedCourseId,
            score: automaticScore,
          },
        },
      });
    } else {
      await tx.auditLog.create({
        data: {
          actorUserId: input.userId,
          requestId: input.requestId,
          action: "placement.course_match_review_required",
          entityType: "PlacementAttempt",
          entityId: attempt.id,
          metadata: {
            testVersionId: attempt.testVersion.id,
            score: automaticScore,
            matchCount:
              courseMatch.kind === "multiple" ? courseMatch.courses.length : 0,
            courseIds:
              courseMatch.kind === "multiple"
                ? courseMatch.courses.map((course) =>
                    "courseId" in course ? course.courseId : course.id,
                  )
                : [],
          },
        },
      });
    }
    await tx.placementAttempt.update({
      where: { id: attempt.id },
      data: {
        status: finalStatus,
        completedAt: now,
        automaticScore,
        score: automaticScore,
        maximumScore: attempt.testVersion.maximumScore,
        calculatedLevelKey: isV2 ? "course" : level!.key,
        calculatedLevelTitle: isV2 ? matchedTitle : level!.title,
        resultDescription: isV2 ? null : level!.description,
        reviewStatus:
          finalStatus === "REVIEW_PENDING" ? "PENDING" : "NOT_REQUIRED",
      },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: input.userId,
        requestId: input.requestId,
        action: "placement.attempt_submitted",
        entityType: "PlacementAttempt",
        entityId: attempt.id,
        metadata: {
          answeredCount: attempt.answers.filter(
            (answer) => answer.selectedVersionOptionId,
          ).length,
          questionCount: attempt.answers.length,
          finalStatus,
        },
      },
    });
    return { resultId: result.id, status: finalStatus, duplicate: false };
  }, transactionOptions);
}

export async function submitAttempt(
  input: Parameters<typeof submitAttemptOnce>[0],
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await submitAttemptOnce(input);
    } catch (error) {
      const retryable =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2034" || error.code === "P2002");
      if (!retryable || attempt === 2) throw error;
    }
  }
  throw new Error("Attempt submission retry exhausted.");
}
