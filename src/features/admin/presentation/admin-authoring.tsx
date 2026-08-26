"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  parseAdminRecoveryDraft,
  serializeAdminRecoveryDraft,
  shouldClearAdminRecoveryDraft,
  type AdminRecoveryDraft,
} from "../domain/recovery-draft";

export type AdminAuthoringActionState = {
  ok: boolean;
  message: string;
  redirectTo?: string;
  fieldErrors?: Record<string, string>;
  savedStatus?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  savedUpdatedAt?: string;
};

type SaveStatus = "saved" | "dirty" | "saving" | "error" | "recovered";

function applyDraftToForm(form: HTMLFormElement, draft: AdminRecoveryDraft) {
  for (const control of form.querySelectorAll<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >("input, select, textarea")) {
    if (!control.name || control.type === "file") continue;
    const values = draft.fields[control.name] ?? [];
    if (
      control instanceof HTMLInputElement &&
      ["checkbox", "radio"].includes(control.type)
    )
      control.checked = values.includes(control.value);
    else if (control instanceof HTMLSelectElement && control.multiple)
      for (const option of control.options)
        option.selected = values.includes(option.value);
    else if (values[0] !== undefined) control.value = values[0];
  }
  form.dispatchEvent(new Event("input", { bubbles: true }));
}

export function useAdminAuthoringForm({
  action,
  initialState,
  draftKey,
  serverUpdatedAt = null,
  onBeforeRestore,
}: {
  action: (
    state: AdminAuthoringActionState,
    form: FormData,
  ) => Promise<AdminAuthoringActionState>;
  initialState: AdminAuthoringActionState;
  draftKey: string;
  serverUpdatedAt?: string | null;
  onBeforeRestore?: (draft: AdminRecoveryDraft) => void;
}) {
  const guardedAction = useCallback(
    async (state: AdminAuthoringActionState, form: FormData) => {
      try {
        return await action(state, form);
      } catch {
        return {
          ok: false,
          message:
            "ارتباط با سرور برقرار نشد. اطلاعات شما حفظ شده است؛ دوباره تلاش کنید.",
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
  const lastSubmission = useRef<AdminRecoveryDraft>(null);
  const writeTimer = useRef<number>(undefined);
  const dirtyRef = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [recoveryDraft, setRecoveryDraft] = useState<AdminRecoveryDraft | null>(
    null,
  );
  const [storageWarning, setStorageWarning] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const [submittedFileNames, setSubmittedFileNames] = useState<string[]>([]);
  const effectiveServerUpdatedAt = state.savedUpdatedAt ?? serverUpdatedAt;

  const persist = useCallback(
    (form: HTMLFormElement) => {
      try {
        const draft = serializeAdminRecoveryDraft(
          draftKey,
          new FormData(form),
          { serverUpdatedAt: effectiveServerUpdatedAt },
        );
        sessionStorage.setItem(draftKey, JSON.stringify(draft));
        return draft;
      } catch {
        setStorageWarning(true);
        return null;
      }
    },
    [draftKey, effectiveServerUpdatedAt],
  );

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
    setDirty(true);
    setRecovered(false);
    // Keep the discovered draft intact until the administrator explicitly
    // chooses restore or discard; never replace it with an accidental edit.
    if (recoveryDraft) return;
    if (writeTimer.current !== undefined)
      window.clearTimeout(writeTimer.current);
    writeTimer.current = window.setTimeout(() => {
      if (formRef.current) persist(formRef.current);
    }, 750);
  }, [persist, recoveryDraft]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const draft = parseAdminRecoveryDraft(
          sessionStorage.getItem(draftKey),
          draftKey,
        );
        setRecoveryDraft(draft);
        if (!draft && sessionStorage.getItem(draftKey))
          sessionStorage.removeItem(draftKey);
      } catch {
        setStorageWarning(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [draftKey]);

  useEffect(() => {
    if (pending) return;
    if (shouldClearAdminRecoveryDraft(state)) {
      if (writeTimer.current !== undefined) {
        window.clearTimeout(writeTimer.current);
        writeTimer.current = undefined;
      }
      dirtyRef.current = false;
      try {
        sessionStorage.removeItem(draftKey);
      } catch {
        window.setTimeout(() => setStorageWarning(true), 0);
      }
      const frame = window.requestAnimationFrame(() => {
        setDirty(false);
        setRecovered(false);
        setRecoveryDraft(null);
        setSubmittedFileNames([]);
      });
      return () => window.cancelAnimationFrame(frame);
    }
    if (lastSubmission.current && formRef.current) {
      const submitted = state.savedUpdatedAt
        ? {
            ...lastSubmission.current,
            serverUpdatedAt: state.savedUpdatedAt,
          }
        : lastSubmission.current;
      lastSubmission.current = submitted;
      if (state.savedUpdatedAt) {
        try {
          sessionStorage.setItem(draftKey, JSON.stringify(submitted));
        } catch {
          window.setTimeout(() => setStorageWarning(true), 0);
        }
      }
      window.requestAnimationFrame(() => {
        if (formRef.current) applyDraftToForm(formRef.current, submitted);
      });
    }
  }, [draftKey, pending, state]);

  useEffect(
    () => () => {
      if (writeTimer.current !== undefined)
        window.clearTimeout(writeTimer.current);
    },
    [],
  );

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const protectLinks = (event: MouseEvent) => {
      if (!dirtyRef.current || event.defaultPrevented || event.button !== 0)
        return;
      const target = event.target;
      const link = target instanceof Element ? target.closest("a[href]") : null;
      if (!link || link.getAttribute("href")?.startsWith("#")) return;
      if (
        !window.confirm(
          "تغییرات ذخیره‌نشده دارید. بدون ذخیره از این صفحه خارج می‌شوید؟",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const protectOtherForms = (event: SubmitEvent) => {
      if (
        !dirtyRef.current ||
        event.defaultPrevented ||
        event.target === formRef.current
      )
        return;
      if (
        !window.confirm(
          "تغییرات ذخیره‌نشده دارید. این عملیات بر اساس نسخه ذخیره‌شده انجام می‌شود؛ ادامه می‌دهید؟",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", protectLinks, true);
    document.addEventListener("submit", protectOtherForms, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", protectLinks, true);
      document.removeEventListener("submit", protectOtherForms, true);
    };
  }, []);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    if (writeTimer.current !== undefined) {
      window.clearTimeout(writeTimer.current);
      writeTimer.current = undefined;
    }
    const saved = persist(event.currentTarget);
    if (saved) {
      lastSubmission.current = saved;
      setSubmittedFileNames(Object.values(saved.files).flat());
    }
  }

  function restoreRecovery() {
    if (!recoveryDraft) return;
    onBeforeRestore?.(recoveryDraft);
    window.setTimeout(() => {
      if (formRef.current) applyDraftToForm(formRef.current, recoveryDraft);
      dirtyRef.current = true;
      setDirty(true);
      setRecovered(true);
      setRecoveryDraft(null);
    }, 0);
  }

  function discardRecovery() {
    try {
      sessionStorage.removeItem(draftKey);
    } catch {
      setStorageWarning(true);
    }
    setRecoveryDraft(null);
  }

  const saveStatus: SaveStatus = pending
    ? "saving"
    : !state.ok && state.message
      ? "error"
      : recovered
        ? "recovered"
        : dirty
          ? "dirty"
          : "saved";

  return {
    state,
    formAction,
    pending,
    formRef,
    dirty,
    recoveryDraft,
    recoveryConflictsWithServer: Boolean(
      recoveryDraft?.serverUpdatedAt &&
      serverUpdatedAt &&
      recoveryDraft.serverUpdatedAt !== serverUpdatedAt,
    ),
    storageWarning,
    fileRecoveryNames: !state.ok && state.message ? submittedFileNames : [],
    effectiveServerUpdatedAt,
    saveStatus,
    markDirty,
    restoreRecovery,
    discardRecovery,
    formProps: {
      action: formAction,
      ref: formRef,
      onInput: markDirty,
      onChange: markDirty,
      onSubmit: submit,
    },
  };
}

const saveStatusLabels: Record<SaveStatus, string> = {
  saved: "ذخیره شده",
  dirty: "تغییرات ذخیره‌نشده",
  saving: "در حال ذخیره…",
  error: "خطا در ذخیره؛ اطلاعات حفظ شده است",
  recovered: "نسخه بازیابی‌شده؛ هنوز ذخیره نشده است",
};

export function AdminSaveStatus({ status }: { status: SaveStatus }) {
  return (
    <p
      className={`admin-save-status is-${status}`}
      role="status"
      aria-live="polite"
    >
      {saveStatusLabels[status]}
    </p>
  );
}

export function AdminRecoveryNotice({
  draft,
  conflictsWithServer,
  onRestore,
  onDiscard,
}: {
  draft: AdminRecoveryDraft;
  conflictsWithServer: boolean;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  const fileNames = Object.values(draft.files).flat();
  return (
    <section
      className="admin-recovery-notice"
      aria-labelledby="admin-recovery-title"
    >
      <div>
        <h2 id="admin-recovery-title">
          نسخه ذخیره‌نشده‌ای از تغییرات قبلی پیدا شد.
        </h2>
        <p>
          آخرین نگهداری محلی: {new Date(draft.savedAt).toLocaleString("fa-IR")}
          {conflictsWithServer
            ? " — نسخهٔ سرور از زمان ساخت این بازیابی تغییر کرده است؛ پیش از ذخیره تفاوت‌ها را بررسی کنید."
            : ""}
        </p>
        {fileNames.length ? (
          <p>
            فایل انتخاب‌شده ({fileNames.join("، ")}) نیاز به انتخاب مجدد دارد.
          </p>
        ) : null}
      </div>
      <div className="admin-recovery-actions">
        <button
          className="ui-button ui-button--secondary ui-button--small"
          onClick={onRestore}
          type="button"
        >
          بازیابی تغییرات
        </button>
        <button
          className="ui-button ui-button--ghost ui-button--small"
          onClick={onDiscard}
          type="button"
        >
          نادیده گرفتن
        </button>
      </div>
    </section>
  );
}

export function AdminErrorSummary({
  message,
  fieldErrors,
  fieldLabels,
  formRef,
}: {
  message: string;
  fieldErrors?: Record<string, string> | undefined;
  fieldLabels?: Record<string, string> | undefined;
  formRef: React.RefObject<HTMLFormElement | null>;
}) {
  const summaryRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const firstName = Object.keys(fieldErrors ?? {})[0];
      if (!firstName) {
        summaryRef.current?.focus();
        return;
      }
      const selector =
        firstName === "schedules"
          ? '[name="scheduleStartDate"]'
          : firstName === "options"
            ? '[name="option0"]'
            : `[name="${CSS.escape(firstName)}"]`;
      const control = formRef.current?.querySelector(selector);
      if (control instanceof HTMLElement) control.focus();
      else summaryRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [fieldErrors, formRef, message]);
  if (!message) return null;
  return (
    <div
      className="catalog-message is-error"
      ref={summaryRef}
      role="alert"
      tabIndex={-1}
    >
      <p>{message}</p>
      {fieldErrors ? (
        <ul>
          {Object.entries(fieldErrors).map(([name, error]) => (
            <li key={name}>
              <button
                className="admin-error-link"
                type="button"
                onClick={() => {
                  const selector =
                    name === "schedules"
                      ? '[name="scheduleStartDate"]'
                      : name === "options"
                        ? '[name="option0"]'
                        : `[name="${CSS.escape(name)}"]`;
                  const control = formRef.current?.querySelector(selector);
                  if (control instanceof HTMLElement) control.focus();
                }}
              >
                {fieldLabels?.[name] ?? name}: {error}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
