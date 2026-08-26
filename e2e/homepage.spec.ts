import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("renders the truthful RTL homepage and core conversion paths", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const primaryFont = await page
    .locator("html")
    .evaluate((element) => getComputedStyle(element).fontFamily);
  expect(primaryFont).toContain("Vazirmatn");
  expect(await page.evaluate(() => document.fonts.status)).toBe("loaded");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "آکادمی زبان لینگوویز",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "یادگیری وقتی ماندگار می‌شود که برای شما معنا داشته باشد",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "مسیرهای یادگیری محبوب" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "سطح خودت را بشناس؛ مسیر درست را انتخاب کن",
    }),
  ).toBeVisible();
  await expect(page.locator('img[alt=""]')).toHaveCount(7);
});

test("uses valid metadata and conservative structured data", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(
    "آکادمی زبان لینگوویز | یادگیری هوشمند زبان | Lingowhiiz",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /^https?:\/\//,
  );
  const data = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  const structured = JSON.parse(data ?? "{}");
  expect(structured).toMatchObject({
    "@type": "EducationalOrganization",
    name: "لینگوویز",
    alternateName: "Lingowhiiz",
    logo: "http://127.0.0.1:3000/logo.png",
  });
  expect(structured).not.toHaveProperty("address");
  expect(structured).not.toHaveProperty("telephone");
  expect(structured).not.toHaveProperty("aggregateRating");
});

test("contains no fabricated homepage records or broken internal links", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const text = await page.locator("main").innerText();
  expect(text).not.toMatch(/\+500|95%|11 سال|اینستاگرام/);
  const hrefs = await page
    .locator("main a")
    .evaluateAll(
      (links) =>
        [
          ...new Set(
            links.map((link) => link.getAttribute("href")).filter(Boolean),
          ),
        ] as string[],
    );
  expect(hrefs.every((href) => href.startsWith("/") && href !== "#")).toBe(
    true,
  );
  for (const href of hrefs)
    expect((await request.get(href)).status(), href).toBe(200);
});

test("is accessible, reduced-motion safe, and free of horizontal overflow", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    ),
  ).toBe(false);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("keeps the Hero copy minimal and the artwork prominent", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.locator(".home-hero");
  const title = hero.getByRole("heading", {
    level: 1,
    name: "آکادمی زبان لینگوویز",
  });
  const art = hero.locator(".home-hero__art");
  await expect(title).toBeVisible();
  await expect(art.locator("img")).toBeVisible();
  await expect(hero.locator(".home-hero__content > *")).toHaveCount(1);
  await expect(hero.locator("p, a, ul, ol")).toHaveCount(0);
  expect(
    await title.evaluate((element) =>
      Number(getComputedStyle(element).fontWeight),
    ),
  ).toBeGreaterThanOrEqual(700);

  const artBox = await art.boundingBox();
  const stageBox = await hero.locator(".home-hero__stage").boundingBox();
  expect(artBox?.width ?? 0).toBeGreaterThan((stageBox?.width ?? 0) * 0.8);

  if ((page.viewportSize()?.width ?? 0) < 720) {
    const titleBox = await title.boundingBox();
    expect(titleBox?.y).toBeLessThan(artBox?.y ?? 0);
  }
});

test("reveals Quick Actions in the initial desktop viewport", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop-1280",
    "One project covers the explicit viewport-height matrix.",
  );

  const targets = [
    { width: 1280, height: 720, minimumVisible: 100 },
    { width: 1366, height: 768, minimumVisible: 110 },
    { width: 1440, height: 900, minimumVisible: 170 },
    { width: 1536, height: 864, minimumVisible: 140 },
    { width: 1920, height: 1080, minimumVisible: 190 },
  ];

  for (const target of targets) {
    await page.setViewportSize(target);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const metrics = await page.evaluate(() => {
      const hero = document
        .querySelector(".home-hero")
        ?.getBoundingClientRect();
      const quickActions = document
        .querySelector(".home-quick-actions__grid")
        ?.getBoundingClientRect();
      return {
        heroBottom: hero?.bottom ?? Number.POSITIVE_INFINITY,
        quickActionsVisible: quickActions
          ? Math.max(
              0,
              Math.min(innerHeight, quickActions.bottom) -
                Math.max(0, quickActions.top),
            )
          : 0,
        overflow:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      };
    });

    expect(
      metrics.heroBottom,
      `${target.width}x${target.height}`,
    ).toBeLessThanOrEqual(target.height);
    expect(
      metrics.quickActionsVisible,
      `${target.width}x${target.height}`,
    ).toBeGreaterThanOrEqual(target.minimumVisible);
    expect(metrics.overflow, `${target.width}x${target.height}`).toBe(false);
  }
});
