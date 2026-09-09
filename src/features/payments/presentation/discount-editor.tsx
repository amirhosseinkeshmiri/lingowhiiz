"use client";

import { useActionState } from "react";
import { saveDiscountCodeAction } from "../application/actions";

type Discount = {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED_RIAL";
  value: bigint;
  isActive: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
};
const dateValue = (value: Date | null) =>
  value ? value.toISOString().slice(0, 16) : "";

export function DiscountEditor({ discount }: { discount?: Discount }) {
  const [state, action, pending] = useActionState(saveDiscountCodeAction, {
    ok: false,
    message: "",
  });
  return (
    <form action={action} className="catalog-editor__section">
      <input name="id" type="hidden" value={discount?.id ?? ""} />
      <div className="ui-form-grid">
        <label className="ui-field">
          <span>کد تخفیف</span>
          <input
            defaultValue={discount?.code}
            dir="ltr"
            maxLength={80}
            name="code"
            required
          />
        </label>
        <label className="ui-field">
          <span>نوع تخفیف</span>
          <select defaultValue={discount?.type ?? "PERCENT"} name="type">
            <option value="PERCENT">درصدی</option>
            <option value="FIXED_RIAL">مبلغ ثابت (ریال)</option>
          </select>
        </label>
        <label className="ui-field">
          <span>مقدار</span>
          <input
            defaultValue={discount?.value.toString()}
            min="1"
            name="value"
            required
            type="number"
          />
        </label>
        <label className="ui-field">
          <span>تاریخ شروع — اختیاری</span>
          <input
            defaultValue={dateValue(discount?.startsAt ?? null)}
            name="startsAt"
            type="datetime-local"
          />
        </label>
        <label className="ui-field">
          <span>تاریخ پایان — اختیاری</span>
          <input
            defaultValue={dateValue(discount?.expiresAt ?? null)}
            name="expiresAt"
            type="datetime-local"
          />
        </label>
        <label className="ui-checkbox">
          <input
            defaultChecked={discount?.isActive ?? true}
            name="isActive"
            type="checkbox"
          />{" "}
          فعال
        </label>
      </div>
      <button
        className="ui-button ui-button--primary"
        disabled={pending}
        type="submit"
      >
        {pending ? "در حال ذخیره..." : "ذخیره"}
      </button>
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
