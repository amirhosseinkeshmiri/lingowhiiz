import { createHmac, randomBytes } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

test("authors a realistic German A1 course through Draft, reload, Publish, and public detail", async ({
  context,
  page,
}, testInfo) => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for German Course E2E.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const suffix =
    `${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`
      .replace(/[^a-z0-9-]/g, "")
      .slice(-50);
  const preserveDevelopmentCourse =
    process.env.PRESERVE_DEVELOPMENT_GERMAN_COURSE === "true";
  const slug = preserveDevelopmentCourse
    ? "german-a1-starten-wir"
    : `german-a1-e2e-${suffix}`;
  const categoryKey = preserveDevelopmentCourse
    ? "german-language"
    : `german-e2e-${suffix}`;
  const phoneNumber = `+989${randomBytes(4)
    .readUInt32BE(0)
    .toString()
    .padStart(9, "0")
    .slice(-9)}`;
  const role = await prisma.role.findUniqueOrThrow({
    where: { key: "administrator" },
  });
  const token = randomBytes(32).toString("base64url");
  let category = await prisma.courseCategory.findUnique({
    where: { key: categoryKey },
  });
  if (!preserveDevelopmentCourse) {
    category = await prisma.courseCategory.create({
      data: {
        key: categoryKey,
        title: "زبان آلمانی آزمون",
        slug: categoryKey,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
  }
  const media = preserveDevelopmentCourse
    ? null
    : await prisma.mediaAsset.create({
        data: {
          storageProvider: "test",
          storageKey: `${randomBytes(16).toString("hex")}.png`,
          publicUrl: "/logo.png",
          fileName: `german-course-${suffix}.png`,
          mimeType: "image/png",
          fileSize: 98_163,
          width: 500,
          height: 500,
          altText: "نشانه تصویری دوره زبان آلمانی سطح A1",
          status: "READY",
        },
      });
  const user = await prisma.user.create({
    data: {
      phoneNumber,
      roles: { create: { roleId: role.id } },
      sessions: {
        create: {
          tokenHash: tokenHash(token),
          expiresAt: new Date(Date.now() + 600_000),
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
    if (!category) {
      await page.goto("/admin/course-categories");
      const createCategory = page.locator(".catalog-category-form").first();
      await createCategory.locator('input[name="key"]').fill(categoryKey);
      await createCategory.locator('input[name="title"]').fill("زبان آلمانی");
      await createCategory
        .locator('input[name="slug"]')
        .fill("german-language");
      await createCategory
        .locator('textarea[name="shortDescription"]')
        .fill("دوره‌های زبان آلمانی از سطح پایه تا پیشرفته.");
      await createCategory
        .locator('select[name="status"]')
        .selectOption("PUBLISHED");
      await createCategory.getByRole("button", { name: "ساخت دسته" }).click();
      await expect(page.getByText("دسته‌بندی ذخیره شد.")).toBeVisible();
      category = await prisma.courseCategory.findUniqueOrThrow({
        where: { key: categoryKey },
      });
    }
    await page.goto("/admin/courses/new");
    await page
      .locator('input[name="title"]')
      .fill("دوره زبان آلمانی A1 با کتاب Starten wir!");
    await page.locator('input[name="slug"]').fill(slug);
    await page.locator('select[name="categoryId"]').selectOption(category.id);
    await page.locator('input[name="modes"][value="ONLINE"]').check();
    await page
      .locator('textarea[name="shortDescription"]')
      .fill(
        "شروع یادگیری زبان آلمانی از پایه با تمرکز بر مکالمات روزمره، واژگان کاربردی، تلفظ و ساختارهای اصلی سطح A1.",
      );
    await page.locator('input[name="language"]').fill("آلمانی");
    await page.locator('input[name="level"]').fill("A1");
    await page
      .locator('input[name="durationText"]')
      .fill("۱۲ هفته، هفته‌ای دو جلسه ۹۰ دقیقه‌ای");
    await page.locator('input[name="sessionCount"]').fill("۲۴");
    await page.locator('input[name="capacity"]').fill("۱۲");
    await page.locator('select[name="pricingType"]').selectOption("FIXED");
    await page.locator('input[name="priceMinor"]').fill("۶۹٬۰۰۰٬۰۰۰");
    await page
      .locator('textarea[name="fullDescription"]')
      .fill(
        "این دوره برای زبان‌آموزانی طراحی شده است که یادگیری زبان آلمانی را از پایه آغاز می‌کنند. کتاب Starten wir! A1 مرجع آموزشی اصلی دوره است و محتوای کلاس با توضیح مدرس و تمرین هدایت‌شده تکمیل می‌شود.\n\nدر هر جلسه، مکالمه، شنیدار، واژگان و دستور زبان به‌صورت پیوسته تمرین می‌شوند. تکلیف و مرور منظم نیز به تثبیت آموخته‌ها کمک می‌کند.",
      );
    await page
      .locator('textarea[name="goal"]')
      .fill(
        "ایجاد پایه‌ای منظم در زبان آلمانی و رساندن زبان‌آموز به توانایی برقراری ارتباط ساده و کاربردی در موقعیت‌های روزمره سطح A1.",
      );
    await page
      .locator('textarea[name="audience"]')
      .fill(
        "مبتدیان کامل، زبان‌آموزان با دانش بسیار محدود آلمانی و افرادی که برای ادامه مسیر در سطح A2 آماده می‌شوند.",
      );
    await page
      .locator('textarea[name="outcomes"]')
      .fill(
        [
          "معرفی خود و دیگران و استفاده از احوال‌پرسی مناسب",
          "درک و بیان اطلاعات شخصی پایه",
          "گفت‌وگوی ساده درباره خانواده",
          "توصیف برنامه روزانه با فعل‌های پرکاربرد",
          "بیان ساعت، روزهای هفته و تاریخ",
          "استفاده از عددها، قیمت‌ها و مقدارهای پایه",
          "سفارش ساده غذا و نوشیدنی",
          "خرید روزمره و پرسیدن قیمت",
          "توصیف خانه، اتاق‌ها و وسایل رایج",
          "پرسیدن و فهمیدن مسیرهای ساده شهری",
          "استفاده از واژگان پایه حمل‌ونقل",
          "تنظیم قرارهای ساده",
          "گفت‌وگوی پایه درباره کار و تحصیل",
          "صحبت درباره سرگرمی‌ها و اوقات فراغت",
          "درک ساختارهای رایج جمله در سطح A1",
          "پرسیدن و پاسخ‌دادن به پرسش‌های روزمره ساده",
          "آمادگی برای ادامه مسیر یادگیری در سطح A2",
        ].join("\n"),
      );

    await page.getByText("جزئیات آموزشی و مدرس‌ها").click();
    await page.locator('textarea[name="books"]').fill("Starten wir! A1");
    await page
      .locator('textarea[name="prerequisites"]')
      .fill("نیازی به دانش قبلی زبان آلمانی نیست.");
    await page
      .locator('textarea[name="syllabus"]')
      .fill(
        [
          "صداها، الفبا، احوال‌پرسی و معرفی",
          "اطلاعات شخصی، کشورها، زبان‌ها و شغل‌ها",
          "عددها، شماره تلفن و نشانی",
          "خانواده و روابط",
          "برنامه روزانه و فعل‌های پرکاربرد",
          "ساعت، روزهای هفته، تاریخ و قرارها",
          "غذا و نوشیدنی",
          "رستوران و سفارش ساده",
          "خرید، قیمت، مقدار و درخواست‌های پایه",
          "خانه، اتاق‌ها و وسایل روزمره",
          "مکان‌های شهری و پرسیدن مسیر",
          "حمل‌ونقل و موقعیت‌های ساده سفر",
          "کار و تحصیل",
          "اوقات فراغت و سرگرمی‌ها",
          "آب‌وهوا و برنامه‌های ساده",
          "جمع‌بندی دستور زبان پایه A1",
          "مرور مهارت‌های گفتاری و شنیداری",
          "مرور نهایی A1 و راهنمای ادامه مسیر",
        ].join("\n"),
      );

    await page.getByText("برنامهٔ کلاس و شعبه‌ها").click();
    for (const day of ["2", "4"]) {
      await page.getByRole("button", { name: "افزودن برنامهٔ کلاس" }).click();
      const index =
        (await page.locator('input[name="scheduleStartDate"]').count()) - 1;
      await page
        .locator('input[name="scheduleStartDate"]')
        .nth(index)
        .fill(day === "2" ? "2026-09-01" : "2026-09-03");
      await page
        .locator('input[name="scheduleEndDate"]')
        .nth(index)
        .fill("2026-11-26");
      await page
        .locator('select[name="scheduleDayOfWeek"]')
        .nth(index)
        .selectOption(day);
      await page
        .locator('input[name="scheduleStartTime"]')
        .nth(index)
        .fill("18:00");
      await page
        .locator('input[name="scheduleEndTime"]')
        .nth(index)
        .fill("19:30");
    }

    await page.getByText("رسانه، گالری و SEO").click();
    if (media)
      await page.locator('select[name="coverMediaId"]').selectOption(media.id);
    await page
      .locator('input[name="seoTitle"]')
      .fill("دوره آلمانی A1 با Starten wir!");
    await page
      .locator('input[name="seoDescription"]')
      .fill(
        "آموزش پایه زبان آلمانی سطح A1 با تمرکز بر ارتباط روزمره، واژگان، شنیدار و دستور زبان.",
      );

    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(page).toHaveURL(/\/admin\/courses\/[^/]+\/edit\?saved=draft/);
    await page.reload();
    await expect(page.locator('input[name="capacity"]')).toHaveValue("12");
    await expect(page.locator('input[name="priceMinor"]')).toHaveValue(
      "69000000",
    );
    await expect(page.locator('input[name="scheduleStartDate"]')).toHaveCount(
      2,
    );
    await page
      .locator('textarea[name="registrationInstructions"]')
      .fill(
        "برای بررسی زمان‌بندی و ثبت‌نام با مشاوران لینگوویز در ارتباط باشید.",
      );
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(page.getByText("پیش‌نویس دوره ذخیره شد.")).toBeVisible();
    await page.getByRole("button", { name: "انتشار", exact: true }).click();
    await expect(page.getByText("دوره با موفقیت منتشر شد.")).toBeVisible();
    const publishedOutcomes = page.locator('textarea[name="outcomes"]');
    const replacementOutcome =
      "معرفی خود و دیگران با احوال‌پرسی مناسب در موقعیت‌های روزمره";
    await publishedOutcomes.fill(
      (await publishedOutcomes.inputValue()).replace(
        "معرفی خود و دیگران و استفاده از احوال‌پرسی مناسب",
        replacementOutcome,
      ),
    );
    await page.getByRole("button", { name: "ذخیره تغییرات منتشرشده" }).click();
    await expect(
      page.getByText("تغییرات دوره منتشرشده ذخیره شد."),
    ).toBeVisible();

    await page.goto(`/courses/${slug}`);
    await expect(
      page.getByRole("heading", {
        name: "دوره زبان آلمانی A1 با کتاب Starten wir!",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Starten wir! A1", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("شعب", { exact: true })).toHaveCount(0);
    await expect(page.getByText(replacementOutcome)).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    const saved = await prisma.course.findUniqueOrThrow({
      where: { slug },
      include: { schedules: true, outcomes: true, syllabusItems: true },
    });
    expect(saved).toMatchObject({
      status: "PUBLISHED",
      language: "آلمانی",
      level: "A1",
      sessionCount: 24,
      capacity: 12,
      priceMinor: 69_000_000n,
      coverMediaId: media?.id ?? null,
    });
    expect(saved.schedules).toHaveLength(2);
    expect(saved.outcomes).toHaveLength(17);
    expect(saved.syllabusItems.length).toBeGreaterThanOrEqual(18);
  } finally {
    if (!preserveDevelopmentCourse) {
      await prisma.course.deleteMany({ where: { slug } });
      if (media) await prisma.mediaAsset.delete({ where: { id: media.id } });
      if (category)
        await prisma.courseCategory.delete({ where: { id: category.id } });
    }
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});
