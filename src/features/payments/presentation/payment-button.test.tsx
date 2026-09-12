import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PaymentButton } from "./payment-button";

describe("PaymentButton", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows a controlled Persian error for an HTML server response", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response("<!DOCTYPE html><title>Internal error</title>", {
            status: 500,
            headers: { "content-type": "text/html; charset=utf-8" },
          }),
      ),
    );
    render(<PaymentButton orderId="order-id" />);
    fireEvent.click(
      screen.getByRole("button", { name: "پرداخت امن با درگاه سامان" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "پاسخ نامعتبر از سرویس پرداخت دریافت شد",
    );
    expect(
      screen.getByRole("button", { name: "پرداخت امن با درگاه سامان" }),
    ).toBeEnabled();
    expect(screen.queryByText(/Unexpected token|JSON\.parse/)).toBeNull();
  });
});
