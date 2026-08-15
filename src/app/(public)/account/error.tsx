"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AccountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Private account route failed", error.digest ?? "unknown");
  }, [error]);
  return (
    <section className="account-page account-route-error" role="alert">
      <p className="account-eyebrow">حساب کاربری</p>
      <h1>نمایش این بخش ممکن نشد</h1>
      <p>اطلاعات خصوصی شما نمایش داده نشده است. کمی بعد دوباره تلاش کنید.</p>
      <div className="account-actions">
        <button
          className="ui-button ui-button--primary ui-button--medium"
          type="button"
          onClick={reset}
        >
          تلاش دوباره
        </button>
        <Link
          className="ui-button ui-button--outline ui-button--medium"
          href="/account"
        >
          نمای کلی حساب
        </Link>
      </div>
    </section>
  );
}
