"use client";

import { useActionState } from "react";

import type { PaymentActionState } from "../application/actions";

export function DiscountApplyForm({
  action,
  orderId,
  approvalId,
  defaultCode,
}: {
  action: (
    state: PaymentActionState,
    form: FormData,
  ) => Promise<PaymentActionState>;
  orderId: string;
  approvalId?: string;
  defaultCode?: string | null;
}) {
  const [state, formAction, pending] = useActionState(action, {
    ok: false,
    message: "",
  });
  return (
    <form action={formAction} className="ui-form-grid">
      <input name="orderId" type="hidden" value={orderId} />
      {approvalId ? (
        <input name="approvalId" type="hidden" value={approvalId} />
      ) : null}
      <label className="ui-field">
        <span>کد تخفیف</span>
        <input
          defaultValue={defaultCode ?? ""}
          dir="ltr"
          name="code"
          placeholder="WELCOME10"
        />
      </label>
      <div>
        <button
          className="ui-button ui-button--secondary"
          disabled={pending}
          type="submit"
        >
          {pending ? "در حال بررسی..." : "اعمال / حذف کد"}
        </button>
      </div>
      {state.message ? (
        <p
          className={`ui-alert ${state.ok ? "ui-alert--success" : "ui-alert--danger"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
