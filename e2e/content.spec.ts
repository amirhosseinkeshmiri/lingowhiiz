import { createHmac, randomBytes } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const suffixes: Record<string, string> = {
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
const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

test("published content is safe and content management remains permission guarded", async ({
  context,
  page,
}, testInfo) => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for content E2E tests.");
  const suffix = suffixes[testInfo.project.name] ?? "210";
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const slug = `phase13-e2e-${suffix}`;
  const draftSlug = `phase13-draft-e2e-${suffix}`;
  const editorPhone = `+989160001${suffix}`;
  const studentPhone = `+989150001${suffix}`;
  await prisma.blogPost.deleteMany({
    where: { slug: { in: [slug, draftSlug] } },
  });
  await prisma.faqItem.deleteMany({
    where: { question: `phase13-e2e-faq-${suffix}` },
  });
  await prisma.testimonial.deleteMany({
    where: { quote: `phase13-e2e-quote-${suffix}` },
  });
  await prisma.user.deleteMany({
    where: { phoneNumber: { in: [editorPhone, studentPhone] } },
  });
  const editorRole = await prisma.role.findUniqueOrThrow({
    where: { key: "content_editor" },
  });
  const [editor, student] = await Promise.all([
    prisma.user.create({
      data: {
        phoneNumber: editorPhone,
        roles: { create: { roleId: editorRole.id } },
      },
    }),
    prisma.user.create({ data: { phoneNumber: studentPhone } }),
  ]);
  const [post, draft, faq, testimonial] = await Promise.all([
    prisma.blogPost.create({
      data: {
        slug,
        title: `مقاله عمومی ${suffix}`,
        excerpt: "خلاصه معتبر مقاله برای آزمون مرورگر عمومی.",
        body: "## تیتر امن\n\n<script>alert(1)</script>\n\n[پیوند خطر](javascript:alert(1))",
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    }),
    prisma.blogPost.create({
      data: {
        slug: draftSlug,
        title: `پیش‌نویس ${suffix}`,
        excerpt: "خلاصه معتبر مقاله پیش‌نویس برای آزمون مرورگر.",
        body: "این بدنه پیش‌نویس نباید در سایت عمومی قابل دسترسی یا مشاهده باشد.",
      },
    }),
    prisma.faqItem.create({
      data: {
        question: `phase13-e2e-faq-${suffix}`,
        answer: "پاسخ عمومی معتبر",
        status: "PUBLISHED",
        sortOrder: 10,
      },
    }),
    prisma.testimonial.create({
      data: {
        quote: `phase13-e2e-quote-${suffix}`,
        displayName: "نام تأییدشده",
        status: "PUBLISHED",
        sortOrder: 10,
      },
    }),
  ]);
  const editorToken = randomBytes(32).toString("base64url");
  const studentToken = randomBytes(32).toString("base64url");
  await prisma.session.createMany({
    data: [
      {
        userId: editor.id,
        tokenHash: tokenHash(editorToken),
        expiresAt: new Date(Date.now() + 300_000),
      },
      {
        userId: student.id,
        tokenHash: tokenHash(studentToken),
        expiresAt: new Date(Date.now() + 300_000),
      },
    ],
  });
  try {
    await context.addCookies([
      {
        name: "lingowhiiz_session",
        value: editorToken,
        url: "http://127.0.0.1:3000",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto("/admin/content/blog");
    await expect(page.getByRole("heading", { name: "مقاله‌ها" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.goto(`/admin/content/blog/${post.id}/edit`);
    await page
      .locator('input[name="title"]')
      .fill(`مقاله ویرایش‌شده ${suffix}`);
    await page.getByRole("button", { name: "ذخیره مقاله" }).click();
    await expect(page.getByRole("status")).toContainText("مقاله ذخیره شد");

    await page.goto("/blog");
    await expect(
      page.getByRole("heading", { name: /مقاله ویرایش‌شده 20[1-9]/ }).first(),
    ).toBeVisible();
    await expect(page.getByText(`پیش‌نویس ${suffix}`)).toHaveCount(0);
    await page.goto(`/blog/${slug}`);
    await expect(page.getByText("<script>alert(1)</script>")).toBeVisible();
    await expect(
      page.locator("script").filter({ hasText: "alert(1)" }),
    ).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const blogSchemas = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const parsedBlogSchemas = blogSchemas.map((value) => JSON.parse(value));
    expect(parsedBlogSchemas.map((value) => value["@type"])).toEqual(
      expect.arrayContaining(["BlogPosting", "BreadcrumbList"]),
    );
    expect(
      parsedBlogSchemas.find((value) => value["@type"] === "BlogPosting")
        ?.publisher?.logo,
    ).toBe("http://127.0.0.1:3000/logo.png");
    if ((testInfo.project.use.viewport?.width ?? 0) === 1280) {
      await page.setViewportSize({ width: 640, height: 400 });
      const zoomMetrics = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(zoomMetrics.scrollWidth).toBeLessThanOrEqual(
        zoomMetrics.clientWidth,
      );
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    await page.goto(`/blog/${draftSlug}`);
    await expect(
      page.getByRole("heading", { name: "صفحه پیدا نشد" }),
    ).toBeVisible();
    await page.goto("/faq");
    const faqSchemas = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(faqSchemas.map((value) => JSON.parse(value)["@type"])).toEqual(
      expect.arrayContaining(["FAQPage", "BreadcrumbList"]),
    );
    const summary = page
      .locator("summary")
      .filter({ hasText: /phase13-e2e-faq-20[1-9]/ })
      .first();
    await expect(summary).toBeVisible();
    await expect(summary).toHaveAttribute("tabindex", "0");
    expect(
      await summary.evaluate(
        (element) => element.getBoundingClientRect().height,
      ),
    ).toBeGreaterThanOrEqual(44);
    await summary.focus();
    await expect(summary).toBeFocused();
    await page.keyboard.press("Enter");
    const openedFaq = summary.locator("xpath=..");
    await expect(openedFaq).toHaveAttribute("open", "");
    await expect(openedFaq.getByText("پاسخ عمومی معتبر")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.goto("/");
    await expect(
      page.getByText(/phase13-e2e-quote-20[1-9]/).first(),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);

    await context.clearCookies();
    await context.addCookies([
      {
        name: "lingowhiiz_session",
        value: studentToken,
        url: "http://127.0.0.1:3000",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto("/admin/content");
    await expect(page).toHaveURL(/\/admin\/unauthorized$/);
  } finally {
    await prisma.auditLog.deleteMany({
      where: { entityId: { in: [post.id, draft.id, faq.id, testimonial.id] } },
    });
    await prisma.blogPost.deleteMany({
      where: { id: { in: [post.id, draft.id] } },
    });
    await prisma.faqItem.deleteMany({ where: { id: faq.id } });
    await prisma.testimonial.deleteMany({ where: { id: testimonial.id } });
    await prisma.user.deleteMany({
      where: { id: { in: [editor.id, student.id] } },
    });
    await prisma.$disconnect();
  }
});
