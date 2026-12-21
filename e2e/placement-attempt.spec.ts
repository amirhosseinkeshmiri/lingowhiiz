import { createHmac, randomBytes, randomUUID } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

test("authenticated learner completes a private trusted placement journey", async ({
  context,
  page,
}, testInfo) => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for placement E2E.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const suffix =
    `${testInfo.project.name.replace(/\D/g, "").padStart(4, "0")}${testInfo.workerIndex}`.slice(
      -5,
    );
  const phoneNumber = `+9891700${suffix}`;
  const slug = `phase10-e2e-${suffix}`;
  await prisma.user.deleteMany({ where: { phoneNumber } });
  await prisma.placementTest.deleteMany({ where: { slug } });
  const course = await prisma.course.findFirstOrThrow({
    where: { status: "PUBLISHED", priceRial: { not: null } },
    select: { id: true, title: true },
  });
  const user = await prisma.user.create({ data: { phoneNumber } });
  const testId = randomUUID();
  const testDefinition = await prisma.placementTest.create({
    data: {
      id: testId,
      key: slug,
      slug,
      title: `آزمون مسیر یادگیرنده ${suffix}`,
      instructions: "یک گزینه را انتخاب کنید.",
      scoringMode: "NORMALIZED_CORRECT_COUNT",
      maximumScore: 30,
    },
  });
  const version = await prisma.placementTestVersion.create({
    data: {
      testId,
      versionNumber: 1,
      title: testDefinition.title,
      instructions: "یک گزینه را انتخاب کنید.",
      language: "fa",
      timeLimitMinutes: 10,
      attemptLimit: 2,
      retakeCooldownHours: 1,
      randomizeQuestions: false,
      randomizeOptions: false,
      showProgress: true,
      allowPreviousNavigation: true,
      requireAuthentication: true,
      speakingReviewMode: false,
      writingReviewMode: false,
      maximumScore: 30,
      scoringMode: "NORMALIZED_CORRECT_COUNT",
      courses: {
        create: {
          courseId: course.id,
          courseTitleSnapshot: course.title,
          courseSlugSnapshot: "course-snapshot",
          scoreMin: 0,
          scoreMax: 30,
          sortOrder: 0,
        },
      },
      questions: {
        create: [
          {
            questionType: "MULTIPLE_CHOICE",
            prompt: "We ___ TV last night.",
            scoreWeight: 1,
            sortOrder: 0,
            options: {
              create: ["watch", "watches", "watched", "watching"].map(
                (content, sortOrder) => ({
                  label: String.fromCharCode(65 + sortOrder),
                  content,
                  sortOrder,
                  isCorrect: sortOrder === 2,
                }),
              ),
            },
          },
          {
            questionType: "MULTIPLE_CHOICE",
            prompt: "کدام گزینه برای آزمون انتخاب شده است؟",
            scoreWeight: 1,
            sortOrder: 1,
            options: {
              create: ["گزینه یک", "گزینه دو", "گزینه سه", "گزینه چهار"].map(
                (content, sortOrder) => ({
                  label: String.fromCharCode(65 + sortOrder),
                  content,
                  sortOrder,
                  isCorrect: sortOrder === 1,
                }),
              ),
            },
          },
        ],
      },
    },
  });
  await prisma.placementTest.update({
    where: { id: testId },
    data: {
      status: "PUBLISHED",
      publishedVersionId: version.id,
      publishedAt: new Date(),
    },
  });
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: tokenHash(token),
      expiresAt: new Date(Date.now() + 300_000),
    },
  });
  await context.addCookies([
    {
      name: "lingowhiiz_session",
      value: token,
      url: "http://127.0.0.1:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);

  try {
    await page.goto(`/placement-test/start/${slug}`);
    await expect(page).toHaveURL(/\/placement-test\/attempts\/[0-9a-f-]+$/);
    const learnerAttemptId = page.url().split("/").pop();
    if (!learnerAttemptId) throw new Error("Placement attempt ID was missing.");
    await expect(
      page.getByRole("heading", { name: "We ___ TV last night." }),
    ).toHaveAttribute("dir", "auto");
    await expect(page.getByRole("radio")).toHaveCount(4);
    const payload = await page.request.get(
      `/api/placement-attempts/${page.url().split("/").pop()}`,
    );
    const text = await payload.text();
    expect(text).not.toContain("isCorrect");
    expect(text).not.toContain("scoreWeight");
    await page.getByText("watched", { exact: true }).click();
    await expect(page.getByText("پاسخ ذخیره شد")).toBeVisible();
    await page.getByRole("button", { name: "سؤال بعدی" }).click();
    await expect(
      page.getByRole("heading", {
        name: "کدام گزینه برای آزمون انتخاب شده است؟",
      }),
    ).toBeVisible();
    await page.getByText("گزینه دو", { exact: true }).click();
    await expect(page.getByText("پاسخ ذخیره شد")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel(/گزینه دو/)).toBeChecked();
    await expect(
      page.getByRole("heading", { name: testDefinition.title, level: 1 }),
    ).toBeVisible();
    await page.getByRole("button", { name: "سؤال قبلی" }).click();
    await expect(page.getByLabel(/watched/)).toBeChecked();
    await page.getByRole("button", { name: "سؤال بعدی" }).click();
    await expect(page.getByLabel(/گزینه دو/)).toBeChecked();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    expect(
      (
        await new AxeBuilder({ page })
          .disableRules(["page-has-heading-one"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page
      .getByRole("button", { name: "ثبت آزمون و مشاهده نتیجه" })
      .click();
    await expect(page).toHaveURL(/\/placement-test\/results\//);
    await expect(
      page.getByRole("heading", { name: "سطح پیشنهادی شما" }),
    ).toBeVisible();
    await expect(
      page.getByText(course.title, { exact: true }).first(),
    ).toBeVisible();
    await expect(page.locator(".placement-score-panel strong")).toHaveText(
      "۳۰",
    );
    await expect(page.getByText("پاسخ درست:")).toHaveCount(0);
    await expect(page).toHaveTitle(/نتیجه تعیین سطح/);
    await expect(
      page.getByRole("heading", { name: testDefinition.title, level: 1 }),
    ).toBeVisible();
    await page.reload();
    await expect(
      prisma.placementApprovalRequest.count({
        where: { placementAttemptId: learnerAttemptId },
      }),
    ).resolves.toBe(1);
    expect(
      (
        await new AxeBuilder({ page })
          .disableRules(["page-has-heading-one"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.goto("/account/placement-tests");
    await expect(page.getByText(testDefinition.title)).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
  } finally {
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
    await prisma.placementApprovalRequest.deleteMany({
      where: { placementAttemptId: { in: attemptIds } },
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
    await prisma.placementTest.update({
      where: { id: testId },
      data: { publishedVersionId: null },
    });
    const questions = await prisma.placementVersionQuestion.findMany({
      where: { versionId: version.id },
      select: { id: true },
    });
    await prisma.placementVersionQuestionOption.deleteMany({
      where: { questionId: { in: questions.map(({ id }) => id) } },
    });
    await prisma.placementVersionQuestion.deleteMany({
      where: { versionId: version.id },
    });
    await prisma.placementVersionCourse.deleteMany({
      where: { versionId: version.id },
    });
    await prisma.placementVersionLevelRule.deleteMany({
      where: { versionId: version.id },
    });
    await prisma.placementTestVersion.delete({ where: { id: version.id } });
    await prisma.placementTest.delete({ where: { id: testId } });
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});
