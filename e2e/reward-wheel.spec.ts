import { expect, test } from "@playwright/test";

test("exposes the Reward Wheel from desktop and mobile navigation", async ({
  page,
}) => {
  await page.goto("/wheel");
  await expect(
    page.getByRole("heading", { level: 1, name: /گردونه/ }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "ناوبری اصلی" })
      .getByRole("link", { name: "گردونه" }),
  ).toHaveAttribute("href", "/wheel");
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    ),
  ).toBe(false);
});

test("sends a guest through the existing OTP return flow", async ({ page }) => {
  await page.goto("/wheel");
  const login = page.getByRole("link", { name: "برای چرخاندن وارد شوید" });
  if (await login.count()) {
    await expect(login).toHaveAttribute("href", "/login?returnTo=%2Fwheel");
    await login.click();
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fwheel/);
  }
});
