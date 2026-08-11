import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("renders the truthful RTL homepage and core conversion paths", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByText("Beyond Borders, Beyond Languages", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "شروع مسیر تعیین سطح" }),
  ).toHaveAttribute("href", "/placement-test");
  await expect(
    page.getByRole("link", { name: "آشنایی با دوره‌ها" }),
  ).toHaveAttribute("href", "/courses");
  await expect(
    page.getByRole("heading", {
      name: "زبان، ترجمه و تسهیل ارتباط برای سازمان‌ها",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("مهمان‌داری و ارتباطات بین‌المللی"),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "دوره‌های آنلاین", exact: true }).last(),
  ).toHaveAttribute("href", "/online-courses");
  await expect(
    page.getByRole("link", { name: "دوره‌های حضوری", exact: true }).last(),
  ).toHaveAttribute("href", "/in-person-courses");
});

test("uses valid metadata and conservative structured data", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(
    "آکادمی زبان لینگوویز | آموزش حضوری و آنلاین | Lingowhiiz",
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
  });
  expect(structured).not.toHaveProperty("address");
  expect(structured).not.toHaveProperty("telephone");
  expect(structured).not.toHaveProperty("aggregateRating");
  expect(structured).not.toHaveProperty("logo");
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

test("keeps both hero actions visible and large enough on the dark surface", async ({
  page,
}) => {
  await page.goto("/");
  const primary = page.getByRole("link", { name: "شروع مسیر تعیین سطح" });
  const secondary = page.getByRole("link", { name: "آشنایی با دوره‌ها" });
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
  expect(colors.color).toBe("rgb(255, 255, 255)");
});
