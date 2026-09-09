"use client";

import { useState } from "react";

export function PaymentButton({ orderId }: { orderId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function initiate() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/payments/sep/initiate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const body = (await response.json()) as {
        redirectUrl?: string;
        receiptUrl?: string;
        message?: string;
      };
      if (!response.ok)
        throw new Error(body.message || "اتصال به درگاه انجام نشد.");
      const destination = body.redirectUrl ?? body.receiptUrl;
      if (!destination) throw new Error("پاسخ درگاه معتبر نیست.");
      window.location.assign(destination);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "اتصال به درگاه انجام نشد.",
      );
      setPending(false);
    }
  }
  return (
    <div>
      <button
        className="ui-button ui-button--primary ui-button--large"
        disabled={pending}
        onClick={initiate}
        type="button"
      >
        {pending ? "در حال اتصال به درگاه..." : "پرداخت امن با درگاه سامان"}
      </button>
      {error ? (
        <p className="ui-alert ui-alert--danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
