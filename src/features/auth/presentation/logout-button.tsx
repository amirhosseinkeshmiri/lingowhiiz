"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="auth-form">
      {error ? (
        <p role="alert" className="auth-error">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className="ui-button ui-button--outline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const response = await fetch("/api/auth/logout", {
              method: "POST",
            });
            if (!response.ok) throw new Error();
            router.replace("/login");
            router.refresh();
          } catch {
            setError("خروج انجام نشد. دوباره تلاش کنید.");
            setBusy(false);
          }
        }}
      >
        {busy ? "در حال خروج…" : "خروج امن"}
      </button>
    </div>
  );
}
