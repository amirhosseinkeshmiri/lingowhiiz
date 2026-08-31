import { Buffer } from "node:buffer";
import { createHmac, randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test, type BrowserContext } from "@playwright/test";

const projectDigits: Record<string, string> = {
  "mobile-320": "201",
  "mobile-360": "202",
  "mobile-375": "203",
  "mobile-390": "204",
  "mobile-414": "205",
  "tablet-768": "206",
  "laptop-1024": "207",
  "desktop-1280": "208",
  "desktop-1440": "209",
};
const roleDigit = {
  student: "1",
  support_agent: "2",
  administrator: "3",
  super_administrator: "4",
} as const;
const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

async function createAuthorizedFixture(
  context: BrowserContext,
  project: string,
  roleKey: keyof typeof roleDigit,
  fixtureDigit = "",
) {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for admin E2E tests.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const phoneNumber = `+98915000${roleDigit[roleKey]}${projectDigits[project] ?? "210"}${fixtureDigit}`;
  await prisma.user.deleteMany({ where: { phoneNumber } });
  const role = await prisma.role.findUniqueOrThrow({ where: { key: roleKey } });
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
  return {
    prisma,
    user,
    role,
    async cleanup() {
      await prisma.user.delete({ where: { id: user.id } });
      await prisma.$disconnect();
    },
  };
}

test("unauthenticated admin access redirects safely", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fadmin/);
});

test("student is forbidden from admin page and API", async ({
  context,
  page,
}, testInfo) => {
  const fixture = await createAuthorizedFixture(
    context,
    testInfo.project.name,
    "student",
  );
  try {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/unauthorized$/);
    await expect(
      page.getByRole("heading", { name: "اجازه ورود به این بخش را ندارید" }),
    ).toBeVisible();
    const response = await page.request.get("/api/admin/overview");
    expect(response.status()).toBe(403);
    expect(await response.json()).toMatchObject({ code: "PERMISSION_DENIED" });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  } finally {
    await fixture.cleanup();
  }
});

test("limited administrator sees only allowed navigation and loses access after role removal", async ({
  context,
  page,
}, testInfo) => {
  const fixture = await createAuthorizedFixture(
    context,
    testInfo.project.name,
    "support_agent",
  );
  try {
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "داشبورد مدیریت" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "گزارش فعالیت‌ها" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "نقش‌ها و دسترسی‌ها" }),
    ).toHaveCount(0);
    await page.goto("/admin/roles");
    await expect(page).toHaveURL(/\/admin\/unauthorized$/);
    await fixture.prisma.userRole.delete({
      where: {
        userId_roleId: { userId: fixture.user.id, roleId: fixture.role.id },
      },
    });
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/unauthorized$/);
  } finally {
    await fixture.cleanup();
  }
});

test("instructor validation identifies and focuses the exact invalid field", async ({
  context,
  page,
}, testInfo) => {
  const fixture = await createAuthorizedFixture(
    context,
    testInfo.project.name,
    "administrator",
  );
  try {
    await page.goto("/admin/instructors/new");
    await page.getByLabel("نام نمایشی الزامی").fill("مدرس آزمایشی");
    const slug = page.getByLabel("نامک انگلیسی الزامی");
    await slug.fill("Invalid Slug");
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(
      page.getByText("فیلدهای مشخص‌شده را اصلاح کنید."),
    ).toBeVisible();
    await expect(slug).toHaveAttribute("aria-invalid", "true");
    await expect(slug).toHaveAttribute("aria-describedby", /-error/);
    await expect(slug).toHaveValue("Invalid Slug");
    await expect(slug).toBeFocused();
    await expect(
      page.getByText(
        "نامک باید بین ۲ تا ۱۴۰ نویسه و فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.",
      ),
    ).toBeVisible();
  } finally {
    await fixture.cleanup();
  }
});

test("course admin preserves failed input and safely completes draft, publish, and published edit", async ({
  context,
  page,
}, testInfo) => {
  const fixture = await createAuthorizedFixture(
    context,
    testInfo.project.name,
    "administrator",
    "9",
  );
  const suffix = projectDigits[testInfo.project.name] ?? "210";
  const categoryKey = `test-course-admin-${suffix}`;
  const duplicateSlug = `test-course-admin-duplicate-${suffix}`;
  const finalSlug = `test-course-admin-fixed-${suffix}`;
  const category = await fixture.prisma.courseCategory.create({
    data: {
      key: categoryKey,
      title: `دسته آزمون دوره ${suffix}`,
      slug: categoryKey,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });
  await fixture.prisma.course.create({
    data: {
      categoryId: category.id,
      title: "دوره نگهبان نامک",
      slug: duplicateSlug,
      modes: { create: { mode: "ONLINE" } },
    },
  });
  try {
    await page.goto("/admin/courses/new");
    await page.locator('input[name="title"]').fill("دوره آزمون ذخیره مطمئن");
    await page.locator('input[name="slug"]').fill(duplicateSlug);
    await page.locator('select[name="categoryId"]').selectOption(category.id);
    await page.locator('input[name="modes"][value="ONLINE"]').setChecked(true);
    await page
      .locator('textarea[name="fullDescription"]')
      .fill("این متن پس از خطای ذخیره باید در فرم باقی بماند.");
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();

    const slug = page.locator('input[name="slug"]');
    await expect(
      page
        .getByText(
          "این آدرس قبلاً برای دوره دیگری استفاده شده است. یک آدرس متفاوت انتخاب کنید.",
        )
        .first(),
    ).toBeVisible();
    await expect(slug).toHaveAttribute("aria-invalid", "true");
    await expect(slug).toBeFocused();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "دوره آزمون ذخیره مطمئن",
    );
    await expect(page.locator('select[name="categoryId"]')).toHaveValue(
      category.id,
    );
    await expect(
      page.locator('input[name="modes"][value="ONLINE"]'),
    ).toBeChecked();
    await expect(page.locator('textarea[name="fullDescription"]')).toHaveValue(
      "این متن پس از خطای ذخیره باید در فرم باقی بماند.",
    );

    await page.reload();
    await expect(
      page.getByRole("heading", {
        name: "نسخه ذخیره‌نشده‌ای از تغییرات قبلی پیدا شد.",
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "بازیابی تغییرات" }).click();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "دوره آزمون ذخیره مطمئن",
    );
    await expect(slug).toHaveValue(duplicateSlug);
    await expect(page.locator('select[name="categoryId"]')).toHaveValue(
      category.id,
    );
    await expect(
      page.locator('input[name="modes"][value="ONLINE"]'),
    ).toBeChecked();
    await expect(page.locator('textarea[name="fullDescription"]')).toHaveValue(
      "این متن پس از خطای ذخیره باید در فرم باقی بماند.",
    );

    const warningHandled = new Promise<void>((resolve) => {
      page.once("dialog", async (dialog) => {
        expect(dialog.message()).toContain("تغییرات ذخیره‌نشده");
        await dialog.dismiss();
        resolve();
      });
    });
    await page
      .locator('a[href="/admin/courses"]')
      .first()
      .evaluate((link: HTMLAnchorElement) => link.click());
    await warningHandled;
    await expect(page).toHaveURL(/\/admin\/courses\/new$/);

    await slug.fill(finalSlug);
    await page.locator('select[name="pricingType"]').selectOption("FIXED");
    await page.locator('input[name="priceMinor"]').fill("۱٬۲۰۰٬۰۰۰");
    await page.locator('input[name="sessionCount"]').fill("۱۲");
    await page.locator('input[name="capacity"]').fill("۲۰");
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(page).toHaveURL(/\/admin\/courses\/.+\/edit\?saved=draft/);
    await expect(page.getByText("پیش‌نویس دوره ذخیره شد.")).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("heading", {
        name: "نسخه ذخیره‌نشده‌ای از تغییرات قبلی پیدا شد.",
      }),
    ).toHaveCount(0);
    await expect(page.locator('input[name="priceMinor"]')).toHaveValue(
      "1200000",
    );
    await expect(page.locator('input[name="sessionCount"]')).toHaveValue("12");
    await expect(page.locator('select[name="coverMediaId"]')).toHaveValue("");
    await expect(page.locator('input[type="file"]')).toHaveCount(0);

    await page.getByRole("button", { name: "انتشار", exact: true }).click();
    await expect(
      page.getByText("برای انتشار دوره، موارد مشخص‌شده را تکمیل کنید."),
    ).toBeVisible();
    await expect(page.locator('textarea[name="fullDescription"]')).toHaveValue(
      "این متن پس از خطای ذخیره باید در فرم باقی بماند.",
    );
    await expect(
      page.locator('textarea[name="shortDescription"]'),
    ).toBeFocused();
    await page
      .locator('textarea[name="shortDescription"]')
      .fill("توضیح کوتاه معتبر انتشار");
    await page.locator('textarea[name="goal"]').fill("هدف معتبر انتشار");
    await page.locator('textarea[name="audience"]').fill("مخاطب معتبر انتشار");
    await page
      .locator('textarea[name="outcomes"]')
      .fill("دستاورد معتبر انتشار");
    await page.getByRole("button", { name: "انتشار", exact: true }).click();
    await expect(page.getByText("دوره با موفقیت منتشر شد.")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "ذخیره تغییرات منتشرشده" }),
    ).toBeVisible();

    await page
      .locator('input[name="title"]')
      .fill("عنوان دوره منتشرشده پس از ویرایش");
    await page.getByRole("button", { name: "ذخیره تغییرات منتشرشده" }).click();
    await expect(
      page.getByText("تغییرات دوره منتشرشده ذخیره شد."),
    ).toBeVisible();
    const saved = await fixture.prisma.course.findUniqueOrThrow({
      where: { slug: finalSlug },
      include: { modes: true, galleryItems: true },
    });
    expect(saved).toMatchObject({
      status: "PUBLISHED",
      title: "عنوان دوره منتشرشده پس از ویرایش",
      priceMinor: 1_200_000n,
      sessionCount: 12,
      capacity: 20,
      coverMediaId: null,
      galleryItems: [],
    });
    expect(saved.publishedAt).not.toBeNull();
    await expect(page).toHaveTitle(/\S/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);

    await page.goto("/admin/media");
    const mediaButton = page.getByRole("button", { name: "بارگذاری امن" });
    const fileInput = page.locator('input[name="file"]');
    if (await mediaButton.isDisabled()) {
      await expect(
        page.getByText("ذخیره‌سازی رسانه در سرور پیکربندی نشده است.", {
          exact: false,
        }),
      ).toBeVisible();
      await expect(fileInput).toBeDisabled();
    } else {
      const bytes = Buffer.alloc(6_000_001);
      bytes.set([0x89, 0x50, 0x4e, 0x47], 0);
      bytes.set([0, 0, 0, 32, 0, 0, 0, 32], 16);
      const fileName = `large-admin-upload-${suffix}.png`;
      await fileInput.setInputFiles({
        name: fileName,
        mimeType: "image/png",
        buffer: bytes,
      });
      await page.getByLabel("متن جایگزین").first().fill("تصویر آزمون رسانه");
      await mediaButton.click();
      await expect(
        page.getByText("تصویر با موفقیت بارگذاری شد."),
      ).toBeVisible();
      expect(
        await fixture.prisma.mediaAsset.count({ where: { fileName } }),
      ).toBe(1);
      const card = page.locator("article", { hasText: fileName });
      await card.getByRole("button", { name: "حذف فایل بدون استفاده" }).click();
      await expect(card).toHaveCount(0);
    }
  } finally {
    await fixture.prisma.course.deleteMany({
      where: { slug: { in: [duplicateSlug, finalSlug] } },
    });
    await fixture.prisma.courseCategory.delete({ where: { id: category.id } });
    await fixture.cleanup();
  }
});

test("admin media shows the aligned limit and disabled-provider state before data entry", async ({
  context,
  page,
}, testInfo) => {
  const fixture = await createAuthorizedFixture(
    context,
    testInfo.project.name,
    "administrator",
    "8",
  );
  try {
    await page.goto("/admin/media");
    await expect(
      page.getByText("ذخیره‌سازی رسانه در سرور پیکربندی نشده است.", {
        exact: false,
      }),
    ).toBeVisible();
    await expect(page.locator('input[name="file"]')).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "بارگذاری امن" }),
    ).toBeDisabled();
    await expect(page.getByText("حداکثر حجم: ۲۰ مگابایت.")).toBeVisible();
    await expect(
      page.getByText("JPG، PNG یا WebP", { exact: false }),
    ).toBeVisible();
    await expect(
      page.getByText("۳۲ تا ۸۰۰۰ پیکسل", { exact: false }),
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
  } finally {
    await fixture.cleanup();
  }
});

test("super administrator uses the full responsive shell and logout revokes access", async ({
  context,
  page,
}, testInfo) => {
  const fixture = await createAuthorizedFixture(
    context,
    testInfo.project.name,
    "super_administrator",
  );
  try {
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "داشبورد مدیریت" }),
    ).toBeVisible();
    const viewport = page.viewportSize();
    if (viewport && viewport.width < 1024) {
      const trigger = page.getByRole("button", { name: /فهرست مدیریت/ });
      await trigger.click();
      await expect(
        page.getByRole("dialog", { name: "فهرست مدیریت" }),
      ).toBeVisible();
      const dialog = page.getByRole("dialog", { name: "فهرست مدیریت" });
      await expect(dialog.locator('img[alt=""]')).toBeVisible();
      await expect(
        dialog.getByRole("link", { name: "گزارش فعالیت‌ها" }),
      ).toBeVisible();
      await expect(
        dialog.getByRole("link", { name: "نقش‌ها و دسترسی‌ها" }),
      ).toBeVisible();
      await expect(dialog.getByRole("link", { name: "شعب" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("dialog", { name: "فهرست مدیریت" }),
      ).toHaveCount(0);
      await expect(trigger).toBeFocused();
    } else {
      const brand = page.getByRole("link", {
        name: "Lingowhiiz — مدیریت",
      });
      await expect(brand).toBeVisible();
      await expect(brand.locator('img[alt=""]')).toBeVisible();
      await expect(
        page.getByRole("link", { name: "گزارش فعالیت‌ها" }).first(),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "نقش‌ها و دسترسی‌ها" }).first(),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "شعب" }).first(),
      ).toBeVisible();
    }
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
    await page.getByRole("button", { name: "خروج امن" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?returnTo=/);
  } finally {
    await fixture.cleanup();
  }
});
