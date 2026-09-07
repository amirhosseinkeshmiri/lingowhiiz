import { createHmac, randomBytes } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

test("authors a simplified German course with separate language and category", async ({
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
  const categoryKey = preserveDevelopmentCourse
    ? "adults"
    : `adults-e2e-${suffix}`;
  const languageSlug = preserveDevelopmentCourse
    ? "german"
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
  let language = await prisma.courseLanguage.findUnique({
    where: { slug: languageSlug },
  });
  if (!preserveDevelopmentCourse) {
    category = await prisma.courseCategory.create({
      data: {
        key: categoryKey,
        title: "بزرگسالان آزمون",
        slug: categoryKey,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
    language = await prisma.courseLanguage.create({
      data: {
        title: "آلمانی آزمون",
        slug: languageSlug,
        imagePath: "/images/langs/deutch.svg.webp",
        isActive: true,
      },
    });
  }
  const existingMedia = preserveDevelopmentCourse
    ? await prisma.mediaAsset.findFirst({
        where: {
          status: "READY",
          mimeType: { startsWith: "image/" },
          OR: [{ isDecorative: true }, { altText: { not: null } }],
        },
        orderBy: { createdAt: "asc" },
      })
    : null;
  const media =
    existingMedia ??
    (await prisma.mediaAsset.create({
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
    }));
  const createdMedia = !existingMedia;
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
  let courseId: string | undefined;

  try {
    if (!category) {
      await page.goto("/admin/course-categories");
      const createCategory = page.locator(".catalog-category-form").first();
      await createCategory.locator('input[name="key"]').fill(categoryKey);
      await createCategory.locator('input[name="title"]').fill("بزرگسالان");
      await createCategory.locator('input[name="slug"]').fill("adults");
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
    if (!language) {
      await page.goto("/admin/course-languages");
      const createLanguage = page.locator(".catalog-category-form").first();
      await createLanguage.locator('input[name="title"]').fill("آلمانی");
      await createLanguage.locator('input[name="slug"]').fill(languageSlug);
      await createLanguage
        .locator('select[name="imagePath"]')
        .selectOption("/images/langs/deutch.svg.webp");
      await createLanguage
        .locator('select[name="status"]')
        .selectOption("ACTIVE");
      await createLanguage.getByRole("button", { name: "ساخت زبان" }).click();
      await expect(page.getByText("زبان دوره ذخیره شد.")).toBeVisible();
      language = await prisma.courseLanguage.findUniqueOrThrow({
        where: { slug: languageSlug },
      });
    }

    const title = `دوره زبان آلمانی A1 با کتاب Starten wir! ${suffix}`;
    const description =
      "شروع یادگیری زبان آلمانی از پایه با تمرکز بر مکالمات روزمره، واژگان کاربردی، تلفظ و ساختارهای اصلی سطح A1.";
    await page.goto("/admin/courses/new");
    await page.locator('input[name="title"]').fill(title);
    await page.locator('select[name="languageId"]').selectOption(language.id);
    await page.locator('select[name="categoryId"]').selectOption(category.id);
    await page.locator('select[name="coverMediaId"]').selectOption(media.id);
    await page.getByLabel("متن بند", { exact: false }).fill(description);
    await page.locator('input[name="priceRial"]').fill("69000000");
    await page.getByRole("button", { name: "ذخیره", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/courses\/[^/]+\/edit\?saved=draft/);

    const savedDraft = await prisma.course.findFirstOrThrow({
      where: { title },
    });
    courseId = savedDraft.id;
    expect(savedDraft.languageId).toBe(language.id);
    expect(savedDraft.categoryId).toBe(category.id);
    await page.reload();
    await expect(page.locator('select[name="languageId"]')).toHaveValue(
      language.id,
    );
    await expect(page.locator('select[name="categoryId"]')).toHaveValue(
      category.id,
    );
    await expect(page.locator('input[name="priceRial"]')).toHaveValue(
      "69000000",
    );

    await page.getByRole("button", { name: "انتشار", exact: true }).click();
    await expect(page.getByText("دوره با موفقیت منتشر شد.")).toBeVisible();
    const published = await prisma.course.findUniqueOrThrow({
      where: { id: savedDraft.id },
    });
    expect(published).toMatchObject({
      status: "PUBLISHED",
      languageId: language.id,
      categoryId: category.id,
      coverMediaId: media.id,
      priceRial: 69_000_000n,
    });

    await page.goto(`/courses/${published.slug}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByText(description)).toBeVisible();
    await page.goto(`/courses/language/${language.slug}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
  } finally {
    if (!preserveDevelopmentCourse && courseId)
      await prisma.course.delete({ where: { id: courseId } });
    if (!preserveDevelopmentCourse) {
      if (createdMedia)
        await prisma.mediaAsset.delete({ where: { id: media.id } });
      if (category)
        await prisma.courseCategory.delete({ where: { id: category.id } });
      if (language)
        await prisma.courseLanguage.delete({ where: { id: language.id } });
    }
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});
