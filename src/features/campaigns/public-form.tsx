"use client";

import { useActionState } from "react";
import type { submitCampaign } from "./public-action";

export function CampaignForm({
  action,
  submitLabel,
}: {
  action: (
    state: Awaited<ReturnType<typeof submitCampaign>>,
    form: FormData,
  ) => ReturnType<typeof submitCampaign>;
  submitLabel: string;
}) {
  const [state, submit, pending] = useActionState(action, {
    ok: false,
    message: "",
  });
  if (state.ok) return <p role="status">{state.message}</p>;
  return (
    <form action={submit} noValidate aria-busy={pending}>
      {state.message ? <p role="alert">{state.message}</p> : null}
      <label>
        نام و نام خانوادگی
        <input
          className="ui-input"
          name="fullName"
          autoComplete="name"
          maxLength={121}
          required
        />
      </label>
      <label>
        شماره موبایل
        <input
          className="ui-input"
          name="mobile"
          type="tel"
          dir="ltr"
          autoComplete="tel"
          maxLength={48}
          required
        />
      </label>
      <button
        className="ui-button ui-button--primary ui-button--medium"
        disabled={pending}
      >
        {pending ? "در حال ثبت…" : submitLabel}
      </button>
    </form>
  );
}
