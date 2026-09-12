import { expect, test, type Locator, type Page } from "@playwright/test";

const field = (page: Page, area: string) =>
  page.locator(`.contact-form-field--${area}`);

async function expectAligned(first: Locator, second: Locator) {
  const [firstBox, secondBox] = await Promise.all([
    first.boundingBox(),
    second.boundingBox(),
  ]);
  expect(firstBox).not.toBeNull();
  expect(secondBox).not.toBeNull();
  expect(Math.abs(firstBox!.y - secondBox!.y)).toBeLessThanOrEqual(1);
}

test("contact fields keep aligned rows at every responsive breakpoint", async ({
  page,
}) => {
  await page.goto("/contact");
  await expect(page.locator(".contact-form-grid")).toBeVisible();

  const viewportWidth = page.viewportSize()!.width;
  const name = field(page, "name");
  const phone = field(page, "phone");
  const email = field(page, "email");
  const contactMethod = field(page, "contact-method");
  const course = field(page, "course");
  const subject = field(page, "subject");
  const message = field(page, "message");

  if (viewportWidth >= 1024) {
    await expectAligned(name, phone);
    await expectAligned(email, contactMethod);
    await expectAligned(course, subject);

    const [nameBox, phoneBox, messageBox] = await Promise.all([
      name.boundingBox(),
      phone.boundingBox(),
      message.boundingBox(),
    ]);
    expect(messageBox!.width).toBeGreaterThan(
      Math.max(nameBox!.width, phoneBox!.width) * 1.9,
    );
  } else {
    const boxes = await Promise.all(
      [name, phone, email, contactMethod, course, subject, message].map(
        (item) => item.boundingBox(),
      ),
    );
    expect(boxes.every((box) => box !== null)).toBe(true);
    for (let index = 1; index < boxes.length; index += 1) {
      expect(boxes[index]!.y).toBeGreaterThan(boxes[index - 1]!.y);
      expect(Math.abs(boxes[index]!.x - boxes[0]!.x)).toBeLessThanOrEqual(1);
    }
  }

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("field errors grow their shared desktop row without downstream drift", async ({
  page,
}) => {
  test.skip(page.viewportSize()!.width < 1024, "Desktop row behavior only");
  await page.route("**/api/contact-submissions", async (route) => {
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({
        error: {
          message: "لطفاً خطاها را اصلاح کنید.",
          fieldErrors: {
            phoneNumber: "شماره موبایل معتبر نیست.",
            email: "ایمیل معتبر نیست.",
          },
        },
      }),
    });
  });
  await page.goto("/contact");
  await page.locator('[name="fullName"]').fill("کاربر تست");
  await page.locator('[name="phoneNumber"]').fill("123");
  await page.locator('[name="email"]').fill("bad@example.test");
  await page.locator('[name="subject"]').fill("موضوع تست");
  await page
    .locator('[name="message"]')
    .fill("این یک پیام معتبر برای بررسی چیدمان فرم است.");
  await page.getByRole("button", { name: "ثبت درخواست" }).click();
  await expect(page.getByText("شماره موبایل معتبر نیست.")).toBeVisible();
  await expect(page.getByText("ایمیل معتبر نیست.")).toBeVisible();

  const name = field(page, "name");
  const phone = field(page, "phone");
  const email = field(page, "email");
  const contactMethod = field(page, "contact-method");
  const course = field(page, "course");
  const subject = field(page, "subject");
  await expectAligned(name, phone);
  await expectAligned(email, contactMethod);
  await expectAligned(course, subject);

  const [nameBox, phoneBox, emailBox, contactMethodBox, courseBox] =
    await Promise.all([
      name.boundingBox(),
      phone.boundingBox(),
      email.boundingBox(),
      contactMethod.boundingBox(),
      course.boundingBox(),
    ]);
  expect(emailBox!.y).toBeGreaterThan(
    Math.max(nameBox!.y + nameBox!.height, phoneBox!.y + phoneBox!.height),
  );
  expect(courseBox!.y).toBeGreaterThan(
    Math.max(
      emailBox!.y + emailBox!.height,
      contactMethodBox!.y + contactMethodBox!.height,
    ),
  );
});
