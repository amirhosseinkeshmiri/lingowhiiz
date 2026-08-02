import { expect, test } from "@playwright/test";

test("renders the Persian RTL foundation without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("main")).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test("exposes live and ready health checks", async ({ request }) => {
  const live = await request.get("/api/health");
  const ready = await request.get("/api/health/ready");

  expect(live.ok()).toBe(true);
  expect(ready.ok()).toBe(true);
  expect((await live.json()).status).toBe("ok");
  expect((await ready.json()).status).toBe("ready");
});
