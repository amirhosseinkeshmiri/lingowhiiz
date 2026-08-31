import "server-only";

import { Prisma, type PrismaClient } from "@prisma/client";

import { ValidationError } from "@/server/errors/app-error";
import {
  validateCompleteCourseCoverage,
  validateFourOptionQuestion,
} from "../domain/v2";
import { validateLevelCoverage } from "../domain/validation";

export class PlacementPublicationError extends ValidationError {}

export async function publishPlacementTest(
  prisma: PrismaClient,
  testId: string,
  actorUserId: string,
  requestId: string,
) {
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${testId}))`;
      const test = await tx.placementTest.findUnique({
        where: { id: testId },
        include: {
          questions: {
            where: { status: "ACTIVE" },
            orderBy: { sortOrder: "asc" },
            include: {
              options: { orderBy: { sortOrder: "asc" } },
              skillCategory: true,
            },
          },
          courses: {
            orderBy: { sortOrder: "asc" },
            include: {
              course: {
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  status: true,
                  priceRial: true,
                },
              },
            },
          },
          levelRules: {
            orderBy: { sortOrder: "asc" },
            include: {
              recommendations: {
                orderBy: { sortOrder: "asc" },
                include: { course: true },
              },
            },
          },
          versions: { select: { versionNumber: true } },
        },
      });
      if (!test) throw new PlacementPublicationError("آزمون پیدا نشد.");
      const errors: string[] = [];
      if (!test.title.trim()) errors.push("عنوان آزمون لازم است.");
      if (!test.questions.length) errors.push("حداقل یک سؤال لازم است.");
      for (const [index, question] of test.questions.entries()) {
        for (const message of validateFourOptionQuestion(question))
          errors.push(`سؤال ${index + 1}: ${message}`);
      }

      const isV2 = test.scoringMode === "NORMALIZED_CORRECT_COUNT";
      const maximumScore = isV2
        ? test.maximumScore
        : test.questions.reduce(
            (sum, question) => sum + question.scoreWeight,
            0,
          );
      if (!maximumScore || maximumScore <= 0)
        errors.push("حداکثر امتیاز باید عدد صحیح مثبت باشد.");
      if (isV2) {
        errors.push(
          ...validateCompleteCourseCoverage(
            test.courses.map(({ courseId, scoreMin, scoreMax }) => ({
              courseId,
              scoreMin,
              scoreMax,
            })),
            maximumScore ?? 0,
          ),
        );
        if (test.courses.some(({ course }) => course.status !== "PUBLISHED"))
          errors.push("همه دوره‌های مرتبط باید منتشرشده باشند.");
        if (test.courses.some(({ course }) => course.priceRial === null))
          errors.push("قیمت ریالی همه دوره‌های مرتبط باید مشخص باشد.");
      } else {
        errors.push(
          ...validateLevelCoverage(test.levelRules, maximumScore ?? 0),
        );
        for (const [index, question] of test.questions.entries()) {
          if (!question.skillCategory?.isActive)
            errors.push(`مهارت سؤال ${index + 1} غیرفعال یا حذف شده است.`);
          if (question.scoreWeight <= 0)
            errors.push(`امتیاز سؤال ${index + 1} باید مثبت باشد.`);
        }
      }
      if (errors.length)
        throw new PlacementPublicationError([...new Set(errors)].join(" "));

      const versionNumber =
        Math.max(
          0,
          ...test.versions.map(({ versionNumber }) => versionNumber),
        ) + 1;
      const version = await tx.placementTestVersion.create({
        data: {
          testId: test.id,
          versionNumber,
          scoringMode: test.scoringMode,
          title: test.title,
          shortDescription: test.shortDescription,
          fullDescription: test.fullDescription,
          instructions:
            test.instructions ?? "برای هر سؤال یک پاسخ انتخاب کنید.",
          language: test.language,
          timeLimitMinutes: isV2 ? null : test.timeLimitMinutes,
          attemptLimit: isV2 ? null : test.attemptLimit,
          retakeCooldownHours: isV2 ? null : test.retakeCooldownHours,
          randomizeQuestions: isV2 ? false : test.randomizeQuestions,
          randomizeOptions: isV2 ? false : test.randomizeOptions,
          showProgress: true,
          allowPreviousNavigation: true,
          requireAuthentication: true,
          speakingReviewMode: isV2 ? false : test.speakingReviewMode,
          writingReviewMode: isV2 ? false : test.writingReviewMode,
          maximumScore: maximumScore!,
          createdByUserId: actorUserId,
        },
      });
      for (const question of test.questions) {
        await tx.placementVersionQuestion.create({
          data: {
            versionId: version.id,
            sourceQuestionId: question.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: question.prompt,
            supportingText: isV2 ? null : question.supportingText,
            mediaId: isV2 ? null : question.mediaId,
            skillCategoryId: isV2 ? null : question.skillCategoryId,
            skillKeySnapshot: isV2
              ? null
              : (question.skillCategory?.key ?? null),
            skillTitleSnapshot: isV2
              ? null
              : (question.skillCategory?.title ?? null),
            difficulty: isV2 ? null : question.difficulty,
            scoreWeight: isV2 ? 1 : question.scoreWeight,
            explanation: isV2 ? null : question.explanation,
            sortOrder: question.sortOrder,
            options: {
              create: question.options.map(
                ({ label, content, isCorrect, sortOrder }) => ({
                  label,
                  content,
                  isCorrect,
                  sortOrder,
                }),
              ),
            },
          },
        });
      }
      if (isV2) {
        await tx.placementVersionCourse.createMany({
          data: test.courses.map(
            ({ course, scoreMin, scoreMax, sortOrder }) => ({
              versionId: version.id,
              courseId: course.id,
              courseTitleSnapshot: course.title,
              courseSlugSnapshot: course.slug,
              scoreMin,
              scoreMax,
              sortOrder,
            }),
          ),
        });
      } else {
        for (const rule of test.levelRules) {
          await tx.placementVersionLevelRule.create({
            data: {
              versionId: version.id,
              key: rule.key,
              title: rule.title,
              minimumScore: rule.minimumScore,
              maximumScore: rule.maximumScore,
              description: rule.description,
              recommendationText: rule.recommendationText,
              sortOrder: rule.sortOrder,
              recommendations: {
                create: rule.recommendations.map(({ course, sortOrder }) => ({
                  courseId: course.id,
                  courseTitleSnapshot: course.title,
                  courseSlugSnapshot: course.slug,
                  sortOrder,
                })),
              },
            },
          });
        }
      }
      await tx.placementTest.update({
        where: { id: test.id },
        data: {
          publishedVersionId: version.id,
          status: "PUBLISHED",
          publishedAt: new Date(),
          archivedAt: null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId,
          requestId,
          action: "placement.test_version_published",
          entityType: "PlacementTestVersion",
          entityId: version.id,
          metadata: {
            testId,
            scoringMode: test.scoringMode,
            versionNumber,
            questionCount: test.questions.length,
            courseCount: isV2 ? test.courses.length : undefined,
            maximumScore,
          },
        },
      });
      return version;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5_000,
      timeout: 15_000,
    },
  );
}
