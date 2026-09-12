import { afterEach, describe, expect, it, vi } from "vitest";

import { parsePaymentInitiationResponse } from "./initiation-response";

const origin = "https://lingowhiiz.example";

describe("payment initiation response", () => {
  afterEach(() => vi.restoreAllMocks());
  it("turns an HTML response into a controlled diagnostic instead of a JSON syntax error", async () => {
    const diagnostic = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = new Response("<!DOCTYPE html><title>Bad gateway</title>", {
      status: 502,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
    await expect(
      parsePaymentInitiationResponse(response, origin),
    ).rejects.toThrow("کد 502، text/html");
    expect(diagnostic).toHaveBeenCalledWith(
      "payment_initiation_invalid_response",
      expect.objectContaining({
        status: 502,
        contentType: "text/html; charset=utf-8",
        responseOrigin: origin,
      }),
    );
  });

  it.each([
    [401, "نشست شما منقضی شده است"],
    [403, "اجازه پرداخت این سفارش را ندارید"],
    [502, "ارتباط با درگاه پرداخت برقرار نشد"],
  ])(
    "maps JSON status %s to a safe Persian message",
    async (status, message) => {
      const response = Response.json(
        { code: "ERROR", message: "server detail" },
        { status },
      );
      await expect(
        parsePaymentInitiationResponse(response, origin),
      ).rejects.toThrow(message);
    },
  );

  it("accepts only the trusted SEP redirect endpoint", async () => {
    await expect(
      parsePaymentInitiationResponse(
        Response.json({
          redirectUrl:
            "https://sep.shaparak.ir/OnlinePG/SendToken?token=safe-token",
        }),
        origin,
      ),
    ).resolves.toContain("sep.shaparak.ir/OnlinePG/SendToken");
    await expect(
      parsePaymentInitiationResponse(
        Response.json({
          redirectUrl: "https://evil.example/pay?token=safe-token",
        }),
        origin,
      ),
    ).rejects.toThrow("نشانی درگاه پرداخت معتبر نیست");
  });

  it("accepts a same-origin receipt path and rejects an external one", async () => {
    await expect(
      parsePaymentInitiationResponse(
        Response.json({
          receiptUrl: "/account/course-payment/request-id/receipt",
        }),
        origin,
      ),
    ).resolves.toBe("/account/course-payment/request-id/receipt");
    await expect(
      parsePaymentInitiationResponse(
        Response.json({ receiptUrl: "//evil.example/receipt" }),
        origin,
      ),
    ).rejects.toThrow("نشانی رسید پرداخت معتبر نیست");
  });
});
