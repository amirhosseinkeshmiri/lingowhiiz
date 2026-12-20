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
  if (state.ok)
    return (
      <p className="campaign-feedback campaign-feedback--success" role="status">
        {state.message}
      </p>
    );
  return (
    <form action={submit} noValidate aria-busy={pending}>
      {state.message && !pending ? (
        <p className="campaign-feedback campaign-feedback--error" role="alert">
          {state.message}
        </p>
      ) : null}
      {pending ? (
        <p className="campaign-feedback" role="status">
          در حال ثبت درخواست…
        </p>
      ) : null}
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
      <button className="campaign-cta" disabled={pending}>
        {pending ? "در حال ثبت…" : submitLabel}
      </button>
    </form>
  );
}
