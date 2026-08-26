"use client";

import { Checkbox, Input, Textarea } from "@/components/ui";
import { adminRecoveryKey } from "@/features/admin/domain/recovery-draft";
import {
  guidanceText,
  mediaFieldGuidance,
} from "@/features/admin/domain/field-guidance";
import {
  AdminErrorSummary,
  AdminRecoveryNotice,
  AdminSaveStatus,
  useAdminAuthoringForm,
} from "@/features/admin/presentation/admin-authoring";

import { uploadMediaAction } from "../application/actions";

const initialState = { ok: false, message: "" };

export function MediaUploadForm({
  enabled,
  maximumMegabytes,
}: {
  enabled: boolean;
  maximumMegabytes: string;
}) {
  const authoring = useAdminAuthoringForm({
    action: uploadMediaAction,
    initialState,
    draftKey: adminRecoveryKey("media-upload", "new"),
  });
  return (
    <form
      {...authoring.formProps}
      aria-busy={authoring.pending || undefined}
      className="catalog-media-upload"
      noValidate
    >
      <h2>بارگذاری تصویر</h2>
      <p
        className={enabled ? "catalog-help" : "catalog-message is-error"}
        role="status"
      >
        {enabled
          ? `سقف ایمن فعلی ${maximumMegabytes} مگابایت است و درخواست انتقال نیز با همین مقدار هم‌تراز شده است.`
          : "آپلود رسانه در محیط فعلی فعال نیست. اطلاعات رسانه واردشده قابل ارسال نیست تا ذخیره‌ساز فعال شود."}
      </p>
      {authoring.recoveryDraft ? (
        <AdminRecoveryNotice
          draft={authoring.recoveryDraft}
          conflictsWithServer={false}
          onRestore={authoring.restoreRecovery}
          onDiscard={authoring.discardRecovery}
        />
      ) : null}
      <Input
        accept="image/jpeg,image/png,image/webp"
        description={`${guidanceText(mediaFieldGuidance.file)} حداکثر حجم: ${maximumMegabytes} مگابایت.`}
        disabled={!enabled || authoring.pending}
        error={authoring.state.fieldErrors?.file}
        label="فایل JPEG، PNG یا WebP"
        name="file"
        required
        type="file"
      />
      <Input
        description={guidanceText(mediaFieldGuidance.altText)}
        disabled={!enabled || authoring.pending}
        error={authoring.state.fieldErrors?.altText}
        label="متن جایگزین"
        maxLength={320}
        name="altText"
      />
      <Textarea
        description={guidanceText(mediaFieldGuidance.caption)}
        disabled={!enabled || authoring.pending}
        error={authoring.state.fieldErrors?.caption}
        label="توضیح تصویر"
        maxLength={500}
        name="caption"
      />
      <Checkbox
        description={guidanceText(mediaFieldGuidance.isDecorative)}
        disabled={!enabled || authoring.pending}
        label="تصویر صرفاً تزئینی است"
        name="isDecorative"
      />
      {authoring.fileRecoveryNames.length ? (
        <p className="catalog-incomplete" role="status">
          فایل انتخاب‌شده ({authoring.fileRecoveryNames.join("، ")}) نیاز به
          انتخاب مجدد دارد.
        </p>
      ) : null}
      {!authoring.state.ok && authoring.state.message ? (
        <AdminErrorSummary
          message={authoring.state.message}
          fieldErrors={authoring.state.fieldErrors}
          fieldLabels={{
            file: "فایل تصویر",
            altText: "متن جایگزین",
            caption: "توضیح تصویر",
          }}
          formRef={authoring.formRef}
        />
      ) : authoring.state.message ? (
        <p className="catalog-message is-success" role="status">
          {authoring.state.message}
        </p>
      ) : null}
      <div className="admin-authoring-inline-status">
        <AdminSaveStatus status={authoring.saveStatus} />
        {authoring.storageWarning ? (
          <p className="catalog-incomplete" role="status">
            مرورگر نتوانست نسخهٔ بازیابی محلی را نگه دارد.
          </p>
        ) : null}
      </div>
      <button
        className="ui-button ui-button--primary ui-button--medium"
        disabled={!enabled || authoring.pending}
      >
        {authoring.pending ? "در حال بارگذاری…" : "بارگذاری امن"}
      </button>
    </form>
  );
}
