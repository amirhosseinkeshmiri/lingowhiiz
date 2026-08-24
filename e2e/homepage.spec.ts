import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("renders the truthful RTL homepage and core conversion paths", async ({
  page,
}) => {
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByText("با روشی که واقعاً جواب می‌دهد.", { exact: true }),
  ).toBeVisible();
  await expect(
    main.getByRole("link", { name: "شروع تعیین سطح" }).first(),
  ).toHaveAttribute("href", "/placement-test");
  await expect(
    main.getByRole("link", { name: "مشاهدهٔ دوره‌ها" }).first(),
  ).toHaveAttribute("href", "/courses");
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

test("keeps both hero actions visible, distinct, and large enough", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.locator(".home-hero");
  const primary = hero.getByRole("link", { name: "شروع تعیین سطح" });
  const secondary = hero.getByRole("link", { name: "مشاهدهٔ دوره‌ها" });
  for (const action of [primary, secondary]) {
    const box = await action.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await expect(action).toBeVisible();
  }
  const colors = await secondary.evaluate((element) => {
    const style = getComputedStyle(element);
    return { color: style.color, background: style.backgroundColor };
  });
  expect(colors.color).not.toBe(colors.background);
});
