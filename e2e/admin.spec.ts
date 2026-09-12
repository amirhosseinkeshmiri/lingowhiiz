import { createHmac, randomBytes, randomUUID } from "node:crypto";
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
      page.getByRole("heading", {
        name: "شما دسترسی لازم برای این بخش را ندارید.",
      }),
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
    await page.goto("/admin/access");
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

test("access manager promotes a learner with granular permissions and revokes admin access", async ({
  context,
  page,
}, testInfo) => {
  const fixture = await createAuthorizedFixture(
    context,
    testInfo.project.name,
    "administrator",
    "8",
  );
  const targetPhone = `+98916000${projectDigits[testInfo.project.name] ?? "210"}8`;
  const studentRole = await fixture.prisma.role.findUniqueOrThrow({
    where: { key: "student" },
  });
  await fixture.prisma.user.deleteMany({ where: { phoneNumber: targetPhone } });
  const target = await fixture.prisma.user.create({
    data: {
      phoneNumber: targetPhone,
      profile: { create: { firstName: "کاربر", lastName: "دسترسی" } },
      roles: { create: { roleId: studentRole.id } },
    },
  });
  try {
    const localPhone = `0${targetPhone.slice(3)}`;
    await page.goto(`/admin/access?q=${localPhone}`);
    await expect(
      page.getByRole("heading", { name: "مدیریت دسترسی‌ها" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "مدیریت دسترسی" }).click();
    await expect(page.getByText("کاربر دسترسی", { exact: true })).toBeVisible();

    const adminToggle = page.getByRole("checkbox", {
      name: /دسترسی مدیریتی/,
    });
    await adminToggle.check();
    await page.getByRole("checkbox", { name: /^مشاهده پاسخ‌ها/ }).check();
    await page
      .getByRole("checkbox", {
        name: /^مشاهده درخواست‌های تأیید دوره/,
      })
      .check();
    await page.getByRole("button", { name: "ذخیره دسترسی‌ها" }).click();
    await expect(
      page.getByText("دسترسی‌ها با موفقیت به‌روزرسانی شد."),
    ).toBeVisible();

    await expect
      .poll(async () => {
        const assignments = await fixture.prisma.userRole.findMany({
          where: { userId: target.id },
          select: {
            role: {
              select: {
                permissions: {
                  select: { permission: { select: { key: true } } },
                },
              },
            },
          },
        });
        return assignments
          .flatMap(({ role }) => role.permissions)
          .map(({ permission }) => permission.key)
          .sort();
      })
      .toEqual([
        "dashboard.view",
        "placement_attempts.view",
        "placement_requests.view",
      ]);

    await adminToggle.uncheck();
    await page.getByRole("button", { name: "ذخیره دسترسی‌ها" }).click();
    await expect
      .poll(() =>
        fixture.prisma.userRole.count({
          where: {
            userId: target.id,
            role: {
              permissions: {
                some: { permission: { key: "dashboard.view" } },
              },
            },
          },
        }),
      )
      .toBe(0);
    await expect(
      fixture.prisma.user.findUnique({ where: { id: target.id } }),
    ).resolves.not.toBeNull();
  } finally {
    await fixture.prisma.user.delete({ where: { id: target.id } });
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

test("course admin requires, preserves, and changes the selected category", async ({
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
  const firstCategoryKey = `test-course-admin-first-${suffix}`;
  const selectedCategoryKey = `test-course-admin-selected-${suffix}`;
  const courseTitle = `دوره انتخاب دسته ${suffix}`;
  const editedTitle = `دوره ویرایش دسته ${suffix}`;
  const firstCategory = await fixture.prisma.courseCategory.create({
    data: {
      key: firstCategoryKey,
      title: `دسته نخست ${suffix}`,
      slug: firstCategoryKey,
      status: "PUBLISHED",
      sortOrder: -10,
      publishedAt: new Date(),
    },
  });
  const selectedCategory = await fixture.prisma.courseCategory.create({
    data: {
      key: selectedCategoryKey,
      title: `دسته انتخاب‌شده ${suffix}`,
      slug: selectedCategoryKey,
      status: "PUBLISHED",
      sortOrder: 10,
      publishedAt: new Date(),
    },
  });
  const cover = await fixture.prisma.mediaAsset.create({
    data: {
      storageProvider: "test",
      storageKey: `test-course-admin-cover-${suffix}.png`,
      publicUrl: `/test-course-admin-cover-${suffix}.png`,
      fileName: `test-course-admin-cover-${suffix}.png`,
      mimeType: "image/png",
      fileSize: 100,
      width: 32,
      height: 32,
      altText: `تصویر کتاب ${suffix}`,
      status: "READY",
    },
  });
  try {
    await page.goto("/admin/courses/new");
    const categorySelect = page.locator('select[name="categoryId"]');
    await expect(categorySelect).toBeVisible();
    await expect(categorySelect).toHaveValue("");
    await expect(categorySelect.locator("option")).toContainText([
      "انتخاب دسته‌بندی",
      `دسته نخست ${suffix}`,
      `دسته انتخاب‌شده ${suffix}`,
    ]);
    await expect(page.locator('input[name="minimumScore"]')).toHaveCount(0);
    await expect(page.locator('input[name="maximumScore"]')).toHaveCount(0);

    await page.locator('input[name="title"]').fill(courseTitle);
    await categorySelect.selectOption(selectedCategory.id);
    await page.locator('select[name="coverMediaId"]').selectOption(cover.id);
    await page.getByLabel("متن بند", { exact: false }).fill("توضیحات امن دوره");
    await page.locator('input[name="priceRial"]').fill("12000000");
    await page.getByRole("button", { name: "ذخیره", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/courses\/.+\/edit\?saved=draft/);

    const created = await fixture.prisma.course.findFirstOrThrow({
      where: { title: courseTitle },
    });
    expect(created.categoryId).toBe(selectedCategory.id);
    await expect(page.locator('select[name="categoryId"]')).toHaveValue(
      selectedCategory.id,
    );

    await page.locator('input[name="title"]').fill(editedTitle);
    await page.getByRole("button", { name: "ذخیره", exact: true }).click();
    await expect
      .poll(
        async () =>
          (
            await fixture.prisma.course.findUniqueOrThrow({
              where: { id: created.id },
            })
          ).categoryId,
      )
      .toBe(selectedCategory.id);

    await page
      .locator('select[name="categoryId"]')
      .selectOption(firstCategory.id);
    await page.getByRole("button", { name: "ذخیره", exact: true }).click();
    await expect
      .poll(
        async () =>
          (
            await fixture.prisma.course.findUniqueOrThrow({
              where: { id: created.id },
            })
          ).categoryId,
      )
      .toBe(firstCategory.id);
    await expect(page).toHaveTitle(/\S/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
  } finally {
    await fixture.prisma.course.deleteMany({
      where: { title: { in: [courseTitle, editedTitle] } },
    });
    await fixture.prisma.mediaAsset.delete({ where: { id: cover.id } });
    await fixture.prisma.courseCategory.deleteMany({
      where: { id: { in: [firstCategory.id, selectedCategory.id] } },
    });
    await fixture.cleanup();
  }
});

test("admin media library is responsive, searchable, and reference-aware", async ({
  context,
  page,
}, testInfo) => {
  const fixture = await createAuthorizedFixture(
    context,
    testInfo.project.name,
    "administrator",
    "8",
  );
  const suffix = projectDigits[testInfo.project.name] ?? "210";
  const searchPrefix = `e2e-media-${suffix}`;
  const unusedStorageKey = `${randomUUID()}.png`;
  const unused = await fixture.prisma.mediaAsset.create({
    data: {
      storageProvider: "test",
      storageKey: unusedStorageKey,
      publicUrl: `/media/${unusedStorageKey}`,
      fileName: `${searchPrefix}-unused.png`,
      mimeType: "image/png",
      fileSize: 4_096,
      width: 320,
      height: 240,
      altText: `تصویر بدون استفاده ${suffix}`,
      status: "READY",
    },
  });
  const usedStorageKey = `${randomUUID()}.webp`;
  const used = await fixture.prisma.mediaAsset.create({
    data: {
      storageProvider: "test",
      storageKey: usedStorageKey,
      publicUrl: `/media/${usedStorageKey}`,
      fileName: `${searchPrefix}-used.webp`,
      mimeType: "image/webp",
      fileSize: 8_192,
      width: 400,
      height: 400,
      altText: `تصویر مدرس ${suffix}`,
      status: "READY",
    },
  });
  const instructor = await fixture.prisma.instructor.create({
    data: {
      displayName: `مدرس رسانه ${suffix}`,
      slug: `media-instructor-${suffix}`,
      status: "DRAFT",
      profileMediaId: used.id,
    },
  });
  try {
    await page.goto(`/admin/media?q=${searchPrefix}`);
    await expect(page.getByRole("heading", { name: "رسانه‌ها" })).toBeVisible();
    await expect(page.getByText("فایل‌های ثبت‌شده")).toBeVisible();
    await expect(page.getByLabel("جستجو")).toBeVisible();
    await expect(page.getByLabel("نوع فایل")).toBeVisible();
    await expect(page.getByLabel("وضعیت")).toBeVisible();
    await expect(page.getByLabel("استفاده")).toBeVisible();
    await expect(page.getByLabel("مرتب‌سازی")).toBeVisible();
    await expect(page.locator('input[name="files"]')).toHaveAttribute(
      "multiple",
      "",
    );
    await expect(
      page.getByText("حداکثر مجموع حجم هر بار ۲۰ مگابایت"),
    ).toBeVisible();
    await expect(page.locator(".media-card")).toHaveCount(2);
    await expect(page.getByText("بدون استفاده").first()).toBeVisible();

    await page.getByRole("link", { name: "فهرست" }).click();
    await expect(page.locator("table.media-list")).toBeVisible();
    await expect(
      page.getByRole("cell", { name: unused.fileName }),
    ).toBeVisible();

    await page.getByRole("link", { name: unused.fileName }).click();
    const unusedDialog = page.getByRole("dialog", {
      name: `جزئیات ${unused.fileName}`,
    });
    await expect(unusedDialog).toBeVisible();
    await expect(
      unusedDialog.getByText("فایل روی فضای ذخیره‌سازی پیدا نشد", {
        exact: false,
      }),
    ).toBeVisible();
    await expect(
      unusedDialog.getByText("این فایل در حال حاضر استفاده نشده است."),
    ).toBeVisible();
    await expect(
      unusedDialog.getByRole("button", { name: "کپی لینک" }),
    ).toBeVisible();
    await expect(
      unusedDialog.getByRole("link", { name: "دانلود" }),
    ).toHaveAttribute("href", `/admin/media/${unused.id}/download`);
    await unusedDialog.getByRole("link", { name: "بستن" }).click();

    await page.getByLabel("جستجو").fill(used.fileName);
    await page.getByRole("button", { name: "اعمال فیلتر" }).click();
    await expect(page.getByRole("link", { name: used.fileName })).toBeVisible();
    await expect(page.getByRole("link", { name: unused.fileName })).toHaveCount(
      0,
    );
    await page.getByRole("link", { name: used.fileName }).click();
    const usedDialog = page.getByRole("dialog", {
      name: `جزئیات ${used.fileName}`,
    });
    await expect(usedDialog.getByText("تصویر مدرس")).toBeVisible();
    await expect(usedDialog.getByText(instructor.displayName)).toBeVisible();
    await expect(
      usedDialog.getByRole("button", { name: "حذف فایل" }),
    ).toBeDisabled();

    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
  } finally {
    await fixture.prisma.instructor.delete({ where: { id: instructor.id } });
    await fixture.prisma.mediaAsset.deleteMany({
      where: { id: { in: [unused.id, used.id] } },
    });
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
