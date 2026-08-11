"use client";

import { useEffect } from "react";

import { Button, LinkButton } from "@/components/ui";
import { fa } from "@/i18n/fa/common";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void error;
  }, [error]);

  return (
    <main className="shell" id="main-content">
      <section className="foundation-card system-state" role="alert">
        <h1>{fa.errors.title}</h1>
        <p className="description">{fa.errors.description}</p>
        <div className="system-state__actions">
          <Button type="button" onClick={reset}>
            {fa.errors.retry}
          </Button>
          <LinkButton href="/" variant="outline">
            {fa.errors.home}
          </LinkButton>
        </div>
      </section>
    </main>
  );
}
