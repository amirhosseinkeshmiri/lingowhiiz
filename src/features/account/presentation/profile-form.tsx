"use client";

import { useActionState } from "react";

import { Input } from "@/components/ui";

import {
  initialProfileActionState,
  updateLearnerProfileAction,
} from "../application/profile-actions";

export function ProfileForm({ displayName }: { displayName: string }) {
  const [state, action, pending] = useActionState(
    updateLearnerProfileAction,
    initialProfileActionState,
  );
  return (
    <form action={action} className="account-profile-form" noValidate>
      {state.message ? (
        <div
          className={`ui-alert ui-alert--${state.ok ? "success" : "error"}`}
          role={state.ok ? "status" : "alert"}
        >
          <span aria-hidden="true">●</span>
          <p>{state.message}</p>
        </div>
      ) : null}
      <Input
        name="displayName"
        label="نام نمایشی"
        description="این نام در بخش‌های شخصی حساب به شما نمایش داده می‌شود."
        defaultValue={displayName}
        autoComplete="name"
        minLength={2}
        maxLength={120}
        required
        error={state.fieldErrors?.displayName}
      />
      <button
        className="ui-button ui-button--primary ui-button--medium"
        type="submit"
        disabled={pending}
      >
        {pending ? "در حال ذخیره…" : "ذخیره نام نمایشی"}
      </button>
    </form>
  );
}
