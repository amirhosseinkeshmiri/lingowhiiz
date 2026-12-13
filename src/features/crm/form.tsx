"use client";

import { useActionState } from "react";
import { interactionTypes, typeLabels } from "./domain";

export function InteractionForm({
  action,
  now,
}: {
  action: (
    state: { ok: boolean; message: string },
    form: FormData,
  ) => Promise<{ ok: boolean; message: string }>;
  now: string;
}) {
  const [state, submit, pending] = useActionState(action, {
    ok: false,
    message: "",
  });
  return (
    <form action={submit} className="catalog-editor">
      <label>
        تاریخ ارتباط (وقت تهران)
        <input
          className="ui-input"
          name="occurredAt"
          type="datetime-local"
          defaultValue={now}
          required
        />
      </label>
      <label>
        نوع ارتباط
        <select className="ui-select" name="type" required>
          {interactionTypes.map((type) => (
            <option key={type} value={type}>
              {typeLabels[type]}
            </option>
          ))}
        </select>
      </label>
      <label>
        موضوع
        <input className="ui-input" name="subject" maxLength={160} />
      </label>
      <label>
        توضیحات
        <textarea
          className="ui-textarea"
          name="description"
          rows={4}
          maxLength={4000}
          required
        />
      </label>
      <label>
        تاریخ پیگیری بعدی (وقت تهران)
        <input className="ui-input" name="followUpAt" type="datetime-local" />
      </label>
      <button
        className="ui-button ui-button--primary ui-button--medium"
        disabled={pending}
      >
        {pending ? "در حال ثبت…" : "ثبت ارتباط"}
      </button>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"}>{state.message}</p>
      ) : null}
    </form>
  );
}
