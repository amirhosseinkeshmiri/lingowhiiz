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
  await prisma.placementVersionQuestionOption.deleteMany({
    where: { questionId: { in: versionQuestions.map(({ id }) => id) } },
  });
  await prisma.placementVersionLevelRule.deleteMany({
    where: { id: { in: versionRules.map(({ id }) => id) } },
  });
  await prisma.placementVersionQuestion.deleteMany({
    where: { id: { in: versionQuestions.map(({ id }) => id) } },
  });
  await prisma.placementTestVersion.deleteMany({
    where: { id: { in: versionIds } },
  });
  await prisma.placementTest.delete({ where: { id: testId } });
}

test("placement manager can author tests and privately open placement reviews", async ({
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
  const role = await prisma.role.findUniqueOrThrow({
    where: { key: "placement_test_manager" },
  });
  const token = randomBytes(32).toString("base64url");
  const user = await prisma.user.create({
    data: {
      phoneNumber,
      roles: { create: { roleId: role.id } },
      sessions: {
        create: {
          tokenHash: tokenHash(token),
          expiresAt: new Date(Date.now() + 120_000),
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

  try {
    await page.goto("/admin/placement-tests");
    await expect(page.getByRole("heading", { name: "آزمون‌ها" })).toBeVisible();
    await expect(page.getByRole("link", { name: "آزمون جدید" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/admin/placement-tests/new");
    await expect(page.getByLabel("کلید پایدار")).toBeVisible();
    await expect(page.getByLabel("قواعد سطح")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/admin/placement-attempts");
    await expect(
      page.getByRole("heading", { name: "تلاش‌ها و نتایج تعیین سطح" }),
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  } finally {
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});

test("placement authoring preserves validation, refresh recovery, questions, conflicts, and failed publication", async ({
  context,
  page,
}, testInfo) => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for placement E2E.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const suffix = `${testInfo.project.name}-${testInfo.workerIndex}`.replace(
    /[^a-z0-9-]/g,
    "-",
  );
  const phoneNumber = `+9891700${testInfo.workerIndex.toString().padStart(5, "0")}`;
  const key = `recovery-${suffix}`.slice(0, 80);
  const slug = `placement-recovery-${suffix}`.slice(0, 140);
  let testId = "";
  await prisma.user.deleteMany({ where: { phoneNumber } });
  const role = await prisma.role.findUniqueOrThrow({
    where: { key: "placement_test_manager" },
  });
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

  try {
    await page.goto("/admin/placement-tests/new");
    await page.getByLabel("کلید پایدار").fill("Invalid Key");
    await page.locator('input[name="title"]').fill("آزمون بازیابی تعیین سطح");
    await page.getByLabel("نامک").fill(slug);
    await page
      .getByLabel("توضیح کامل")
      .fill("این توضیح در خطا، بازخوانی و انتشار باید حفظ شود.");
    await page
      .getByLabel("راهنمای آزمون")
      .fill("برای هر سؤال فقط یک پاسخ را انتخاب کنید.");
    await page.getByLabel("محدودیت زمان (دقیقه)").fill("45");
    await page.getByLabel("ترتیب تصادفی سؤال‌ها").check();
    await page.getByLabel("قواعد سطح").fill("starter | شروع | 0 | 1");
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(page.getByText("ذخیره آزمون انجام نشد.")).toBeVisible();
    await expect(page.getByLabel("کلید پایدار")).toHaveValue("Invalid Key");
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "آزمون بازیابی تعیین سطح",
    );
    await expect(page.getByLabel("ترتیب تصادفی سؤال‌ها")).toBeChecked();

    await page.reload();
    await expect(
      page.getByRole("heading", {
        name: "نسخه ذخیره‌نشده‌ای از تغییرات قبلی پیدا شد.",
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "بازیابی تغییرات" }).click();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "آزمون بازیابی تعیین سطح",
    );
    await expect(page.getByLabel("محدودیت زمان (دقیقه)")).toHaveValue("45");
    await expect(page.getByLabel("قواعد سطح")).toHaveValue(
      "starter | شروع | 0 | 1",
    );
    await page.getByLabel("کلید پایدار").fill(key);
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(page).toHaveURL(/\/admin\/placement-tests\/[^/]+\/edit$/);
    testId = new URL(page.url()).pathname.split("/")[3] ?? "";
    expect(testId).not.toBe("");
    await page.reload();
    await expect(
      page.getByRole("heading", {
        name: "نسخه ذخیره‌نشده‌ای از تغییرات قبلی پیدا شد.",
      }),
    ).toHaveCount(0);

    await page.locator('input[name="title"]').fill("عنوان محلی حفظ‌شده");
    await page.waitForTimeout(800);
    await prisma.placementTest.update({
      where: { id: testId },
      data: { title: "عنوان جدید سمت سرور" },
    });
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(
      page.getByText(
        "این آزمون پس از بازشدن فرم توسط شخص دیگری تغییر کرده است.",
        {
          exact: false,
        },
      ),
    ).toBeVisible();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "عنوان محلی حفظ‌شده",
    );
    await page.reload();
    await expect(
      page.getByText("نسخهٔ سرور از زمان ساخت", { exact: false }),
    ).toBeVisible();
    await page.getByRole("button", { name: "بازیابی تغییرات" }).click();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "عنوان محلی حفظ‌شده",
    );
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(page.getByText("پیش‌نویس آزمون ذخیره شد.")).toBeVisible();

    const skill = await prisma.placementSkillCategory.findFirstOrThrow({
      where: { isActive: true },
    });
    await page.goto(`/admin/placement-tests/${testId}/questions/new`);
    await page.getByLabel("پرسش").fill("گزینه درست جمله چیست؟");
    await page.getByLabel("مهارت").selectOption(skill.id);
    await page.getByLabel("امتیاز").fill("2");
    for (const [index, value] of ["یک", "دو", "سه"].entries())
      await page
        .getByLabel(`گزینه ${String.fromCharCode(65 + index)}`)
        .fill(value);
    await page
      .locator('input[name="correctIndex"]')
      .first()
      .evaluate((input: HTMLInputElement) => {
        input.checked = false;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    await page.getByRole("button", { name: "ذخیره سؤال" }).click();
    await expect(page.getByText("ذخیره سؤال انجام نشد.")).toBeVisible();
    await expect(page.getByLabel("پرسش")).toHaveValue("گزینه درست جمله چیست؟");
    await expect(page.getByLabel("گزینه A")).toHaveValue("یک");
    await page.reload();
    await page.getByRole("button", { name: "بازیابی تغییرات" }).click();
    await expect(page.getByLabel("گزینه C")).toHaveValue("سه");
    await page.getByLabel("گزینه D").fill("چهار");
    await page.locator('input[name="correctIndex"][value="1"]').check();
    await page.getByRole("button", { name: "ذخیره سؤال" }).click();
    await expect(page).toHaveURL(/\/questions\/[^/]+\/edit$/);

    await page.goto(`/admin/placement-tests/${testId}/questions/new`);
    await page.getByLabel("پرسش").fill("کدام پاسخ دوم صحیح است؟");
    await page.getByLabel("مهارت").selectOption(skill.id);
    await page.getByLabel("امتیاز").fill("1");
    for (const [index, value] of ["الف", "ب", "پ", "ت"].entries())
      await page
        .getByLabel(`گزینه ${String.fromCharCode(65 + index)}`)
        .fill(value);
    await page.locator('input[name="correctIndex"][value="2"]').check();
    await page.getByRole("button", { name: "ذخیره سؤال" }).click();
    await expect(page).toHaveURL(/\/questions\/[^/]+\/edit$/);

    await page.goto(`/admin/placement-tests/${testId}/edit`);
    await page.getByLabel("قواعد سطح").fill("starter | شروع | 0 | 1");
    await page
      .getByRole("button", { name: "ذخیره و انتشار", exact: true })
      .click();
    await expect(
      page.getByText("پیش‌نویس تغییرات ذخیره شد، اما انتشار انجام نشد.", {
        exact: false,
      }),
    ).toBeVisible();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "عنوان محلی حفظ‌شده",
    );
    await expect(page.getByLabel("قواعد سطح")).toHaveValue(
      "starter | شروع | 0 | 1",
    );
    await page.reload();
    await page.getByRole("button", { name: "بازیابی تغییرات" }).click();
    await page.getByLabel("قواعد سطح").fill("starter | شروع | 0 | 3");
    await expect(page.getByLabel("قواعد سطح")).toHaveValue(
      "starter | شروع | 0 | 3",
    );
    await page
      .getByRole("button", { name: "ذخیره و انتشار", exact: true })
      .click();
    await expect(
      page.getByText(/تغییرات ذخیره و نسخه .* منتشر شد/),
    ).toBeVisible();

    const stored = await prisma.placementTest.findUniqueOrThrow({
      where: { id: testId },
      include: { questions: { include: { options: true } }, levelRules: true },
    });
    expect(stored.status).toBe("PUBLISHED");
    expect(stored.questions).toHaveLength(2);
    expect(
      stored.questions.every((question) => question.options.length === 4),
    ).toBe(true);
    expect(stored.levelRules).toHaveLength(1);
    expect(stored.levelRules[0]?.maximumScore).toBe(3);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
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
