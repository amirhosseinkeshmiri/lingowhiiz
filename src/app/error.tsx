"use client";

import { useEffect } from "react";

import { fa } from "@/i18n/fa/common";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Error reporting provider will replace this boundary hook in a later phase.
    void error;
  }, [error]);

  return (
    <main className="shell" id="main-content">
      <section className="foundation-card" role="alert">
        <h1>{fa.errors.title}</h1>
        <p className="description">{fa.errors.description}</p>
        <p>
          <button className="button" type="button" onClick={reset}>
            {fa.errors.retry}
          </button>
        </p>
      </section>
    </main>
  );
}
