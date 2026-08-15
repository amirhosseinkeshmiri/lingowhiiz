import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/design-system");
});

test("renders an RTL, non-indexed showcase without overflow", async ({
  page,
}) => {
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /سیستم طراحی/,
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  await expect(
    page.getByRole("img", { name: "نشان Lingowhiiz" }),
  ).toBeVisible();
  await expect(page.locator('.brand-surface--dark img[alt=""]')).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    ),
  ).toBe(false);
});

test("has logical keyboard focus and inert disabled controls", async ({
  page,
}) => {
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await expect(page.locator(".skip-link")).toHaveCSS("outline-style", "solid");

  const disabled = page.getByRole("button", { name: "غیرفعال" });
  await expect(disabled).toBeDisabled();
  await expect(
    page.getByRole("button", { name: /در حال پردازش/ }),
  ).toHaveAttribute("aria-busy", "true");

  const checkbox = page.getByRole("checkbox", {
    name: /نمایش توضیح‌های بیشتر/,
  });
  await checkbox.focus();
  await page.keyboard.press("Space");
  await expect(checkbox).not.toBeChecked();
  await expect(checkbox).toHaveCSS("outline-style", "solid");
});

test("meets automated WCAG A and AA checks", async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("honors reduced motion and remains usable at 200% zoom", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".ui-skeleton").first()).toHaveCSS(
    "animation-name",
    "none",
  );

  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel("نام نمایشی")).toBeVisible();
});
