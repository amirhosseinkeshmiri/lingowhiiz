import { createHmac, randomBytes } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

async function removePlacementTest(prisma: PrismaClient, testId: string) {
  const versions = await prisma.placementTestVersion.findMany({
    where: { testId },
    select: { id: true },
  });
  const versionIds = versions.map(({ id }) => id);
  const questions = await prisma.placementVersionQuestion.findMany({
    where: { versionId: { in: versionIds } },
    select: { id: true },
  });
  await prisma.placementTest.update({
    where: { id: testId },
    data: { publishedVersionId: null },
  });
  await prisma.placementVersionCourse.deleteMany({
    where: { versionId: { in: versionIds } },
  });
  await prisma.placementVersionQuestionOption.deleteMany({
    where: { questionId: { in: questions.map(({ id }) => id) } },
  });
  await prisma.placementVersionQuestion.deleteMany({
    where: { id: { in: questions.map(({ id }) => id) } },
  });
  await prisma.placementTestVersion.deleteMany({
    where: { id: { in: versionIds } },
  });
  await prisma.placementTest.delete({ where: { id: testId } });
}

test("placement manager authors and publishes a simplified V2 test", async ({
  context,
  page,
}, testInfo) => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for placement E2E.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const phoneNumber = `+9891600${testInfo.workerIndex.toString().padStart(5, "0")}`;
  await prisma.user.deleteMany({ where: { phoneNumber } });
  const [role, course] = await Promise.all([
    prisma.role.findUniqueOrThrow({ where: { key: "placement_test_manager" } }),
    prisma.course.findFirstOrThrow({
      where: { status: "PUBLISHED", priceRial: { not: null } },
      select: { id: true, title: true },
    }),
  ]);
  const token = randomBytes(32).toString("base64url");
  const user = await prisma.user.create({
    data: {
      phoneNumber,
      roles: { create: { roleId: role.id } },
      sessions: {
        create: {
          tokenHash: tokenHash(token),
          expiresAt: new Date(Date.now() + 180_000),
        },
      },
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
  let testId = "";

  try {
    await page.goto("/admin/placement-tests/new");
    await expect(page.getByLabel("عنوان آزمون")).toBeVisible();
    await expect(page.getByLabel("حداکثر امتیاز")).toBeVisible();
    await expect(page.getByLabel("کلید پایدار")).toHaveCount(0);
    await expect(page.getByLabel("قواعد سطح")).toHaveCount(0);

    await page.getByLabel("عنوان آزمون").fill("آزمون ساده تعیین سطح");
    await page.getByLabel("حداکثر امتیاز").fill("30");
    await page.getByRole("button", { name: "افزودن دوره" }).click();
    await page
      .getByRole("combobox", { name: "دوره", exact: true })
      .selectOption(course.id);
    await page.getByRole("button", { name: "افزودن سؤال بعدی" }).click();
    await page.getByLabel("متن سؤال").fill("کدام گزینه درست است؟");
    for (const [index, value] of ["یک", "دو", "سه", "چهار"].entries())
      await page.getByLabel(`گزینه ${index + 1}`).fill(value);
    await page.getByLabel("پاسخ صحیح").nth(1).check();
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(page).toHaveURL(/\/admin\/placement-tests\/[^/]+\/edit$/);
    testId = new URL(page.url()).pathname.split("/")[3] ?? "";

    await page.getByRole("button", { name: "انتشار آزمون" }).click();
    await expect(
      page.getByText(/تغییرات ذخیره و نسخه .* منتشر شد/),
    ).toBeVisible();
    const stored = await prisma.placementTest.findUniqueOrThrow({
      where: { id: testId },
      include: {
        courses: true,
        questions: { include: { options: true } },
        publishedVersion: { include: { courses: true, questions: true } },
      },
    });
    expect(stored.scoringMode).toBe("NORMALIZED_CORRECT_COUNT");
    expect(stored.maximumScore).toBe(30);
    expect(stored.courses).toMatchObject([
      { courseId: course.id, scoreMin: 0, scoreMax: 30 },
    ]);
    expect(stored.questions[0]?.options).toHaveLength(4);
    expect(stored.publishedVersion?.courses).toHaveLength(1);
    expect(stored.publishedVersion?.questions).toHaveLength(1);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
  } finally {
    if (testId) await removePlacementTest(prisma, testId);
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});

test("placement administration remains protected", async ({ page }) => {
  await page.goto("/admin/placement-tests");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fadmin$/);
});
