"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import type { ContentActionState } from "../application/actions";

const initialState: ContentActionState = { ok: false, message: "" };

export function ContentActionForm({
  action,
  children,
}: {
  action: (
    state: ContentActionState,
    form: FormData,
  ) => Promise<ContentActionState>;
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
      className="catalog-editor"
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
      {pending ? <p role="status">در حال ذخیره…</p> : null}
    </form>
  );
}
