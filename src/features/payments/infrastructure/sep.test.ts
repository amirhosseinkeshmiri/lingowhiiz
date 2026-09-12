import { afterEach, describe, expect, it, vi } from "vitest";

import {
  getSepConfiguration,
  requestSepToken,
  validateSepCallbackUrl,
  validateSepPaymentRedirectUrl,
  verifySepTransaction,
} from "./sep";

describe("SEP provider", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("fails with a controlled provider error when required configuration is missing", () => {
    vi.stubEnv("SEP_TERMINAL_ID", "");
    vi.stubEnv("SEP_CALLBACK_URL", "");
    expect(() => getSepConfiguration()).toThrow("An external service failed.");
  });
  it("validates the exact callback origin and path", () => {
    expect(
      validateSepCallbackUrl(
        "https://lingowhiiz.com/api/payments/sep/callback",
        new URL("https://lingowhiiz.com"),
        true,
      ),
    ).toContain("/callback");
    for (const value of [
      "http://lingowhiiz.com/api/payments/sep/callback",
      "https://academy.fartaksfp.com/api/payments/sep/callback",
      "https://lingowhiiz.com/api/payments/sep/callback?q=1",
      "https://lingowhiiz.com/api/payments/sep/callback#x",
    ])
      expect(() =>
        validateSepCallbackUrl(value, new URL("https://lingowhiiz.com"), true),
      ).toThrow();
  });
  it("allows redirects only to the fixed SEP payment endpoint", () => {
    expect(
      validateSepPaymentRedirectUrl(
        "https://sep.shaparak.ir/OnlinePG/SendToken?token=safe-token",
      ),
    ).toContain("token=safe-token");
    for (const value of [
      "https://evil.example/OnlinePG/SendToken?token=safe-token",
      "http://sep.shaparak.ir/OnlinePG/SendToken?token=safe-token",
      "https://sep.shaparak.ir/other?token=safe-token",
      "https://sep.shaparak.ir/OnlinePG/SendToken",
    ])
      expect(() => validateSepPaymentRedirectUrl(value)).toThrow();
  });
  it("locks the audited token payload and sends Rials without conversion", async () => {
    vi.stubEnv("APP_URL", "https://lingowhiiz.com");
    vi.stubEnv("SEP_TERMINAL_ID", "123");
    vi.stubEnv(
      "SEP_CALLBACK_URL",
      "https://lingowhiiz.com/api/payments/sep/callback",
    );
    const fetcher = vi.fn(async (_url, init) => {
      expect(JSON.parse(String(init?.body))).toEqual({
        action: "token",
        TerminalId: "123",
        Amount: 500000,
        ResNum: "attempt-id",
        RedirectUrl: "https://lingowhiiz.com/api/payments/sep/callback",
        CellNumber: "+989121234567",
      });
      return new Response(JSON.stringify({ token: "safe-token" }), {
        status: 200,
      });
    });
    expect(
      (
        await requestSepToken(
          {
            amountRial: 500000n,
            resNum: "attempt-id",
            phoneNumber: "+989121234567",
          },
          fetcher,
        )
      ).redirectUrl,
    ).toContain("sep.shaparak.ir/OnlinePG/SendToken");
  });
  it("requires HTTP success, JSON, token, and ResultCode zero", async () => {
    vi.stubEnv("APP_URL", "https://lingowhiiz.com");
    vi.stubEnv("SEP_TERMINAL_ID", "123");
    vi.stubEnv(
      "SEP_CALLBACK_URL",
      "https://lingowhiiz.com/api/payments/sep/callback",
    );
    await expect(
      requestSepToken(
        { amountRial: 1n, resNum: "a", phoneNumber: "1" },
        async () => new Response("{}", { status: 500 }),
      ),
    ).rejects.toThrow();
    await expect(
      requestSepToken(
        { amountRial: 1n, resNum: "a", phoneNumber: "1" },
        async () => new Response("not-json"),
      ),
    ).rejects.toThrow();
    await expect(
      requestSepToken(
        { amountRial: 1n, resNum: "a", phoneNumber: "1" },
        async () => new Response("{}"),
      ),
    ).rejects.toThrow();
    expect(
      await verifySepTransaction(
        "ref",
        async () => new Response(JSON.stringify({ ResultCode: 0 })),
      ),
    ).toEqual({ success: true, resultCode: "0" });
  });
});
