"use client";

import { useActionState, useCallback, useRef, useState } from "react";

import { uploadMediaAction } from "../application/actions";

const initialState = { ok: false, message: "" };

export function MediaUploadForm({
  enabled,
  maximumMegabytes,
}: {
  enabled: boolean;
  maximumMegabytes: string;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useCallback(
    async (state: typeof initialState, form: FormData) => {
      const result = await uploadMediaAction(state, form);
      if (result.ok) {
        formRef.current?.reset();
        setFiles([]);
      }
      return result;
    },
    [],
  );
  const [state, action, pending] = useActionState(upload, initialState);

  function adoptFiles(list: FileList | null) {
    setFiles(Array.from(list ?? []).slice(0, 12));
  }

  return (
    <section className="media-library-upload" id="media-upload">
      <div>
        <p className="admin-eyebrow">افزودن به کتابخانه</p>
        <h2>بارگذاری فایل</h2>
        <p>
          JPEG، PNG یا WebP؛ حداکثر مجموع حجم هر بار {maximumMegabytes} مگابایت
          و حداکثر ۱۲ تصویر.
        </p>
      </div>
      <form ref={formRef} action={action} aria-busy={pending || undefined}>
        <label
          className={`media-upload-dropzone ${enabled ? "" : "is-disabled"}`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            if (!enabled || !inputRef.current) return;
            const transfer = new DataTransfer();
            for (const file of Array.from(event.dataTransfer.files).slice(
              0,
              12,
            ))
              transfer.items.add(file);
            inputRef.current.files = transfer.files;
            adoptFiles(transfer.files);
          }}
        >
          <strong>فایل‌ها را اینجا رها کنید</strong>
          <span>یا برای انتخاب از دستگاه کلیک کنید</span>
          <input
            ref={inputRef}
            accept="image/jpeg,image/png,image/webp"
            disabled={!enabled || pending}
            multiple
            name="files"
            onChange={(event) => adoptFiles(event.currentTarget.files)}
            required
            type="file"
          />
        </label>
        {!enabled ? (
          <p className="catalog-message is-error" role="status">
            ذخیره‌سازی رسانه در سرور پیکربندی یا در دسترس نیست.
          </p>
        ) : null}
        {files.length ? (
          <div className="media-upload-queue" aria-label="فایل‌های انتخاب‌شده">
            {files.map((file, index) => (
              <fieldset key={`${file.name}-${file.size}-${index}`}>
                <legend>
                  {file.name} · {Math.ceil(file.size / 1_000)} کیلوبایت
                </legend>
                <label>
                  متن جایگزین
                  <input
                    className="ui-input"
                    disabled={pending}
                    maxLength={320}
                    name={`altText:${index}`}
                  />
                </label>
                <label>
                  توضیح
                  <textarea
                    className="ui-textarea"
                    disabled={pending}
                    maxLength={500}
                    name={`caption:${index}`}
                  />
                </label>
                <label className="ui-choice">
                  <input
                    disabled={pending}
                    name={`isDecorative:${index}`}
                    type="checkbox"
                  />
                  <span>
                    <strong>تصویر صرفاً تزئینی است</strong>
                  </span>
                </label>
                <span className="media-upload-file-status">
                  {pending ? "در حال بارگذاری…" : "آماده بارگذاری"}
                </span>
              </fieldset>
            ))}
          </div>
        ) : null}
        {state.message ? (
          <p
            className={`catalog-message ${state.ok ? "is-success" : "is-error"}`}
            role={state.ok ? "status" : "alert"}
          >
            {state.message}
          </p>
        ) : null}
        <button
          className="ui-button ui-button--primary ui-button--medium"
          disabled={!enabled || pending || files.length === 0}
        >
          {pending
            ? "در حال بارگذاری…"
            : files.length > 1
              ? `بارگذاری ${files.length} تصویر`
              : "بارگذاری تصویر"}
        </button>
      </form>
    </section>
  );
}
