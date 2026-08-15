import { expect, test } from "@playwright/test";

test("applies security and private-cache headers at representative boundaries", async ({
  request,
}) => {
  for (const path of ["/", "/login", "/account", "/admin", "/api/health"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    const headers = response.headers();

    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["cross-origin-resource-policy"]).toBe("same-origin");
  }

  for (const path of ["/login", "/account", "/admin", "/api/health"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    const cacheControl = response.headers()["cache-control"] ?? "";
    expect(cacheControl).toMatch(/(?:no-store|no-cache)/);
    if (cacheControl.includes("no-cache"))
      expect(cacheControl).toContain("must-revalidate");
  }
});

test("rejects missing and forged origins before public contact mutation", async ({
  request,
}) => {
  const payload = {
    fullName: "کاربر آزمون امنیت",
    phone: "+989121234567",
    subject: "درخواست آزمون امنیت",
    message: "این درخواست نباید ذخیره شود.",
    responsePreference: "PHONE",
    sourcePath: "/contact",
    website: "",
  };

  const missing = await request.post("/api/contact-submissions", {
    data: payload,
  });
  const forged = await request.post("/api/contact-submissions", {
    data: payload,
    headers: { origin: "https://attacker.invalid" },
  });

  expect(missing.status()).toBe(400);
  expect(forged.status()).toBe(400);
});
