"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import type { RewardActionState } from "../application/admin-actions";

const initialState: RewardActionState = { ok: false, message: "" };

export function RewardAdminForm({
  action,
  className = "reward-admin-form",
  children,
}: {
  action: (
    state: RewardActionState,
    form: FormData,
  ) => Promise<RewardActionState>;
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
          className={state.ok ? "reward-admin-success" : "reward-admin-error"}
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
