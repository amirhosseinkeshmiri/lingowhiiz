import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertDisposableTestDatabase } from "@/server/database/database-url";

import { publishPlacementTest } from "./publication";
import {
  getLearnerAttempt,
  saveAttemptAnswer,
  startOrResumeAttempt,
  submitAttempt,
} from "./attempt-service";
import { getLearnerResult } from "../infrastructure/learner-queries";

describe("placement version and review persistence", () => {
  let prisma: PrismaClient;
  let testId: string;
  let actorId: string;
  let secondUserId: string;
  let learnerUserId: string;

  beforeAll(async () => {
    const url = process.env.DATABASE_URL;
    if (!url)
      throw new Error(
        "DATABASE_URL is required for placement integration tests.",
      );
    assertDisposableTestDatabase(url);
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    await prisma.user.deleteMany({
      where: {
        phoneNumber: {
          in: ["+989141119901", "+989141119902", "+989141119903"],
        },
      },
    });
    const [actor, second, learner, skill] = await Promise.all([
      prisma.user.create({ data: { phoneNumber: "+989141119901" } }),
      prisma.user.create({ data: { phoneNumber: "+989141119902" } }),
      prisma.user.create({ data: { phoneNumber: "+989141119903" } }),
      prisma.placementSkillCategory.findUniqueOrThrow({
        where: { key: "grammar" },
      }),
    ]);
    actorId = actor.id;
    secondUserId = second.id;
    learnerUserId = learner.id;
    const test = await prisma.placementTest.create({
      data: {
        id: randomUUID(),
        key: "phase9-integration",
        title: "آزمون یکپارچگی فاز نه",
        slug: "phase9-integration",
        instructions: "به چهار گزینه توجه کنید.",
        updatedAt: new Date(),
      },
    });
    testId = test.id;
    await prisma.placementQuestion.create({
      data: {
        testId,
        prompt: "پرسش نسخه اول",
        skillCategoryId: skill.id,
        difficulty: "BEGINNER",
        scoreWeight: 4,
        sortOrder: 0,
        options: {
          create: ["یک", "دو", "سه", "چهار"].map((content, sortOrder) => ({
            label: String.fromCharCode(65 + sortOrder),
            content,
            sortOrder,
            isCorrect: sortOrder === 1,
          })),
        },
      },
    });
    await prisma.placementLevelRule.createMany({
      data: [
        {
          testId,
          key: "starter",
          title: "شروع",
          minimumScore: 0,
          maximumScore: 2,
          sortOrder: 0,
        },
        {
          testId,
          key: "ready",
          title: "آماده",
          minimumScore: 3,
          maximumScore: 4,
          sortOrder: 1,
        },
      ],
    });
  });

  afterAll(async () => {
    const attempts = await prisma.placementAttempt.findMany({
      where: { testId },
      select: { id: true },
    });
    const attemptIds = attempts.map(({ id }) => id);
    const results = await prisma.placementResult.findMany({
      where: { attemptId: { in: attemptIds } },
      select: { id: true },
    });
    await prisma.placementSkillResult.deleteMany({
      where: { resultId: { in: results.map(({ id }) => id) } },
    });
    await prisma.placementAttemptReviewNote.deleteMany({
      where: { attemptId: { in: attemptIds } },
    });
    await prisma.placementResult.deleteMany({
      where: { attemptId: { in: attemptIds } },
    });
    await prisma.placementAttemptAnswer.deleteMany({
      where: { attemptId: { in: attemptIds } },
    });
    await prisma.placementAttempt.deleteMany({
      where: { id: { in: attemptIds } },
    });
    if (!testId) {
      await prisma.$disconnect();
      return;
    }
    const versions = await prisma.placementTestVersion.findMany({
      where: { testId },
      select: { id: true },
    });
    const versionIds = versions.map(({ id }) => id);
    const versionQuestions = await prisma.placementVersionQuestion.findMany({
      where: { versionId: { in: versionIds } },
      select: { id: true },
    });
    const versionRules = await prisma.placementVersionLevelRule.findMany({
      where: { versionId: { in: versionIds } },
      select: { id: true },
    });
    await prisma.placementTest.update({
      where: { id: testId },
      data: { publishedVersionId: null },
    });
    await prisma.placementVersionRecommendation.deleteMany({
      where: { levelRuleId: { in: versionRules.map(({ id }) => id) } },
    });
    await prisma.placementVersionLevelRule.deleteMany({
      where: { id: { in: versionRules.map(({ id }) => id) } },
    });
    await prisma.placementVersionQuestionOption.deleteMany({
      where: { questionId: { in: versionQuestions.map(({ id }) => id) } },
    });
    await prisma.placementVersionQuestion.deleteMany({
      where: { id: { in: versionQuestions.map(({ id }) => id) } },
    });
    await prisma.placementTestVersion.deleteMany({
      where: { id: { in: versionIds } },
    });
    await prisma.placementLevelRecommendation.deleteMany({
      where: { levelRule: { testId } },
    });
    await prisma.placementLevelRule.deleteMany({ where: { testId } });
    await prisma.placementQuestionOption.deleteMany({
      where: { question: { testId } },
    });
    await prisma.placementQuestion.deleteMany({ where: { testId } });
    await prisma.placementTest.delete({ where: { id: testId } });
    await prisma.user.deleteMany({
      where: { id: { in: [actorId, secondUserId, learnerUserId] } },
    });
    await prisma.$disconnect();
  });

  it("publishes complete immutable snapshots and increments versions", async () => {
    const first = await publishPlacementTest(
      prisma,
      testId,
      actorId,
      "phase9-integration-v1",
    );
    expect(first).toMatchObject({ versionNumber: 1, maximumScore: 4 });
    const firstSnapshot = await prisma.placementTestVersion.findUniqueOrThrow({
      where: { id: first.id },
      include: { questions: { include: { options: true } }, levelRules: true },
    });
    expect(firstSnapshot.questions[0]).toMatchObject({
      prompt: "پرسش نسخه اول",
      scoreWeight: 4,
    });
    expect(firstSnapshot.questions[0]?.options).toHaveLength(4);
    expect(
      firstSnapshot.questions[0]?.options.filter(({ isCorrect }) => isCorrect),
    ).toHaveLength(1);

    await prisma.placementQuestion.updateMany({
      where: { testId },
      data: { prompt: "پرسش نسخه دوم" },
    });
    const second = await publishPlacementTest(
      prisma,
      testId,
      actorId,
      "phase9-integration-v2",
    );
    expect(second.versionNumber).toBe(2);
    expect(
      await prisma.placementVersionQuestion.findFirstOrThrow({
        where: { versionId: first.id },
      }),
    ).toMatchObject({ prompt: "پرسش نسخه اول" });
    expect(
      await prisma.placementVersionQuestion.findFirstOrThrow({
        where: { versionId: second.id },
      }),
    ).toMatchObject({ prompt: "پرسش نسخه دوم" });
  });

  it("rejects invalid option ownership and keeps users' attempts separate", async () => {
    const versions = await prisma.placementTestVersion.findMany({
      where: { testId },
      orderBy: { versionNumber: "asc" },
    });
    const [firstVersion, secondVersion] = versions;
    expect(firstVersion && secondVersion).toBeTruthy();
    const [firstAttempt, secondAttempt] = await Promise.all([
      prisma.placementAttempt.create({
        data: { userId: actorId, testId, testVersionId: firstVersion!.id },
      }),
      prisma.placementAttempt.create({
        data: {
          userId: secondUserId,
          testId,
          testVersionId: secondVersion!.id,
        },
      }),
    ]);
    expect(
      await prisma.placementAttempt.count({ where: { userId: actorId } }),
    ).toBe(1);
    expect(
      await prisma.placementAttempt.count({ where: { userId: secondUserId } }),
    ).toBe(1);

    const question = await prisma.placementVersionQuestion.findFirstOrThrow({
      where: { versionId: firstVersion!.id },
    });
    const foreignOption =
      await prisma.placementVersionQuestionOption.findFirstOrThrow({
        where: { question: { versionId: secondVersion!.id } },
      });
    await expect(
      prisma.placementAttemptAnswer.create({
        data: {
          attemptId: firstAttempt.id,
          testVersionId: firstVersion!.id,
          versionQuestionId: question.id,
          selectedVersionOptionId: foreignOption.id,
          displayOrder: 0,
          optionOrder: [
            foreignOption.id,
            foreignOption.id,
            foreignOption.id,
            foreignOption.id,
          ],
          maximumScore: question.scoreWeight,
          skillKeySnapshot: "grammar",
          questionPromptSnapshot: question.prompt,
        },
      }),
    ).rejects.toThrow();
    expect(firstAttempt.userId).not.toBe(secondAttempt.userId);
  });

  it("prevents two correct draft options in the database", async () => {
    const question = await prisma.placementQuestion.findFirstOrThrow({
      where: { testId },
    });
    const incorrect = await prisma.placementQuestionOption.findFirstOrThrow({
      where: { questionId: question.id, isCorrect: false },
    });
    await expect(
      prisma.placementQuestionOption.update({
        where: { id: incorrect.id },
        data: { isCorrect: true },
      }),
    ).rejects.toThrow();
  });

  it("starts, resumes, persists, scores, and submits one immutable learner attempt", async () => {
    const starts = await Promise.all([
      startOrResumeAttempt({
        prisma,
        userId: learnerUserId,
        testSlug: "phase9-integration",
        requestId: "phase10-start-a",
      }),
      startOrResumeAttempt({
        prisma,
        userId: learnerUserId,
        testSlug: "phase9-integration",
        requestId: "phase10-start-b",
      }),
    ]);
    expect(new Set(starts.map(({ attemptId }) => attemptId)).size).toBe(1);
    const attemptId = starts[0]!.attemptId;
    const firstDelivery = await getLearnerAttempt({
      prisma,
      attemptId,
      userId: learnerUserId,
      requestId: "phase10-read-a",
    });
    const secondDelivery = await getLearnerAttempt({
      prisma,
      attemptId,
      userId: learnerUserId,
      requestId: "phase10-read-b",
    });
    expect(secondDelivery.question).toEqual(firstDelivery.question);
    expect(JSON.stringify(firstDelivery)).not.toContain("isCorrect");
    const question = firstDelivery.question;
    expect(question).not.toBeNull();
    if (!question) throw new Error("Expected the first placement question.");
    const trusted = await prisma.placementVersionQuestion.findUniqueOrThrow({
      where: { id: question.id },
      include: { options: true },
    });
    const correct = trusted.options.find(({ isCorrect }) => isCorrect)!;
    await saveAttemptAnswer({
      prisma,
      attemptId,
      questionId: question.id,
      optionId: correct.id,
      currentQuestionOrder: 0,
      userId: learnerUserId,
      requestId: "phase10-answer",
    });
    const submissions = await Promise.all([
      submitAttempt({
        prisma,
        attemptId,
        userId: learnerUserId,
        requestId: "phase10-submit-a",
      }),
      submitAttempt({
        prisma,
        attemptId,
        userId: learnerUserId,
        requestId: "phase10-submit-b",
      }),
    ]);
    expect(new Set(submissions.map(({ resultId }) => resultId)).size).toBe(1);
    const result = await prisma.placementResult.findUniqueOrThrow({
      where: { attemptId },
      include: { skillResults: true },
    });
    expect(result.totalScore).toBe(4);
    expect(result.skillResults).toHaveLength(1);
    expect(await prisma.placementResult.count({ where: { attemptId } })).toBe(
      1,
    );
    await expect(getLearnerResult(attemptId, secondUserId)).rejects.toThrow();
  });
});
