import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString)
    throw new Error("DATABASE_URL is required for course detail E2E tests.");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

test("premium course detail remains truthful, accessible and responsive", async ({
  page,
}, testInfo) => {
  const prisma = database();
  const suffix =
    `${testInfo.project.name}-${testInfo.workerIndex}-${Date.now()}`
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-");
  const category = await prisma.courseCategory.create({
    data: {
      key: `detail-category-${suffix}`,
      title: "دسته واقعی دوره",
      slug: `detail-category-${suffix}`,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });
  const language = await prisma.courseLanguage.create({
    data: {
      title: "انگلیسی",
      slug: `detail-language-${suffix}`,
      isActive: true,
    },
  });
  const cover = await prisma.mediaAsset.create({
    data: {
      storageProvider: "LOCAL",
      storageKey: `detail-cover-${suffix}.png`,
      publicUrl: "/logo.png",
      fileName: `light-tall-cover-${suffix}.png`,
      mimeType: "image/png",
      fileSize: 1_024,
      width: 900,
      height: 1_200,
      altText: "جلد روشن دوره آزمایشی",
      status: "READY",
    },
  });
  const course = await prisma.course.create({
    data: {
      categoryId: category.id,
      languageId: language.id,
      coverMediaId: cover.id,
      title:
        "دوره جامع و کاربردی زبان انگلیسی برای ارتباط مؤثر در موقعیت‌های گوناگون",
      slug: `premium-course-detail-${suffix}`,
      shortDescription:
        "معرفی کوتاه و واقعی دوره که با عنوان بلند، رفتار واکنش‌گرا و خوانایی صفحه را بررسی می‌کند.",
      descriptionDocument: {
        version: 1,
        blocks: [
          {
            id: "long-heading",
            type: "heading",
            text: "معرفی ساختاریافته دوره",
            bold: true,
            size: "large",
          },
          {
            id: "long-paragraph",
            type: "paragraph",
            text: "این متن بلند از داده واقعی همان رکورد آزمایشی خوانده می‌شود تا ریتم پاراگراف، اندازه خوانا و رفتار صفحه در محتوای طولانی بدون تولید اطلاعات ساختگی بررسی شود. ادامه متن نیز فقط برای سنجش چیدمان و حفظ عرض مناسب مطالعه در نمایشگرهای بزرگ و کوچک ثبت شده است.",
            bold: false,
            size: "normal",
          },
          {
            id: "long-list",
            type: "bulletList",
            items: ["مورد واقعی نخست", "مورد واقعی دوم"],
            bold: false,
            size: "normal",
          },
        ],
      },
      goal: "هدف واقعی رکورد آزمایشی",
      audience: "مخاطب واقعی رکورد آزمایشی",
      level: "سطح میانی",
      durationText: "سه ماه",
      sessionCount: 24,
      pricingType: "CONTACT",
      status: "PUBLISHED",
      publishedAt: new Date(),
      modes: { create: [{ mode: "ONLINE" }, { mode: "IN_PERSON" }] },
      outcomes: { create: [{ text: "دستاورد واقعی دوره" }] },
      syllabusItems: {
        create: [
          {
            title: "سرفصل دارای توضیح",
            description: "توضیح واقعی سرفصل",
          },
        ],
      },
    },
  });

  try {
    await page.goto(`/courses/${course.slug}`);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      course.title,
    );
    const hero = page.locator(".catalog-detail__hero");
    const coverImage = hero.getByRole("img", { name: "جلد روشن دوره آزمایشی" });
    await expect(coverImage).toBeVisible();
    await expect(hero.getByRole("link", { name: "انگلیسی" })).toBeVisible();
    await expect(hero.getByText("دسته واقعی دوره")).toBeVisible();
    await expect(
      hero.getByText(
        "معرفی کوتاه و واقعی دوره که با عنوان بلند، رفتار واکنش‌گرا و خوانایی صفحه را بررسی می‌کند.",
      ),
    ).toBeVisible();
    await expect(hero.getByText(/این متن بلند از داده واقعی/)).toHaveCount(0);
    const descriptionLink = hero.getByRole("link", {
      name: "مشاهده توضیحات کامل",
    });
    await expect(descriptionLink).toHaveAttribute(
      "href",
      "#course-description",
    );
    const descriptionSection = page.locator("#course-description");
    await expect(descriptionSection).toContainText(
      "ادامه متن نیز فقط برای سنجش چیدمان",
    );
    await expect(hero.getByText(/آنلاین.*حضوری|حضوری.*آنلاین/)).toBeVisible();
    await expect(hero.getByText("سه ماه · ۲۴ جلسه")).toBeVisible();
    await expect(
      hero.getByRole("link", { name: "شروع تعیین سطح" }),
    ).toHaveAttribute("href", "/placement-test");
    await expect(
      hero.getByRole("link", { name: "درخواست مشاوره" }),
    ).toHaveAttribute("href", "/contact");
    await expect(page.getByText("معرفی ساختاریافته دوره")).toBeVisible();
    await expect(page.getByText("دستاورد واقعی دوره")).toBeVisible();
    await expect(page.getByText("سرفصل دارای توضیح")).toBeVisible();
    await expect(page.getByRole("heading", { name: /مهارت/ })).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: /پرسش|سؤالات/ }),
    ).toHaveCount(0);
    await expect(page.getByRole("link", { name: /خرید|پرداخت/ })).toHaveCount(
      0,
    );

    expect(
      await coverImage.evaluate((image) => {
        const frame = image.parentElement!.getBoundingClientRect();
        return {
          frameRatio: frame.width / frame.height,
          objectFit: getComputedStyle(image).objectFit,
        };
      }),
    ).toEqual({
      frameRatio: expect.closeTo(0.75, 2),
      objectFit: "contain",
    });

    const viewportWidth = page.viewportSize()!.width;
    const content = hero.locator(".catalog-detail__hero-content");
    const coverStage = hero.locator(".catalog-detail__cover-stage");
    const coverFrame = hero.locator(".catalog-detail__cover-frame");
    const [contentBox, coverBox] = await Promise.all([
      content.boundingBox(),
      coverStage.boundingBox(),
    ]);
    expect(contentBox).not.toBeNull();
    expect(coverBox).not.toBeNull();
    if (viewportWidth >= 1024) {
      expect(Math.abs(contentBox!.x - coverBox!.x)).toBeGreaterThan(100);
    } else {
      expect(contentBox!.y).toBeGreaterThan(coverBox!.y + coverBox!.height);
      expect((await coverFrame.boundingBox())!.width).toBeLessThanOrEqual(240);
    }

    const sidebar = page.locator(".catalog-detail__sidebar");
    if (viewportWidth >= 1120) {
      await expect(sidebar).toBeVisible();
      expect(
        await sidebar
          .locator(".catalog-detail__sidebar-card")
          .evaluate((element) => getComputedStyle(element).position),
      ).toBe("sticky");
    } else {
      await expect(sidebar).toBeHidden();
    }

    const primaryCta = hero.getByRole("link", { name: "شروع تعیین سطح" });
    const primaryBox = await primaryCta.boundingBox();
    expect(primaryBox!.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await descriptionLink.click();
    await expect(page).toHaveURL(/#course-description$/);
    const offsetFromStickyHeader = async () =>
      descriptionSection.evaluate((section) => {
        const header = document.querySelector(".public-header");
        if (!header) throw new Error("Public header was not rendered.");
        return (
          section.getBoundingClientRect().top -
          header.getBoundingClientRect().bottom
        );
      });
    await expect.poll(offsetFromStickyHeader).toBeLessThanOrEqual(40);
    expect(await offsetFromStickyHeader()).toBeGreaterThanOrEqual(0);
  } finally {
    await prisma.course.delete({ where: { id: course.id } });
    await prisma.mediaAsset.delete({ where: { id: cover.id } });
    await prisma.courseLanguage.delete({ where: { id: language.id } });
    await prisma.courseCategory.delete({ where: { id: category.id } });
    await prisma.$disconnect();
  }
});
