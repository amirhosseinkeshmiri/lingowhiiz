"use client";

import { useActionState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import type { CatalogActionState } from "../application/actions";

const initialState: CatalogActionState = { ok: false, message: "" };

function captureTextFields(form: HTMLFormElement) {
  const fields: Record<string, string[]> = {};
  for (const [name, value] of new FormData(form)) {
    if (typeof value !== "string" || name.startsWith("$ACTION_")) continue;
    (fields[name] ??= []).push(value);
  }
  return fields;
}

function restoreTextFields(
  form: HTMLFormElement,
  fields: Record<string, string[]>,
) {
  for (const control of form.querySelectorAll<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >("input, select, textarea")) {
    if (!control.name || control.type === "file") continue;
    const values = fields[control.name] ?? [];
    if (
      control instanceof HTMLInputElement &&
      ["checkbox", "radio"].includes(control.type)
    )
      control.checked = values.includes(control.value);
    else if (values[0] !== undefined) control.value = values[0];
  }
}

export function ActionForm({
  action,
  className = "catalog-editor",
  confirmMessage,
  children,
}: {
  action: (
    state: CatalogActionState,
    form: FormData,
  ) => Promise<CatalogActionState>;
  className?: string;
  confirmMessage?: string;
  children: React.ReactNode;
}) {
  const guardedAction = useCallback(
    async (state: CatalogActionState, form: FormData) => {
      try {
        return await action(state, form);
      } catch {
        return {
          ok: false,
          message:
            "ارتباط با سرور برقرار نشد. مقادیر متنی فرم حفظ شده‌اند؛ دوباره تلاش کنید.",
        };
      }
    },
    [action],
  );
  const [state, formAction, pending] = useActionState(
    guardedAction,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const lastSubmission = useRef<Record<string, string[]> | null>(null);
  const router = useRouter();
  useEffect(() => {
    if (state.ok && state.redirectTo) router.replace(state.redirectTo);
    if (!state.ok && state.message && formRef.current && lastSubmission.current)
      restoreTextFields(formRef.current, lastSubmission.current);
  }, [router, state]);
  return (
    <form
      action={formAction}
      ref={formRef}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          event.preventDefault();
          return;
        }
        lastSubmission.current = captureTextFields(event.currentTarget);
      }}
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
