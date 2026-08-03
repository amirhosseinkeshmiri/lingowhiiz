import { createHmac, randomBytes } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

test("placement manager can author tests and privately review the empty Phase 9 foundation", async ({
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
    await expect(
      page.getByRole("heading", { name: "هنوز تلاشی ثبت نشده" }),
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  } finally {
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});

test("placement administration remains protected", async ({ page }) => {
  await page.goto("/admin/placement-tests");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fadmin$/);
});
