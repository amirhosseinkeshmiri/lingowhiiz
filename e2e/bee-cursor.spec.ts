import { expect, test } from "@playwright/test";

test("follows a fine pointer and resets every pressed state", async ({
  page,
}) => {
  test.skip(
    !(await page.evaluate(
      () => matchMedia("(pointer: fine) and (hover: hover)").matches,
    )),
    "This project does not expose a precision pointer.",
  );

  await page.goto("/blog");
  const cursor = page.getByTestId("bee-cursor");
  await page.mouse.move(180, 220);
  await expect(cursor).toHaveAttribute("data-visible", "true");
  await expect(cursor).toHaveCSS("pointer-events", "none");
  await expect(page.locator("html")).toHaveClass(/bee-cursor-active/);
  const defaultImage = cursor.locator("img").nth(0);
  const pressedImage = cursor.locator("img").nth(1);
  await expect(defaultImage).toHaveAttribute("src", /bee\.png/);
  await expect(pressedImage).toHaveAttribute("src", /bee_pressed\.png/);
  await expect(defaultImage).toHaveCSS("opacity", "1");
  await expect(pressedImage).toHaveCSS("opacity", "0");

  await page.mouse.down();
  await expect(cursor).toHaveAttribute("data-pressed", "true");
  await expect(defaultImage).toHaveCSS("opacity", "0");
  await expect(pressedImage).toHaveCSS("opacity", "1");
  await page.mouse.up();
  await expect(cursor).not.toHaveAttribute("data-pressed", "true");
  await expect(defaultImage).toHaveCSS("opacity", "1");
  await expect(pressedImage).toHaveCSS("opacity", "0");

  await page.mouse.down();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(cursor).not.toHaveAttribute("data-pressed", "true");

  await page.mouse.move(200, 240);
  await page.mouse.down();
  await page.evaluate(() =>
    window.dispatchEvent(new PointerEvent("pointercancel")),
  );
  await expect(cursor).not.toHaveAttribute("data-pressed", "true");
  await page.mouse.up();

  await page.mouse.move(220, 260);
  await page.mouse.down();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document, "hidden");
  });
  await expect(cursor).not.toHaveAttribute("data-pressed", "true");
  await page.mouse.up();

  await page.getByRole("link", { name: "دربارهٔ ما" }).first().click();
  await expect(page.getByTestId("bee-cursor")).toHaveCount(1);
  await expect(page.getByTestId("flying-bee")).toHaveCount(0);
});

test("does not activate for touch-only input or focused routes", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/blog");
  await expect(page.locator("html")).not.toHaveClass(/bee-cursor-active/);
  await expect(page.getByTestId("bee-cursor")).toBeHidden();

  await page.goto("/login");
  await expect(page.getByTestId("bee-cursor")).toHaveCount(0);
  await context.close();
});
