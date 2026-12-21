import { createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { assertDisposableTestDatabase } from "../src/server/database/database-url";

test("admin draft, publication, guest intake, CRM history and archive", async ({
  page,
  context,
  baseURL,
}) => {
  const url = process.env.DATABASE_URL;
  const mediaRoot = process.env.MEDIA_STORAGE_ROOT;
  test.skip(
    !url || !mediaRoot || !baseURL,
    "Requires local test database and media fixtures",
  );
  assertDisposableTestDatabase(url!);
  if (
    process.env.SMS_PROVIDER !== "development" ||
    !process.env.OTP_HASH_SECRET
  )
    throw new Error("Development SMS and a disposable OTP secret are required");
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url! }),
  });
  const slug = `test-${randomUUID()}`;
  const number = `0912${randomInt(10_000_000).toString().padStart(7, "0")}`;
  const phone = `+98${number.slice(1)}`;
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");
  const role = await db.role.findUniqueOrThrow({
    where: { key: "administrator" },
  });
  const student = await db.role.findUniqueOrThrow({
    where: { key: "student" },
  });
  const user = await db.user.create({
    data: {
      phoneNumber: phone,
      roles: { create: { roleId: student.id } },
      profile: { create: { firstName: "نام", lastName: "قبلی" } },
    },
  });
  const admin = await db.user.create({
    data: {
      phoneNumber: phone.replace("912", "913"),
      roles: { create: { roleId: role.id } },
      sessions: {
        create: { tokenHash, expiresAt: new Date(Date.now() + 300_000) },
      },
    },
  });
  const campaignPermissions = await db.permission.findMany({
    where: {
      key: { in: ["campaigns.view", "campaigns.manage", "media.view"] },
    },
  });
  const campaignRole = await db.role.create({
    data: {
      key: slug,
      label: "مدیر کمپین آزمون",
      users: { create: { userId: admin.id } },
      permissions: {
        create: campaignPermissions.map(({ id }) => ({ permissionId: id })),
      },
    },
  });
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=",
    "base64",
  );
  await mkdir(mediaRoot!, { recursive: true });
  async function asset() {
    const storageKey = `${randomUUID()}.png`;
    await writeFile(path.join(mediaRoot!, storageKey), png);
    return db.mediaAsset.create({
      data: {
        storageKey,
        storageProvider: "local",
        publicUrl: `/media/${storageKey}`,
        fileName: storageKey,
        mimeType: "image/png",
        fileSize: png.length,
        width: 1,
        height: 1,
        status: "READY",
      },
    });
  }
  const [desktop, mobile] = await Promise.all([asset(), asset()]);
  const staff = await context.browser()!.newContext({ baseURL: baseURL! });
  await staff.addCookies([
    { name: "lingowhiiz_session", value: token, url: baseURL! },
  ]);
  await staff.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value: string) => {
          sessionStorage.setItem("copied-campaign-url", value);
        },
      },
    });
  });
  let staffPage = await staff.newPage();
  const landing = `/campaigns/${slug}`;
  try {
    await staffPage.goto("/admin/campaigns/new");
    await staffPage.getByLabel("نام داخلی").fill("کمپین آزمون");
    await staffPage.getByLabel("اسلاگ").fill(slug);
    await staffPage.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(staffPage).toHaveURL(/\/admin\/campaigns\/[0-9a-f-]{36}$/);
    await staffPage.reload();
    await expect(staffPage.getByLabel("نام داخلی")).toHaveValue("کمپین آزمون");
    const campaign = await db.campaign.findUniqueOrThrow({ where: { slug } });
    expect(campaign.publicationStatus).toBe("DRAFT");
    await staffPage.getByRole("button", { name: "انتشار کمپین" }).click();
    await expect(
      staffPage.getByText("برای انتشار، زمان شروع و پایان را تعیین کنید."),
    ).toBeVisible();
    await page.goto(landing);
    await expect(
      page.getByRole("heading", {
        name: "این کمپین در حال حاضر در دسترس نیست.",
      }),
    ).toBeVisible();
    expect((await page.request.get(mobile.publicUrl)).status()).toBe(404);
    const now = Date.now();
    const tehran = (ms: number) =>
      new Date(ms + 210 * 60_000).toISOString().slice(0, 16);
    await staffPage.getByLabel("تاریخ و ساعت شروع").fill(tehran(now - 60_000));
    await staffPage
      .getByLabel("تاریخ و ساعت پایان")
      .fill(tehran(now + 600_000));
    for (const [label, value] of Object.entries({
      "عنوان صفحه": "کمپین آزمون",
      "تیتر اصلی": "بزرگ‌ترین تخفیف یلدا، برای کوتاه‌ترین مسیر یادگیری زبان!",
      "متن پیشنهاد": "تخفیف ویژه",
      توضیحات: "توضیحات کمپین آزمایشی",
      "عنوان فرم": "فرم شرکت",
      "متن دکمه ارسال": "ثبت درخواست",
      "پیام موفقیت": "درخواست ثبت شد",
      "پیام پایان کمپین": "کمپین به پایان رسید",
    }))
      await staffPage.getByLabel(label, { exact: true }).fill(value);
    for (const [label, media] of [
      ["تصویر دسکتاپ", desktop],
      ["تصویر موبایل", mobile],
    ] as const) {
      const picker = staffPage.getByRole("group", { name: label });
      await picker.getByLabel("جست‌وجو در رسانه‌ها").fill(media.fileName);
      await picker.getByRole("button", { name: "نمایش رسانه‌ها" }).click();
      await picker
        .getByRole("button", { name: media.fileName, exact: true })
        .click();
    }
    await staffPage.getByRole("button", { name: "انتشار کمپین" }).click();
    await expect
      .poll(
        async () =>
          (await db.campaign.findUnique({ where: { slug } }))
            ?.publicationStatus,
      )
      .toBe("PUBLISHED");
    expect(await db.campaign.findUnique({ where: { slug } })).toMatchObject({
      desktopHeroMediaId: desktop.id,
      mobileHeroMediaId: mobile.id,
      startsAt: new Date(`${tehran(now - 60_000)}:00+03:30`),
      endsAt: new Date(`${tehran(now + 600_000)}:00+03:30`),
    });
    await staffPage.getByRole("button", { name: "کپی لینک" }).click();
    const copied = await staffPage.evaluate(() =>
      sessionStorage.getItem("copied-campaign-url"),
    );
    expect(copied).toBe(new URL(landing, baseURL!).href);
    for (const media of [desktop, mobile])
      await expect(
        db.mediaAsset.delete({ where: { id: media.id } }),
      ).rejects.toMatchObject({ code: "P2003" });
    await page.goto(copied!);
    await expect(
      page.getByRole("heading", { name: /بزرگ‌ترین تخفیف یلدا/ }),
    ).toBeVisible();
    const hero = page.locator(".campaign-landing picture img");
    const selected = (page.viewportSize()?.width ?? 0) < 768 ? mobile : desktop;
    await expect
      .poll(() =>
        hero.evaluate(
          (element: HTMLImageElement) => new URL(element.currentSrc).pathname,
        ),
      )
      .toBe(selected.publicUrl);
    const response = await page.request.get(selected.publicUrl);
    expect(response.ok()).toBe(true);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    const registration = `${landing}/register`;
    const cta = page.getByRole("link", { name: "ثبت‌نام", exact: true });
    await expect(page.locator("form")).toHaveCount(0);
    await cta.click();
    await expect(page).toHaveURL(new URL(registration, baseURL!).href);
    await expect(page.getByRole("heading", { name: "فرم شرکت" })).toBeVisible();
    await page.getByRole("link", { name: "بازگشت به کمپین" }).click();
    await expect(page).toHaveURL(copied!);
    await cta.click();
    await expect(page.locator("form input:not([type=hidden])")).toHaveCount(2);
    await page.getByLabel("نام و نام خانوادگی").fill("نام آزمایشی");
    await page.getByLabel("شماره موبایل").fill("123");
    await page.getByRole("button", { name: "دریافت کد تأیید" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      "شماره موبایل معتبر",
    );
    for (let attempt = 0; attempt < 2; attempt++) {
      await page.goto(registration);
      await page.getByLabel("نام و نام خانوادگی").fill("نام آزمایشی");
      await page
        .getByLabel("شماره موبایل")
        .fill(
          attempt
            ? phone
            : number.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]!),
        );
      await page.getByRole("button", { name: "دریافت کد تأیید" }).click();
      await expect(
        page.getByRole("heading", { name: "تأیید شماره موبایل" }),
      ).toBeVisible();
      expect(
        await db.campaignSubmission.count({
          where: { campaignId: campaign.id },
        }),
      ).toBe(attempt);
      // Supply a random test-only code in the disposable database. The browser
      // still has to verify the real challenge through the public action.
      const challenge = await db.otpChallenge.findFirstOrThrow({
        where: {
          phoneNumber: phone,
          purpose: "PHONE_VERIFICATION",
          invalidatedAt: null,
          consumedAt: null,
        },
      });
      const code = String(randomInt(100000, 1000000));
      const { deriveOtpHash } =
        await import("../src/features/auth/domain/crypto");
      await db.otpChallenge.update({
        where: { id: challenge.id },
        data: {
          codeHash: deriveOtpHash({
            challengeId: challenge.id,
            code,
            secret: process.env.OTP_HASH_SECRET!,
          }),
        },
      });
      await page
        .getByLabel("کد تأیید پیامک‌شده")
        .fill(code.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]!));
      await page.getByRole("button", { name: "تأیید و تکمیل ثبت‌نام" }).click();
      await expect(
        page
          .getByRole("status")
          .filter({ hasText: attempt ? "قبلاً" : "درخواست ثبت شد" }),
      ).toBeVisible();
      expect(
        (await context.cookies()).some(
          (cookie) => cookie.name === "lingowhiiz_session",
        ),
      ).toBe(false);
      expect(
        await db.campaignSubmission.findFirst({
          where: { campaignId: campaign.id },
        }),
      ).toMatchObject({ userId: user.id, linkedAt: expect.any(Date) });
    }
    expect(
      await db.campaignSubmission.count({ where: { campaignId: campaign.id } }),
    ).toBe(1);
    expect(
      await db.userProfile.findUnique({ where: { userId: user.id } }),
    ).toMatchObject({ lastName: "قبلی" });
    await staffPage.close();
    staffPage = await staff.newPage();
    await staffPage.goto(`/admin/crm/${user.id}`, {
      waitUntil: "domcontentloaded",
    });
    await staffPage.getByRole("button", { name: "ثبت تماس انجام‌شده" }).click();
    await expect(
      staffPage.getByText("تماس گرفته شد", { exact: true }),
    ).toBeVisible();
    await staffPage.reload();
    await expect(
      staffPage.getByText("تماس گرفته شد", { exact: true }),
    ).toBeVisible();
    await staffPage.goto(`/admin/campaigns/${campaign.id}`);
    await expect(
      staffPage.getByRole("heading", { name: "کمپین آزمون" }),
    ).toBeVisible();
    staffPage.once("dialog", (dialog) => dialog.accept());
    await staffPage.getByRole("button", { name: "آرشیو", exact: true }).click();
    await expect
      .poll(
        async () =>
          (await db.campaign.findUnique({ where: { id: campaign.id } }))
            ?.publicationStatus,
      )
      .toBe("ARCHIVED");
    await page.goto(landing);
    await expect(cta).toHaveCount(0);
    await page.goto(registration);
    await expect(
      page.getByRole("heading", {
        name: "این کمپین در حال حاضر در دسترس نیست.",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "دریافت کد تأیید" }),
    ).toHaveCount(0);
    expect((await page.request.get(selected.publicUrl)).status()).toBe(404);
    await staffPage.goto("/admin/media");
    await expect(staffPage.getByRole("heading", { level: 1 })).toContainText(
      "رسانه",
    );
    await staffPage.goto(`/admin/crm/${user.id}`);
    await expect(
      staffPage.getByRole("heading", { name: "ثبت فرم کمپین · کمپین آزمون" }),
    ).toBeVisible();
    await expect(
      staffPage.getByText("تماس گرفته شد", { exact: true }),
    ).toBeVisible();
    const participantsPage = await staff.newPage();
    await participantsPage.goto("/admin/crm/campaigns", {
      waitUntil: "domcontentloaded",
    });
    await participantsPage.getByLabel("نام یا شماره موبایل").fill(number);
    await participantsPage
      .getByRole("button", { name: "جست‌وجو", exact: true })
      .click();
    await participantsPage.getByRole("link", { name: "نام آزمایشی" }).click();
    await expect(
      participantsPage.getByRole("link", { name: "مشاهده مخاطب موجود" }),
    ).toHaveAttribute("href", `/admin/crm/${user.id}`);
  } finally {
    await staff.close();
    await db.otpChallenge.deleteMany({ where: { phoneNumber: phone } });
    await db.auditLog.deleteMany({ where: { actorUserId: admin.id } });
    await db.campaignSubmission.deleteMany({
      where: { campaign: { slug } },
    });
    await db.campaign.deleteMany({ where: { slug } });
    await db.mediaAsset.deleteMany({
      where: { id: { in: [desktop.id, mobile.id] } },
    });
    await db.user.deleteMany({ where: { id: { in: [user.id, admin.id] } } });
    await db.role.delete({ where: { id: campaignRole.id } });
    await db.$disconnect();
  }
});
