"use client";

import { useActionState } from "react";

import {
  addContactNoteAction,
  assignContactAction,
  changeContactPriorityAction,
  changeContactStatusAction,
  type ContactActionState,
} from "../application/admin-actions";

const initialState: ContactActionState = { ok: false, message: "" };

function Result({ state }: { state: ContactActionState }) {
  return state.message ? (
    <p
      className={state.ok ? "admin-action-success" : "admin-action-error"}
      role="status"
    >
      {state.message}
    </p>
  ) : null;
}

export function ContactAdminControls({
  contactId,
  status,
  priority,
  assignedToUserId,
  assignees,
}: {
  contactId: string;
  status: string;
  priority: string;
  assignedToUserId: string | null;
  assignees: readonly { id: string; label: string }[];
}) {
  const [statusState, statusAction, statusPending] = useActionState(
    changeContactStatusAction,
    initialState,
  );
  const [priorityState, priorityAction, priorityPending] = useActionState(
    changeContactPriorityAction,
    initialState,
  );
  const [assignmentState, assignmentAction, assignmentPending] = useActionState(
    assignContactAction,
    initialState,
  );
  const [noteState, noteAction, notePending] = useActionState(
    addContactNoteAction,
    initialState,
  );
  return (
    <div className="contact-admin-controls">
      <form action={statusAction}>
        <input type="hidden" name="contactId" value={contactId} />
        <label>
          وضعیت
          <select className="ui-select" name="status" defaultValue={status}>
            <option value="NEW">جدید</option>
            <option value="OPEN">باز</option>
            <option value="IN_PROGRESS">در حال پیگیری</option>
            <option value="WAITING_FOR_USER">منتظر کاربر</option>
            <option value="RESOLVED">حل‌شده</option>
            <option value="SPAM">هرزنامه</option>
            <option value="ARCHIVED">آرشیو</option>
          </select>
        </label>
        <button
          className="ui-button ui-button--secondary ui-button--small"
          disabled={statusPending}
        >
          ثبت وضعیت
        </button>
        <Result state={statusState} />
      </form>
      <form action={priorityAction}>
        <input type="hidden" name="contactId" value={contactId} />
        <label>
          اولویت
          <select className="ui-select" name="priority" defaultValue={priority}>
            <option value="LOW">کم</option>
            <option value="NORMAL">عادی</option>
            <option value="HIGH">زیاد</option>
            <option value="URGENT">فوری</option>
          </select>
        </label>
        <button
          className="ui-button ui-button--secondary ui-button--small"
          disabled={priorityPending}
        >
          ثبت اولویت
        </button>
        <Result state={priorityState} />
      </form>
      <form action={assignmentAction}>
        <input type="hidden" name="contactId" value={contactId} />
        <label>
          مسئول پیگیری
          <select
            className="ui-select"
            name="assignedToUserId"
            defaultValue={assignedToUserId ?? ""}
          >
            <option value="">بدون مسئول</option>
            {assignees.map((assignee) => (
              <option key={assignee.id} value={assignee.id}>
                {assignee.label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="ui-button ui-button--secondary ui-button--small"
          disabled={assignmentPending}
        >
          ثبت مسئول
        </button>
        <Result state={assignmentState} />
      </form>
      <form className="contact-note-form" action={noteAction}>
        <input type="hidden" name="contactId" value={contactId} />
        <label>
          یادداشت داخلی
          <textarea
            className="ui-textarea"
            name="content"
            minLength={2}
            maxLength={4_000}
            required
          />
        </label>
        <p>این متن هرگز در بخش عمومی یا حساب زبان‌آموز نمایش داده نمی‌شود.</p>
        <button
          className="ui-button ui-button--primary ui-button--small"
          disabled={notePending}
        >
          افزودن یادداشت
        </button>
        <Result state={noteState} />
      </form>
    </div>
  );
}
