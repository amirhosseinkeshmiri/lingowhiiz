"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function StartAttempt({ slug }: { slug: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void fetch(`/api/placement-tests/${encodeURIComponent(slug)}/attempts`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok)
          throw new Error(payload.message ?? "شروع آزمون انجام نشد.");
        router.replace(`/placement-test/attempts/${payload.attemptId}`);
      })
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error ? reason.message : "شروع آزمون انجام نشد.",
        ),
      );
  }, [router, slug]);
  return (
    <section className="placement-run-card" aria-live="polite">
      <h1>در حال آماده‌سازی آزمون</h1>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <p>ترتیب امن سؤال‌ها در حال آماده‌شدن است…</p>
      )}
    </section>
  );
}
