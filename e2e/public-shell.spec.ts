import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const publicPaths = [
  "/",
  "/about",
  "/courses",
  "/online-courses",
  "/in-person-courses",
  "/instructors",
  "/placement-test",
  "/wheel",
  "/contact",
  "/faq",
  "/blog",
  "/login",
];

test("serves every configured public-shell route and a real 404", async ({
  request,
}) => {
  for (const route of publicPaths)
    expect((await request.get(route)).status(), route).toBe(200);
  expect((await request.get("/route-that-does-not-exist")).status()).toBe(404);
});

test("offers accessible recovery actions on the public 404", async ({
  page,
}) => {
  await page.goto("/route-that-does-not-exist");
  await expect(
    page.getByRole("heading", { name: "صفحه پیدا نشد" }),
  ).toBeVisible();
  const home = page.getByRole("link", { name: "بازگشت به صفحهٔ اصلی" });
  const contact = page.getByRole("link", { name: "ارتباط با ما" });
  await expect(home).toHaveAttribute("href", "/");
  await expect(contact).toHaveAttribute("href", "/contact");
  expect((await home.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  expect((await contact.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test("renders an accessible RTL shell without overflow", async ({ page }) => {
  await page.goto("/blog");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const brand = page
    .getByRole("link", {
      name: /Lingowhiiz — لینگوویز — صفحهٔ اصلی/,
    })
    .first();
  await expect(brand).toBeVisible();
  const logo = brand.locator("img");
  await expect(logo).toHaveAttribute("alt", "");
  await expect(logo).toHaveAttribute("src", /logo\.png/);
  expect(
    await logo.evaluate((image) => (image as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(0);
  const logoBox = await logo.boundingBox();
  const expectedLogoSize = (page.viewportSize()?.width ?? 0) >= 1024 ? 80 : 64;
  expect(logoBox?.width).toBe(expectedLogoSize);
  expect(logoBox?.height).toBe(expectedLogoSize);
  expect((await page.getByRole("banner").boundingBox())?.height).toBeLessThan(
    100,
  );
  await expect(
    page.getByRole("navigation", { name: "مسیر صفحه" }),
  ).toContainText("مجله");
  await expect(
    page
      .getByRole("navigation", { name: "مسیر صفحه" })
      .locator('[aria-current="page"]'),
  ).toHaveText("مجله");
  await expect(page.getByRole("contentinfo")).toBeVisible();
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
});

test("renders only official brand names and metadata", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Lingowhiiz/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /لینگوویز/,
  );
  await expect(
    page.getByRole("banner").getByRole("link", {
      name: "Lingowhiiz — لینگوویز — صفحهٔ اصلی",
    }),
  ).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText("لینگوویز");
  await expect(page.getByLabel("اطلاعیه")).toContainText("لینگوویز");
  const visibleText = await page.locator("body").innerText();
  expect(visibleText).not.toMatch(/Lingowhiz|Lingowiz|لینگوهویز/);
});

test("keeps the polished homepage hero actions accessible without overflow", async ({
  page,
}) => {
  await page.goto("/");
  const title = page.getByRole("heading", {
    level: 1,
    name: /سفر زبان تو از لینگوویز\s+شروع می‌شود/,
  });
  await expect(title).toHaveClass(/home-hero__title/);
  await expect(
    page.getByRole("link", { name: "شروع تعیین سطح" }),
  ).toHaveAttribute("href", "/placement-test");
  await expect(
    page.getByRole("link", { name: "مشاهده دوره‌ها" }),
  ).toHaveAttribute("href", "/courses");
  for (const action of await page.locator(".home-hero__actions a").all())
    expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    ),
  ).toBe(false);

  const brand = page.getByRole("banner").getByRole("link", {
    name: /صفحهٔ اصلی/,
  });
  await expect(brand).toHaveAttribute("href", "/");
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    const login = page.getByRole("banner").getByRole("link", { name: "ورود" });
    await expect(login).toHaveAttribute("href", "/login");
    expect((await login.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  } else {
    const header = page.getByRole("banner");
    await expect(header).toHaveClass(/public-header--solid-mobile/);
    expect(
      await header.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      ),
    ).not.toBe("rgba(0, 0, 0, 0)");
  }
});

test("publishes consistent crawl and social metadata", async ({
  page,
  request,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop-1280",
    "Metadata semantics are viewport-independent.",
  );
  await page.goto("/about");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/about",
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "دربارهٔ ما",
  );

  await page.goto("/login?returnTo=%2Fadmin");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("Sitemap: http://127.0.0.1:3000/sitemap.xml");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("http://127.0.0.1:3000/placement-test");
  expect(sitemap).not.toContain("/account");
  expect(sitemap).not.toContain("/admin");
  expect(sitemap).not.toContain("/branches");

  const logo = await request.get("/logo.png");
  expect(logo.status()).toBe(200);
  expect(logo.headers()["content-type"]).toBe("image/png");
  expect((await logo.body()).byteLength).toBe(98_163);
});

test("mobile menu traps focus, closes with Escape, and restores focus", async ({
  page,
}) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) >= 1024,
    "Mobile navigation is hidden at desktop width",
  );
  await page.goto("/blog");
  const trigger = page.locator(".mobile-menu-trigger");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".mobile-menu-layer")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toHaveAttribute("aria-label", "بستن منو");
  const dialog = page.getByRole("dialog", { name: "منوی اصلی" });
  await expect(dialog).toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.locator("main")).toHaveJSProperty("inert", true);
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  await expect(
    trigger.locator(".mobile-menu-trigger__icon i").nth(1),
  ).toHaveCSS("opacity", "0");
  await expect(dialog.getByRole("link", { name: "مجله" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    dialog.getByRole("link", { name: "شروع تعیین سطح" }),
  ).toHaveAttribute("href", "/placement-test");
  await expect(dialog.locator(".mobile-menu__actions a")).toHaveCount(2);
  await expect(dialog.getByRole("link", { name: "ورود" })).toHaveAttribute(
    "href",
    "/login",
  );
  const menuBox = await page.locator(".mobile-menu").boundingBox();
  expect(menuBox?.x).toBe(0);
  expect(menuBox?.width).toBe(page.viewportSize()?.width);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    ),
  ).toBe(false);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-label", "باز کردن منو");

  await trigger.click();
  await trigger.click();
  await expect(dialog).toBeHidden();

  await trigger.click();
  await dialog.getByRole("link", { name: "ارتباط با ما" }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(dialog).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.locator(".mobile-menu-layer")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await page.goForward();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.locator(".mobile-menu-layer")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
});

test("desktop navigation exposes active route and valid footer links", async ({
  page,
}) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) < 1024,
    "Desktop navigation is hidden below desktop width",
  );
  await page.goto("/blog");
  const navigation = page.getByRole("navigation", { name: "ناوبری اصلی" });
  await expect(navigation.getByRole("link", { name: "مجله" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    navigation.getByRole("link", { name: "تعیین سطح" }),
  ).toHaveAttribute("href", "/placement-test");
  await expect(navigation.getByRole("link", { name: "شعب" })).toHaveCount(0);
  await expect(
    page.getByRole("banner").getByRole("link", { name: "شروع تعیین سطح" }),
  ).toHaveCount(0);
  const navigationCenterOffset = await navigation.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return box.left + box.width / 2 - document.documentElement.clientWidth / 2;
  });
  expect(Math.abs(navigationCenterOffset)).toBeLessThanOrEqual(1);

  for (const width of [1024, 1280, 1366, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const offset = await navigation.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return (
        box.left + box.width / 2 - document.documentElement.clientWidth / 2
      );
    });
    expect(Math.abs(offset), `${width}px`).toBeLessThanOrEqual(1);
    const brandBox = await page
      .getByRole("banner")
      .getByRole("link", { name: /صفحهٔ اصلی/ })
      .boundingBox();
    expect(brandBox?.x ?? -1, `${width}px`).toBeGreaterThanOrEqual(0);
  }
  const footerLinks = await page
    .getByRole("contentinfo")
    .locator("a")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(
    footerLinks.every((href) => href?.startsWith("/") && href !== "#"),
  ).toBe(true);
  expect(footerLinks).not.toContain("/branches");
});

test("remains usable with reduced motion and 200% zoom", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 0) < 1024) {
    const trigger = page.locator(".mobile-menu-trigger");
    await trigger.click();
    await expect(page.locator(".mobile-menu")).toHaveCSS(
      "transition-duration",
      "0s",
    );
    await expect(page.locator(".mobile-menu nav li").first()).toHaveCSS(
      "transition-duration",
      "0s",
    );
    await expect(
      trigger.locator(".mobile-menu-trigger__icon i").first(),
    ).toHaveCSS("transition-duration", "0s");
    await page.keyboard.press("Escape");
  }
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("banner")).toBeVisible();
});
