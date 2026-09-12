"use client";

import { useState } from "react";

import { parsePaymentInitiationResponse } from "../domain/initiation-response";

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
      const destination = await parsePaymentInitiationResponse(
        response,
        window.location.origin,
      );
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
