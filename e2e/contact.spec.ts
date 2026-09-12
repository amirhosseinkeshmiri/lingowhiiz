import { createHmac, randomBytes } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const tokenHash = (token: string) =>
  createHmac("sha256", "lingowhiiz-session-token-v1")
    .update(token)
    .digest("hex");

test("guest and support agent complete the private contact workflow", async ({
  context,
  page,
}, testInfo) => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for contact E2E.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const digits = testInfo.project.name
    .replace(/\D/g, "")
    .slice(-3)
    .padStart(3, "0");
  const suffix =
    `${digits}${testInfo.workerIndex.toString().padStart(2, "0")}`.slice(-5);
  const guestPhone = `+9891700${suffix}`;
  const supportPhone = `+9891800${suffix}`;
  const studentPhone = `+9891900${suffix}`;
  const subject = `=phase11-e2e-${testInfo.project.name}-${suffix}`;
  const category = await prisma.courseCategory.findFirstOrThrow();
  const course = await prisma.course.create({
    data: {
      categoryId: category.id,
      title: `دوره تماس ${suffix}`,
      slug: `phase11-contact-e2e-${testInfo.project.name}-${suffix}`,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });
  const [supportRole, studentRole, administratorRole] = await Promise.all([
    prisma.role.findUniqueOrThrow({ where: { key: "support_agent" } }),
    prisma.role.findUniqueOrThrow({ where: { key: "student" } }),
    prisma.role.findUniqueOrThrow({ where: { key: "administrator" } }),
  ]);
  const supportToken = randomBytes(32).toString("base64url");
  const studentToken = randomBytes(32).toString("base64url");
  const [support, student] = await Promise.all([
    prisma.user.create({
      data: {
        phoneNumber: supportPhone,
        roles: { create: { roleId: supportRole.id } },
        sessions: {
          create: {
            tokenHash: tokenHash(supportToken),
            expiresAt: new Date(Date.now() + 180_000),
          },
        },
      },
    }),
    prisma.user.create({
      data: {
        phoneNumber: studentPhone,
        roles: { create: { roleId: studentRole.id } },
        sessions: {
          create: {
            tokenHash: tokenHash(studentToken),
            expiresAt: new Date(Date.now() + 180_000),
          },
        },
      },
    }),
  ]);
  let honeypotRequestId = "";

  try {
    await page.goto("/contact?utm_source=e2e&utm_campaign=phase11");
    await expect(page).toHaveTitle(/ارتباط با لینگوویز/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "با لینگوویز در ارتباط باشید",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /شروع تعیین سطح/ }),
    ).toHaveAttribute("href", "/placement-test");
    await expect(page.getByLabel("نام و نام خانوادگی")).toBeVisible();
    await expect(
      page.getByText(/0912|نشانی نمونه|example\.com\/telegram/i),
    ).toHaveCount(0);
    await page.getByLabel("نام و نام خانوادگی").fill("کاربر مهمان تست");
    await page.getByLabel("شماره موبایل").fill("123");
    await page.getByLabel("ایمیل").fill("bad-email");
    await page.getByLabel("موضوع").fill(subject);
    await page
      .getByRole("textbox", { name: "پیام الزامی" })
      .fill("این پیام معتبر تست مرورگر است.");
    await page.getByRole("button", { name: "ثبت درخواست" }).click();
    await expect(page.getByText("شماره موبایل معتبر نیست.")).toBeVisible();
    await expect(page.getByText("ایمیل معتبر نیست.")).toBeVisible();

    await page.getByLabel("شماره موبایل").fill(guestPhone);
    await page.getByLabel("ایمیل").fill("guest@example.test");
    await page.getByLabel("دوره مرتبط").selectOption(course.id);
    await page.getByRole("button", { name: "ثبت درخواست" }).click();
    await expect(
      page.getByRole("heading", { name: "پیام شما دریافت شد." }),
    ).toBeVisible();
    const submission = await prisma.contactSubmission.findFirstOrThrow({
      where: { subject },
    });
    expect(submission).toMatchObject({
      userId: null,
      courseId: course.id,
      utmSource: "e2e",
      utmCampaign: "phase11",
      status: "NEW",
      priority: "NORMAL",
    });

    const duplicatePayload = {
      fullName: "کاربر تکراری تست",
      phoneNumber: guestPhone,
      email: "",
      subject: `${subject}-duplicate`,
      message: "این پیام برای آزمون جلوگیری از ثبت تکراری است.",
      preferredContactMethod: "PHONE",
      courseId: "",
      sourcePage: "/contact",
      website: "",
    };
    const firstDuplicate = await page.request.post("/api/contact-submissions", {
      data: duplicatePayload,
      headers: { origin: "http://127.0.0.1:3000" },
    });
    const secondDuplicate = await page.request.post(
      "/api/contact-submissions",
      {
        data: duplicatePayload,
        headers: { origin: "http://127.0.0.1:3000" },
      },
    );
    expect(firstDuplicate.ok()).toBe(true);
    expect(secondDuplicate.ok()).toBe(true);
    expect(firstDuplicate.headers()["cache-control"]).toContain("no-store");
    expect(
      await prisma.contactSubmission.count({
        where: { subject: `${subject}-duplicate` },
      }),
    ).toBe(1);

    const honeypot = await page.request.post("/api/contact-submissions", {
      data: {
        ...duplicatePayload,
        phoneNumber: `+9891600${suffix}`,
        subject: `${subject}-bot`,
        website: "bot.example",
      },
      headers: { origin: "http://127.0.0.1:3000" },
    });
    expect(honeypot.ok()).toBe(true);
    honeypotRequestId = ((await honeypot.json()) as { requestId: string })
      .requestId;
    expect(
      await prisma.contactSubmission.count({
        where: { subject: `${subject}-bot` },
      }),
    ).toBe(0);
    const crossOrigin = await page.request.post("/api/contact-submissions", {
      data: {
        ...duplicatePayload,
        phoneNumber: `+9891500${suffix}`,
        subject: `${subject}-origin`,
      },
      headers: { origin: "https://evil.example" },
    });
    expect(crossOrigin.status()).toBe(400);
    const invalidCourse = await page.request.post("/api/contact-submissions", {
      data: { ...duplicatePayload, courseId: "not-a-uuid" },
      headers: { origin: "http://127.0.0.1:3000" },
    });
    expect(invalidCourse.status()).toBe(400);
    const massAssignment = await page.request.post("/api/contact-submissions", {
      data: {
        ...duplicatePayload,
        status: "RESOLVED",
        priority: "URGENT",
        assignedToUserId: support.id,
        userId: student.id,
      },
      headers: { origin: "http://127.0.0.1:3000" },
    });
    expect(massAssignment.status()).toBe(400);
    const oversized = await page.request.post("/api/contact-submissions", {
      data: "x".repeat(12_001),
      headers: {
        "content-type": "application/json",
        origin: "http://127.0.0.1:3000",
      },
    });
    expect(oversized.status()).toBe(400);

    await context.clearCookies();
    await context.addCookies([
      {
        name: "lingowhiiz_session",
        value: studentToken,
        url: "http://127.0.0.1:3000",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto("/admin/contacts");
    await expect(page).toHaveURL(/\/admin\/unauthorized$/);
    const authenticatedSubject = `${subject}-authenticated`;
    const authenticatedSubmission = await page.request.post(
      "/api/contact-submissions",
      {
        data: {
          ...duplicatePayload,
          phoneNumber: studentPhone,
          subject: authenticatedSubject,
        },
        headers: { origin: "http://127.0.0.1:3000" },
      },
    );
    expect(authenticatedSubmission.ok()).toBe(true);
    expect(
      await prisma.contactSubmission.count({
        where: { subject: authenticatedSubject, userId: student.id },
      }),
    ).toBe(1);

    await context.clearCookies();
    await context.addCookies([
      {
        name: "lingowhiiz_session",
        value: supportToken,
        url: "http://127.0.0.1:3000",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto(`/admin/contacts?q=${encodeURIComponent(subject)}`);
    await expect(
      page.getByRole("heading", { name: "پیام‌ها و درخواست‌ها" }),
    ).toBeVisible();
    const submissionCard = page.locator("article").filter({
      has: page.getByRole("heading", { name: subject, exact: true }),
    });
    await expect(submissionCard).toBeVisible();
    await expect(page.getByText(guestPhone)).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await submissionCard.getByRole("link", { name: "بازکردن جزئیات" }).click();
    await expect(page.getByText(guestPhone, { exact: true })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.locator('select[name="status"]').focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "ثبت وضعیت" })).toBeFocused();
    await page.locator('select[name="status"]').selectOption("IN_PROGRESS");
    await page.getByRole("button", { name: "ثبت وضعیت" }).click();
    await expect(page.getByText("وضعیت به‌روزرسانی شد.")).toBeVisible();
    await page.locator('select[name="priority"]').selectOption("HIGH");
    await page.getByRole("button", { name: "ثبت اولویت" }).click();
    await expect(page.getByText("اولویت به‌روزرسانی شد.")).toBeVisible();
    await page
      .locator('select[name="assignedToUserId"]')
      .selectOption(support.id);
    await page.getByRole("button", { name: "ثبت مسئول" }).click();
    await expect(page.getByText("مسئول درخواست به‌روزرسانی شد.")).toBeVisible();
    await page
      .getByLabel("یادداشت داخلی")
      .fill("یادداشت داخلی مرورگر؛ عمومی نیست.");
    await page.getByRole("button", { name: "افزودن یادداشت" }).click();
    await expect
      .poll(
        () =>
          prisma.contactInternalNote.count({
            where: {
              contactSubmissionId: submission.id,
              content: "یادداشت داخلی مرورگر؛ عمومی نیست.",
            },
          }),
        { timeout: 15_000 },
      )
      .toBe(1);
    await page.reload();
    await expect(
      page.getByText("یادداشت داخلی مرورگر؛ عمومی نیست."),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "تاریخچه وضعیت" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "تاریخچه مسئول پیگیری" }),
    ).toBeVisible();
    await page.goto(
      `/admin/contacts?q=${encodeURIComponent(subject)}&status=IN_PROGRESS&priority=HIGH`,
    );
    await expect(
      page.locator("article").filter({
        has: page.getByRole("heading", { name: subject, exact: true }),
      }),
    ).toBeVisible();
    const deniedExport = await page.request.get(
      `/admin/contacts/export?q=${encodeURIComponent(subject)}`,
    );
    expect(deniedExport.status()).toBe(403);
    await prisma.userRole.create({
      data: { userId: support.id, roleId: administratorRole.id },
    });
    const exportResponse = await page.request.get(
      `/admin/contacts/export?q=${encodeURIComponent(subject)}`,
    );
    expect(exportResponse.ok()).toBe(true);
    expect(exportResponse.headers()["cache-control"]).toContain("no-store");
    const csv = await exportResponse.text();
    expect(csv).toContain(`'${subject}`);
    expect(csv).not.toContain("یادداشت داخلی مرورگر");

    await page.goto("/contact");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByText("یادداشت داخلی مرورگر؛ عمومی نیست."),
    ).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.getByLabel("نام و نام خانوادگی").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("شماره موبایل")).toBeFocused();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.evaluate(() => {
      document.documentElement.style.zoom = "";
    });

    const viewport = page.viewportSize();
    if (viewport && viewport.width <= 414) {
      await page.setViewportSize({
        width: viewport.height,
        height: viewport.width,
      });
      await page.goto("/contact");
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true);
      await page.setViewportSize(viewport);
    }
  } finally {
    const contacts = await prisma.contactSubmission.findMany({
      where: { subject: { startsWith: subject } },
      select: { id: true },
    });
    await prisma.contactSubmission.deleteMany({
      where: { id: { in: contacts.map(({ id }) => id) } },
    });
    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorUserId: { in: [support.id, student.id] } },
          { entityId: { in: contacts.map(({ id }) => id) } },
          { requestId: { startsWith: "phase11" } },
          ...(honeypotRequestId ? [{ requestId: honeypotRequestId }] : []),
        ],
      },
    });
    await prisma.course.delete({ where: { id: course.id } });
    await prisma.user.deleteMany({
      where: { id: { in: [support.id, student.id] } },
    });
    await prisma.$disconnect();
  }
});
