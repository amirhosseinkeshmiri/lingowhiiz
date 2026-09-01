"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function StartAttempt({ slug }: { slug: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const start = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/placement-tests/${encodeURIComponent(slug)}/attempts`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        },
      );
      const payload = (await response.json()) as {
        attemptId?: string;
        message?: string;
      };
      if (!response.ok || !payload.attemptId)
        throw new Error(payload.message ?? "شروع آزمون انجام نشد.");
      router.replace(`/placement-test/attempts/${payload.attemptId}`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "شروع آزمون انجام نشد.",
      );
      setLoading(false);
    }
  }, [router, slug]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void start();
  }, [start]);

  return (
    <section
      className="placement-card placement-start-card"
      aria-busy={loading || undefined}
      aria-live="polite"
    >
      <span className="placement-state-icon" aria-hidden="true">
        {error ? "!" : "…"}
      </span>
      <p className="placement-kicker">آزمون تعیین سطح</p>
      <h1>{error ? "آزمون آماده نشد" : "در حال آماده‌سازی آزمون"}</h1>
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button
            className="ui-button ui-button--primary ui-button--medium"
            onClick={() => void start()}
            type="button"
          >
            تلاش دوباره
          </button>
        </>
      ) : (
        <p>ترتیب امن سؤال‌ها در حال آماده‌شدن است…</p>
      )}
    </section>
  );
}
