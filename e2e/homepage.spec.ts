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
      name: /سفر زبان تو از لینگوویز\s+شروع می‌شود/,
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
  await expect(
    page.getByRole("heading", { name: "زبان‌های ما" }),
  ).toBeVisible();
});

test("uses the refined homepage order and static language marquee", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".home-quick-actions")).toHaveCount(0);

  const order = await page.evaluate(() => {
    const position = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect().top ??
      Number.POSITIVE_INFINITY;
    return {
      hero: position(".home-hero"),
      languages: position(".home-languages"),
      learning: position(".home-learning-paths"),
      experience: position(".home-experience"),
      placement: position(".home-placement"),
      why: position(".home-why"),
      trust: position(".home-trust"),
      faq: position(".home-faq"),
      final: position(".home-final"),
    };
  });
  expect(Object.values(order)).toEqual(
    [...Object.values(order)].sort((first, second) => first - second),
  );

  const languageCards = page.getByLabel(/مشاهده دوره‌های زبان/);
  await expect(languageCards).toHaveCount(8);
  for (const card of await languageCards.all()) {
    await expect(card).toHaveAttribute("href", "/courses");
  }
  await expect(
    page.locator('.home-languages__group[aria-hidden="true"]'),
  ).toHaveCount(1);

  const announcement = page.getByLabel("اطلاعیه");
  await expect(announcement).toContainText("مسیر یادگیری");
  await expect(announcement.locator("a")).toHaveCount(0);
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

test("keeps the Hero foreground static over the responsive slideshow", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.locator(".home-hero");
  const title = hero.getByRole("heading", {
    level: 1,
    name: /سفر زبان تو از لینگوویز\s+شروع می‌شود/,
  });
  const art = hero.locator(".home-hero__art");
  await expect(title).toBeVisible();
  await expect(art.locator("picture")).toHaveCount(2);
  await expect(hero.locator(".home-hero__content > *")).toHaveCount(4);
  await expect(
    hero.getByText("با یک نقشه راه روشن", { exact: false }),
  ).toBeVisible();
  await expect(
    hero.getByRole("list", { name: "زبان‌های آموزشی" }),
  ).toBeVisible();
  await expect(
    hero.getByRole("link", { name: "شروع تعیین سطح" }),
  ).toHaveAttribute("href", "/placement-test");
  await expect(
    hero.getByRole("link", { name: "مشاهده دوره‌ها" }),
  ).toHaveAttribute("href", "/courses");
  expect(
    await title.evaluate((element) =>
      Number(getComputedStyle(element).fontWeight),
    ),
  ).toBeGreaterThanOrEqual(700);

  const artBox = await art.boundingBox();
  const stageBox = await hero.locator(".home-hero__stage").boundingBox();
  const viewportWidth = page.viewportSize()?.width ?? 0;
  expect(stageBox?.x ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(1);
  expect(Math.abs((stageBox?.width ?? 0) - viewportWidth)).toBeLessThanOrEqual(
    1,
  );
  expect(artBox?.width ?? 0).toBeGreaterThan((stageBox?.width ?? 0) * 0.8);

  const initialContentBox = await hero
    .locator(".home-hero__content")
    .boundingBox();
  const firstSlide = art.locator('[data-slide="1"]');
  const secondSlide = art.locator('[data-slide="2"]');
  await expect(firstSlide).toHaveAttribute("data-active", "true");
  await expect(secondSlide).toHaveAttribute("data-active", "false");
  const initialSource = await firstSlide
    .locator("img")
    .evaluate((image: HTMLImageElement) => image.currentSrc);
  expect(initialSource).toContain(
    (page.viewportSize()?.width ?? 0) < 720 ? "mobilehero1" : "Hero1",
  );
  await expect(secondSlide).toHaveAttribute("data-active", "true", {
    timeout: 7_000,
  });
  await expect(firstSlide).toHaveAttribute("data-active", "true", {
    timeout: 7_000,
  });
  expect(await hero.locator(".home-hero__content").boundingBox()).toEqual(
    initialContentBox,
  );
  expect(
    await art
      .locator("img")
      .evaluateAll((images: HTMLImageElement[]) =>
        images.every((image) => image.complete && image.naturalWidth > 0),
      ),
  ).toBe(true);
});

test("uses a complete first-viewport Hero across the responsive matrix", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop-1280",
    "One project covers the explicit viewport-height matrix.",
  );

  const targets = [
    { width: 320, height: 800 },
    { width: 375, height: 812 },
    { width: 390, height: 844 },
    { width: 414, height: 896 },
    { width: 768, height: 1024 },
    { width: 1280, height: 720 },
    { width: 1366, height: 768 },
    { width: 1440, height: 900 },
    { width: 1536, height: 864 },
    { width: 1920, height: 1080 },
  ];

  for (const target of targets) {
    await page.setViewportSize(target);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const metrics = await page.evaluate(() => {
      const hero = document
        .querySelector(".home-hero")
        ?.getBoundingClientRect();
      const languages = document
        .querySelector(".home-languages")
        ?.getBoundingClientRect();
      const header = document
        .querySelector(".public-header")
        ?.getBoundingClientRect();
      const title = document
        .querySelector("#home-title")
        ?.getBoundingClientRect();
      return {
        heroLeft: hero?.left ?? Number.POSITIVE_INFINITY,
        heroRight: hero?.right ?? Number.NEGATIVE_INFINITY,
        heroTop: hero?.top ?? Number.POSITIVE_INFINITY,
        heroBottom: hero?.bottom ?? Number.POSITIVE_INFINITY,
        languagesTop: languages?.top ?? Number.POSITIVE_INFINITY,
        headerBottom: header?.bottom ?? Number.POSITIVE_INFINITY,
        titleTop: title?.top ?? 0,
        overflow:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      };
    });

    expect(metrics.heroTop, `${target.width}x${target.height}`).toBeGreaterThan(
      0,
    );
    expect(
      Math.abs(metrics.heroLeft),
      `${target.width}x${target.height}`,
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(metrics.heroRight - target.width),
      `${target.width}x${target.height}`,
    ).toBeLessThanOrEqual(1);
    expect(Math.abs(metrics.heroBottom - target.height)).toBeLessThanOrEqual(2);
    expect(metrics.languagesTop).toBeGreaterThanOrEqual(metrics.heroBottom - 1);
    expect(metrics.titleTop).toBeGreaterThanOrEqual(metrics.headerBottom - 1);
    expect(metrics.overflow, `${target.width}x${target.height}`).toBe(false);
  }
});

test("keeps the homepage header transparent at top and readable after scroll", async ({
  page,
}) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header).not.toHaveAttribute("data-scrolled", "");
  await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  await page.evaluate(() => window.scrollTo(0, 300));
  await expect(header).toHaveAttribute("data-scrolled", "");
  await expect(header).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});
