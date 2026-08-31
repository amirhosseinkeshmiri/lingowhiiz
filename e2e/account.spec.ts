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

test("learner account is private, responsive, accessible, and owner-scoped", async ({
  context,
  page,
}, testInfo) => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for account E2E tests.");
  const suffix = projectDigits[testInfo.project.name] ?? "110";
  const phoneNumber = `+989160000${suffix}`;
  const otherPhone = `+989150000${suffix}`;
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  await prisma.contactSubmission.deleteMany({
    where: {
      subject: {
        in: [`phase12-e2e-own-${suffix}`, `phase12-e2e-other-${suffix}`],
      },
    },
  });
  await prisma.user.deleteMany({
    where: { phoneNumber: { in: [phoneNumber, otherPhone] } },
  });
  const [owner, other] = await Promise.all([
    prisma.user.create({
      data: {
        phoneNumber,
        profile: { create: { displayName: `یادگیرنده ${suffix}` } },
      },
    }),
    prisma.user.create({ data: { phoneNumber: otherPhone } }),
  ]);
  const ownContact = await prisma.contactSubmission.create({
    data: {
      userId: owner.id,
      fullName: `یادگیرنده ${suffix}`,
      normalizedPhoneNumber: phoneNumber,
      subject: `phase12-e2e-own-${suffix}`,
      message: "این متن درخواست خود یادگیرنده است.",
      preferredContactMethod: "SMS",
      sourcePage: "/contact",
      deduplicationHash: `a${suffix}`.padEnd(64, "0"),
      internalNotes: {
        create: {
          authorUserId: other.id,
          authorLabelSnapshot: "کارشناس محرمانه",
          content: "یادداشت داخلی نباید به یادگیرنده نمایش داده شود.",
        },
      },
    },
  });
  const foreignContact = await prisma.contactSubmission.create({
    data: {
      userId: other.id,
      fullName: "کاربر دیگر",
      normalizedPhoneNumber: otherPhone,
      subject: `phase12-e2e-other-${suffix}`,
      message: "محتوای خصوصی کاربر دیگر",
      preferredContactMethod: "PHONE",
      sourcePage: "/contact",
      deduplicationHash: `b${suffix}`.padEnd(64, "0"),
    },
  });
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: {
      userId: owner.id,
      tokenHash: tokenHash(token),
      expiresAt: new Date(Date.now() + 300_000),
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
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: "حساب کاربری 👤", exact: true }),
    ).toHaveAttribute("href", "/account");
    await page.goto("/account");
    await expect(
      page.getByRole("heading", { name: `یادگیرنده ${suffix}، خوش آمدید` }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "بخش‌های حساب کاربری" }),
    ).toBeVisible();
    await expect(page.getByText("هنوز آزمونی ندارید")).toBeVisible();
    await expect(page.getByText(`phase12-e2e-own-${suffix}`)).toBeVisible();
    await expect(page.getByText(`phase12-e2e-other-${suffix}`)).toHaveCount(0);
    await expect(page).toHaveTitle(/\S/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("link", { name: "درخواست‌های تماس" }).click();
    await expect(page).toHaveURL(/\/account\/contacts$/);
    await expect(page.getByText(`phase12-e2e-own-${suffix}`)).toBeVisible();
    await expect(page.getByText(`phase12-e2e-other-${suffix}`)).toHaveCount(0);
    await page.getByRole("link", { name: `phase12-e2e-own-${suffix}` }).click();
    await expect(
      page.getByText("این متن درخواست خود یادگیرنده است."),
    ).toBeVisible();
    await expect(page.getByText("یادداشت داخلی نباید")).toHaveCount(0);
    await expect(page.getByText("کارشناس محرمانه")).toHaveCount(0);
    await expect(page).toHaveTitle(/\S/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto(`/account/contacts/${foreignContact.id}`);
    await expect(
      page.getByRole("heading", { name: "صفحه پیدا نشد" }),
    ).toBeVisible();
    await expect(page.getByText("محتوای خصوصی کاربر دیگر")).toHaveCount(0);

    await page.goto("/account/profile");
    await expect(
      page.getByRole("textbox", { name: "نام", exact: true }),
    ).toHaveValue("");
    await expect(
      page.getByRole("textbox", { name: "نام خانوادگی" }),
    ).toHaveValue("");
    await expect(page.getByText("09160000" + suffix)).toBeVisible();
    await page.getByRole("textbox", { name: "نام", exact: true }).fill("امیر");
    await page.getByRole("textbox", { name: "نام خانوادگی" }).fill("کشمیری");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByText("اطلاعات حساب ذخیره شد.")).toBeVisible();
    await expect(
      page.getByText("تغییر شماره موبایل بدون تأیید دوباره هویت"),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);

    await page.goto("/");
    const greeting = page.getByRole("link", { name: "سلام امیر 👋" });
    await expect(greeting).toHaveAttribute("href", "/account");
    await greeting.click();
    await expect(page).toHaveURL(/\/account$/);
    await page.goto("/login?returnTo=%2Faccount%2Fprofile");
    await expect(page).toHaveURL(/\/account\/profile$/);
    await expect(
      page.getByRole("textbox", { name: /شماره موبایل/ }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "خروج امن" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: "ورود", exact: true }),
    ).toBeVisible();
  } finally {
    await prisma.contactSubmission.deleteMany({
      where: { id: { in: [ownContact.id, foreignContact.id] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [owner.id, other.id] } },
    });
    await prisma.$disconnect();
  }
});
