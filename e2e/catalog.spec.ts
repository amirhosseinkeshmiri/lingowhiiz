import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString)
    throw new Error("DATABASE_URL is required for catalog E2E tests.");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

test("truthful empty and unknown states remain accessible", async ({
  page,
}) => {
  await page.goto("/courses/this-course-does-not-exist");
  await expect(page).toHaveTitle(/پیدا نشد/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto("/branches");
  await expect(
    page.getByRole("heading", { name: "صفحه پیدا نشد" }),
  ).toBeVisible();
  expect((await page.request.get("/branches")).status()).toBe(404);
  expect((await page.request.get("/branches/main-branch")).status()).toBe(404);
});

test("published catalog records are filterable while drafts stay private", async ({
  page,
}, testInfo) => {
  const prisma = database();
  const suffix = testInfo.project.name.replace(/[^a-z0-9]/g, "-");
  const fixtureSuffix = `${suffix}-${testInfo.workerIndex}-${Date.now()}`;
  const categorySlug = `e2e-category-${fixtureSuffix}`;
  const instructorSlug = `e2e-instructor-${fixtureSuffix}`;
  const publishedSlug = `e2e-online-course-${fixtureSuffix}`;
  const draftSlug = `e2e-draft-course-${fixtureSuffix}`;
  const publishedSearch = `آنلاین آزمون ${fixtureSuffix}`;
  const draftSearch = `پیش‌نویس آزمون ${fixtureSuffix}`;
  const branchTitle = `شعبه محرمانه آزمون ${fixtureSuffix}`;
  const instructorMedia = await prisma.mediaAsset.create({
    data: {
      storageProvider: "LOCAL",
      storageKey: `e2e/instructor-${fixtureSuffix}.png`,
      publicUrl: "/logo.png",
      fileName: `instructor-${fixtureSuffix}.png`,
      mimeType: "image/png",
      fileSize: 1_024,
      width: 512,
      height: 512,
      altText: "تصویر مدرس آزمون ایزوله",
      status: "READY",
    },
  });
  const courseMedia = await prisma.mediaAsset.create({
    data: {
      storageProvider: "LOCAL",
      storageKey: `e2e/course-${fixtureSuffix}.png`,
      publicUrl: "/logo.png",
      fileName: `light-book-cover-${fixtureSuffix}.png`,
      mimeType: "image/png",
      fileSize: 1_024,
      width: 900,
      height: 1_200,
      altText: "جلد روشن و بلند کتاب آزمون",
      status: "READY",
    },
  });
  const category = await prisma.courseCategory.create({
    data: {
      key: categorySlug,
      title: "دسته آزمون ایزوله",
      slug: categorySlug,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });
  const instructor = await prisma.instructor.create({
    data: {
      displayName: `مدرس آزمون ایزوله ${fixtureSuffix}`,
      slug: instructorSlug,
      shortBio: "معرفی آزمون",
      biography: "زندگی‌نامه مخصوص آزمون مرورگر",
      profileMediaId: instructorMedia.id,
      status: "PUBLISHED",
      publishedAt: new Date(),
      expertise: { create: { title: "تخصص آزمون" } },
    },
  });
  const branch = await prisma.branch.create({
    data: {
      key: `e2e-branch-${fixtureSuffix}`,
      title: branchTitle,
      slug: `e2e-branch-${fixtureSuffix}`,
      shortDescription: "شعبه منتشرشده فقط برای آزمون نشت داده",
      address: "نشانی محرمانه شعبه آزمون",
      phone: "+982100000000",
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });
  const published = await prisma.course.create({
    data: {
      categoryId: category.id,
      coverMediaId: courseMedia.id,
      title: `دوره ${publishedSearch}`,
      slug: publishedSlug,
      shortDescription:
        "توضیح کوتاه آزمون که برای بررسی خلاصه کارت دوره به اندازه کافی خوانا و مشخص است",
      fullDescription: "توضیح کامل مخصوص آزمون مرورگر",
      descriptionDocument: {
        version: 1,
        blocks: [
          {
            id: "detail-heading",
            type: "heading",
            text: "معرفی کامل دوره",
            bold: true,
            size: "large",
          },
          {
            id: "detail-paragraph",
            type: "paragraph",
            text: "پاراگراف کامل و ساختاریافته مخصوص آزمون مرورگر",
            bold: false,
            size: "normal",
          },
          {
            id: "detail-list",
            type: "bulletList",
            items: ["مورد ساختاریافته آزمون"],
            bold: false,
            size: "normal",
          },
        ],
      },
      goal: "هدف آزمون",
      audience: "مخاطب آزمون",
      pricingType: "CONTACT",
      status: "PUBLISHED",
      publishedAt: new Date(),
      modes: { create: { mode: "ONLINE" } },
      outcomes: { create: { text: "دستاورد آزمون" } },
      books: { create: { title: "کتاب آزمون" } },
      instructors: {
        create: { instructorId: instructor.id, isLead: true },
      },
      schedules: {
        create: {
          branchId: branch.id,
          startDate: new Date("2026-09-05T00:00:00.000Z"),
          endDate: new Date("2026-12-05T00:00:00.000Z"),
          dayOfWeek: 6,
          startMinutes: 1080,
          endMinutes: 1170,
        },
      },
    },
  });
  const draft = await prisma.course.create({
    data: {
      categoryId: category.id,
      title: `دوره ${draftSearch}`,
      slug: draftSlug,
      modes: { create: { mode: "IN_PERSON" } },
    },
  });
  try {
    await page.goto(
      `/courses?mode=ONLINE&q=${encodeURIComponent(publishedSearch)}`,
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    const courseCard = page.locator("article", { hasText: published.title });
    const courseLink = courseCard.getByRole("link");
    await expect(courseLink).toHaveCount(1);
    await expect(courseLink).toHaveAttribute(
      "href",
      `/courses/${publishedSlug}`,
    );
    await expect(
      courseCard.getByRole("heading", { name: published.title }),
    ).toBeVisible();
    await expect(
      courseCard.getByText("توضیح کوتاه آزمون", { exact: false }),
    ).toHaveCount(0);
    const courseCover = courseCard.getByRole("img", {
      name: "جلد روشن و بلند کتاب آزمون",
    });
    await expect(courseCover).toBeVisible();
    expect(
      await courseCover.evaluate((image) => {
        const imageBounds = image.getBoundingClientRect();
        const mediaBounds = image.parentElement!.getBoundingClientRect();
        return {
          mediaRatio: mediaBounds.width / mediaBounds.height,
          objectFit: getComputedStyle(image).objectFit,
          withinMedia:
            imageBounds.width <= mediaBounds.width + 1 &&
            imageBounds.height <= mediaBounds.height + 1,
        };
      }),
    ).toEqual({
      mediaRatio: expect.closeTo(0.75, 2),
      objectFit: "contain",
      withinMedia: true,
    });
    await expect(page.getByText(draft.title)).toHaveCount(0);
    await expect(page.locator('select[name="branch"]')).toHaveCount(0);
    await courseLink.click();
    await expect(page).toHaveTitle(new RegExp(published.title));
    await expect(
      page.getByRole("heading", { name: published.title }),
    ).toBeVisible();
    await expect(page.getByText("دستاورد آزمون")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "معرفی کامل دوره" }),
    ).toBeVisible();
    await expect(
      page.getByText("پاراگراف کامل و ساختاریافته مخصوص آزمون مرورگر"),
    ).toHaveClass(/course-rich-text__body/);
    await expect(page.getByText("مورد ساختاریافته آزمون")).toBeVisible();
    await expect(
      page.getByRole("link", { name: instructor.displayName }),
    ).toBeVisible();
    await expect(page.getByText(branchTitle)).toHaveCount(0);
    await expect(page.getByText("نشانی محرمانه شعبه آزمون")).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const schemas = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const parsedSchemas = schemas.map((value) => JSON.parse(value));
    expect(parsedSchemas.map((value) => value["@type"])).toEqual(
      expect.arrayContaining(["Course", "BreadcrumbList"]),
    );
    expect(
      parsedSchemas.find((value) => value["@type"] === "Course")?.provider
        ?.logo,
    ).toBe("http://127.0.0.1:3000/logo.png");
    expect(JSON.stringify(parsedSchemas)).not.toContain(branchTitle);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);

    await page.goto(`/online-courses?q=${encodeURIComponent(publishedSearch)}`);
    await expect(page.getByText(published.title)).toBeVisible();
    await page.goto(`/in-person-courses?q=${encodeURIComponent(draftSearch)}`);
    await expect(page.getByText(draft.title)).toHaveCount(0);
    await page.goto(`/courses/${draftSlug}`);
    await expect(page).toHaveTitle(/پیدا نشد/);

    await page.goto(
      `/instructors?q=${encodeURIComponent(instructor.displayName)}`,
    );
    const instructorCard = page.locator(".catalog-instructor-grid article", {
      hasText: instructor.displayName,
    });
    const instructorImage = instructorCard.getByRole("img", {
      name: "تصویر مدرس آزمون ایزوله",
    });
    await expect(instructorImage).toBeVisible();
    await expect(instructorCard.getByText("معرفی آزمون")).toHaveCount(0);
    await expect(instructorCard.getByText("تخصص آزمون")).toHaveCount(0);
    await expect(instructorCard.getByText("توضیحات بیشتر")).toBeVisible();
    const instructorLinks = instructorCard.getByRole("link");
    await expect(instructorLinks).toHaveCount(1);
    await expect(instructorLinks).toHaveAttribute(
      "href",
      `/instructors/${instructorSlug}`,
    );
    expect(
      await instructorImage.evaluate((image) => {
        const bounds = image.getBoundingClientRect();
        return {
          isSquare: Math.abs(bounds.width - bounds.height) <= 1,
          objectFit: getComputedStyle(image).objectFit,
        };
      }),
    ).toEqual({ isSquare: true, objectFit: "cover" });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);

    await page.goto(`/instructors/${instructorSlug}`);
    await expect(
      page.getByRole("heading", { name: instructor.displayName }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: published.title }),
    ).toBeVisible();
  } finally {
    await prisma.course.deleteMany({
      where: { id: { in: [published.id, draft.id] } },
    });
    await prisma.instructor.delete({ where: { id: instructor.id } });
    await prisma.mediaAsset.deleteMany({
      where: { id: { in: [instructorMedia.id, courseMedia.id] } },
    });
    await prisma.branch.delete({ where: { id: branch.id } });
    await prisma.courseCategory.delete({ where: { id: category.id } });
    await prisma.$disconnect();
  }
});
