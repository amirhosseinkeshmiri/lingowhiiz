import { createHmac, randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const projectDigits: Record<string, string> = {
  "mobile-320": "101",
  "mobile-360": "102",
  "mobile-375": "103",
  "mobile-390": "104",
  "mobile-414": "105",
  "tablet-768": "106",
  "laptop-1024": "107",
  "desktop-1280": "108",
  "desktop-1440": "109",
};
const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

test("login is RTL, accessible, and reaches the OTP step", async ({
  page,
}, testInfo) => {
  const suffix = projectDigits[testInfo.project.name] ?? "110";
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for authentication E2E tests.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  await prisma.otpChallenge.deleteMany({
    where: { phoneNumber: `+989120000${suffix}` },
  });
  await prisma.$disconnect();
  await page.goto("/login");
  await expect(
    page.getByRole("banner").getByRole("link", {
      name: "Lingowhiiz — لینگوویز — صفحهٔ اصلی",
    }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const phone = page.getByRole("textbox", { name: /شماره موبایل/ });
  await expect(phone).toHaveAttribute("inputmode", "tel");
  await phone.fill(`09120000${suffix}`);
  await page.getByRole("button", { name: "دریافت کد ورود" }).click();
  await expect(
    page.getByRole("heading", { name: "کد یک‌بارمصرف" }),
  ).toBeVisible();
  await expect(page.getByLabel("کد تأیید پیامک‌شده")).toHaveAttribute(
    "autocomplete",
    "one-time-code",
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test("invalid phone receives an associated generic form error", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("textbox", { name: /شماره موبایل/ }).fill("08123456789");
  await page.getByRole("button", { name: "دریافت کد ورود" }).click();
  await expect(page.locator(".auth-error[role='alert']")).toContainText(
    "شماره موبایل معتبر نیست",
  );
});

test("protected account redirects, while a database session can log out", async ({
  context,
  page,
}, testInfo) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for authentication E2E tests.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const suffix = projectDigits[testInfo.project.name] ?? "110";
  const phoneNumber = `+989130000${suffix}`;
  const token = randomBytes(32).toString("base64url");
  const user = await prisma.user.create({
    data: {
      phoneNumber,
      sessions: {
        create: {
          tokenHash: tokenHash(token),
          expiresAt: new Date(Date.now() + 60_000),
        },
      },
    },
  });
  try {
    await context.addCookies([
      {
        name: "lingowhiiz_session",
        value: token,
        url: "http://127.0.0.1:3000",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto("/account");
    await expect(
      page.getByRole("heading", { name: "به حساب خود خوش آمدید" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "خروج امن" }).click();
    await expect(page).toHaveURL(/\/login$/);
    const session = await prisma.session.findFirstOrThrow({
      where: { userId: user.id },
    });
    expect(session.revokedAt).not.toBeNull();
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login\?returnTo=/);
  } finally {
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});
