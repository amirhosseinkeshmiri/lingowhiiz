import "server-only";

import { Prisma, type PrismaClient } from "@prisma/client";

import { ValidationError } from "@/server/errors/app-error";

import { validateLevelCoverage } from "../domain/validation";
import { validatePlacementCourseRanges } from "../domain/course-matching";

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
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('course-placement-ranges'))`;
      const test = await tx.placementTest.findUnique({
        where: { id: testId },
        include: {
          questions: {
            where: { status: "ACTIVE" },
            orderBy: { sortOrder: "asc" },
            include: {
              options: { orderBy: { sortOrder: "asc" } },
              skillCategory: true,
              media: { select: { status: true } },
            },
          },
          levelRules: {
            orderBy: { sortOrder: "asc" },
            include: {
              recommendations: {
                orderBy: { sortOrder: "asc" },
                include: {
                  course: {
                    select: {
                      id: true,
                      title: true,
                      slug: true,
                      status: true,
                      placementScoreMin: true,
                      placementScoreMax: true,
                      priceRial: true,
                    },
                  },
                },
              },
            },
          },
          versions: { select: { versionNumber: true } },
        },
      });
      if (!test) throw new PlacementPublicationError("آزمون پیدا نشد.");
      const errors: string[] = [];
      if (!test.title.trim()) errors.push("عنوان آزمون لازم است.");
      if (!test.instructions?.trim()) errors.push("راهنمای آزمون لازم است.");
      if (!test.questions.length) errors.push("حداقل یک سؤال فعال لازم است.");
      if (
        test.activeUntil &&
        test.activeFrom &&
        test.activeUntil <= test.activeFrom
      )
        errors.push("پایان دسترسی باید بعد از شروع باشد.");
      for (const [index, question] of test.questions.entries()) {
        if (question.options.length !== 4)
          errors.push(`سؤال ${index + 1} باید دقیقاً چهار گزینه داشته باشد.`);
        if (question.options.filter((option) => option.isCorrect).length !== 1)
          errors.push(`سؤال ${index + 1} باید دقیقاً یک پاسخ درست داشته باشد.`);
        if (question.scoreWeight <= 0)
          errors.push(`امتیاز سؤال ${index + 1} باید مثبت باشد.`);
        if (!question.skillCategory.isActive)
          errors.push(`مهارت سؤال ${index + 1} غیرفعال است.`);
        if (question.media && question.media.status !== "READY")
          errors.push(`رسانه سؤال ${index + 1} آماده نیست.`);
      }
      const maximumScore = test.questions.reduce(
        (sum, question) => sum + question.scoreWeight,
        0,
      );
      errors.push(...validateLevelCoverage(test.levelRules, maximumScore));
      if (
        test.levelRules.some((rule) =>
          rule.recommendations.some(
            ({ course }) => course.status !== "PUBLISHED",
          ),
        )
      )
        errors.push("همه دوره‌های پیشنهادی باید منتشرشده باشند.");
      const recommendedCourses = [
        ...new Map(
          test.levelRules.flatMap((rule) =>
            rule.recommendations.map(
              ({ course }) => [course.id, course] as const,
            ),
          ),
        ).values(),
      ];
      errors.push(
        ...validatePlacementCourseRanges(recommendedCourses, maximumScore),
      );
      if (recommendedCourses.some((course) => course.priceRial === null))
        errors.push("قیمت ریالی همه دوره‌های پیشنهادی باید مشخص باشد.");
      if (errors.length)
        throw new PlacementPublicationError([...new Set(errors)].join(" "));

      const versionNumber =
        Math.max(0, ...test.versions.map((version) => version.versionNumber)) +
        1;
      const version = await tx.placementTestVersion.create({
        data: {
          testId: test.id,
          versionNumber,
          title: test.title,
          shortDescription: test.shortDescription,
          fullDescription: test.fullDescription,
          instructions: test.instructions!,
          language: test.language,
          timeLimitMinutes: test.timeLimitMinutes,
          attemptLimit: test.attemptLimit,
          retakeCooldownHours: test.retakeCooldownHours,
          randomizeQuestions: test.randomizeQuestions,
          randomizeOptions: test.randomizeOptions,
          showProgress: test.showProgress,
          allowPreviousNavigation: test.allowPreviousNavigation,
          requireAuthentication: test.requireAuthentication,
          speakingReviewMode: test.speakingReviewMode,
          writingReviewMode: test.writingReviewMode,
          maximumScore,
          createdByUserId: actorUserId,
        },
      });
      for (const question of test.questions) {
        await tx.placementVersionQuestion.create({
          data: {
            versionId: version.id,
            sourceQuestionId: question.id,
            questionType: question.questionType,
            prompt: question.prompt,
            supportingText: question.supportingText,
            mediaId: question.mediaId,
            skillCategoryId: question.skillCategoryId,
            skillKeySnapshot: question.skillCategory.key,
            skillTitleSnapshot: question.skillCategory.title,
            difficulty: question.difficulty,
            scoreWeight: question.scoreWeight,
            explanation: question.explanation,
            sortOrder: question.sortOrder,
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
      }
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
            versionNumber,
            questionCount: test.questions.length,
            maximumScore,
          },
        },
      });
      return version;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 3_000,
      timeout: 15_000,
    },
  );
}
