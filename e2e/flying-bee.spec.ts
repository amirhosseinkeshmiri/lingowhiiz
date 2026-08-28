import { expect, test } from "@playwright/test";

test("keeps the decorative bee inside the viewport without capturing input", async ({
  page,
}) => {
  await page.goto("/blog");

  const bee = page.getByTestId("flying-bee");
  await expect(bee).toHaveAttribute("aria-hidden", "true");
  await expect(bee.locator("img")).toHaveAttribute("alt", "");
  await expect(bee).toHaveCSS("pointer-events", "none");
  await expect(bee).toHaveAttribute("data-ready", "true");

  const beeBox = await bee.boundingBox();
  const viewport = page.viewportSize();
  expect(beeBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(beeBox!.x).toBeGreaterThanOrEqual(0);
  expect(beeBox!.y).toBeGreaterThanOrEqual(0);
  expect(beeBox!.x + beeBox!.width).toBeLessThanOrEqual(viewport!.width);
  expect(beeBox!.y + beeBox!.height).toBeLessThanOrEqual(viewport!.height);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    ),
  ).toBe(false);
});

test("disables the bee for reduced motion and high-focus public flows", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  await expect(page.getByTestId("flying-bee")).toBeHidden();

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.getByTestId("flying-bee")).toHaveAttribute(
    "data-ready",
    "true",
  );

  await page.goto("/login");
  await expect(page.getByTestId("flying-bee")).toHaveCount(0);
});

test("keeps the mobile navigation overlay above the bee", async ({ page }) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) >= 1024,
    "The mobile drawer is hidden at desktop width.",
  );

  await page.goto("/blog");
  await page.getByRole("button", { name: "بازکردن فهرست" }).click();

  const beeLayer = await page
    .getByTestId("flying-bee")
    .evaluate((element) => Number.parseInt(getComputedStyle(element).zIndex));
  const dialogLayer = await page
    .locator(".mobile-menu-layer")
    .evaluate((element) => Number.parseInt(getComputedStyle(element).zIndex));
  expect(dialogLayer).toBeGreaterThan(beeLayer);
});

test("pauses animation work while the document is hidden", async ({ page }) => {
  await page.goto("/blog");
  const bee = page.getByTestId("flying-bee");
  await expect(bee).toHaveAttribute("data-ready", "true");

  const hiddenState = await bee.evaluate((element) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    return element.getAnimations()[0]?.playState;
  });
  expect(hiddenState).toBe("paused");

  const visibleState = await bee.evaluate((element) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document, "hidden");
    return element.getAnimations()[0]?.playState;
  });
  expect(visibleState).toBe("running");
});
