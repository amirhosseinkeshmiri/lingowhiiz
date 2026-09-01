"use client";

import { useActionState } from "react";

import { Input } from "@/components/ui";

import { initialProfileActionState } from "../application/profile-action-state";
import { updateLearnerProfileAction } from "../application/profile-actions";

export function ProfileForm({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) {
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
        name="firstName"
        label="نام"
        defaultValue={firstName}
        autoComplete="given-name"
        minLength={2}
        maxLength={60}
        error={state.fieldErrors?.firstName}
      />
      <Input
        name="lastName"
        label="نام خانوادگی"
        defaultValue={lastName}
        autoComplete="family-name"
        minLength={2}
        maxLength={60}
        error={state.fieldErrors?.lastName}
      />
      <button
        className="ui-button ui-button--primary ui-button--medium"
        type="submit"
        disabled={pending}
      >
        {pending ? "در حال ذخیره…" : "ذخیره تغییرات"}
      </button>
    </form>
  );
}
