"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import type { CatalogActionState } from "../application/actions";

const initialState: CatalogActionState = { ok: false, message: "" };

export function ActionForm({
  action,
  className = "catalog-editor",
  children,
}: {
  action: (
    state: CatalogActionState,
    form: FormData,
  ) => Promise<CatalogActionState>;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const router = useRouter();
  useEffect(() => {
    if (state.ok && state.redirectTo) router.replace(state.redirectTo);
  }, [router, state]);
  return (
    <form
      action={formAction}
      className={className}
      aria-busy={pending || undefined}
    >
      {state.message ? (
        <p
          className={`catalog-message ${state.ok ? "is-success" : "is-error"}`}
          role={state.ok ? "status" : "alert"}
        >
          {state.message}
        </p>
      ) : null}
      {children}
      {pending ? (
        <p className="catalog-pending" role="status">
          در حال ذخیره…
        </p>
      ) : null}
    </form>
  );
}
