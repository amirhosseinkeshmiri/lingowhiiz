"use client";

import type { Prisma } from "@prisma/client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Input, Select, Textarea } from "@/components/ui";
import { adminRecoveryKey } from "@/features/admin/domain/recovery-draft";
import {
  AdminErrorSummary,
  AdminRecoveryNotice,
  AdminSaveStatus,
  useAdminAuthoringForm,
} from "@/features/admin/presentation/admin-authoring";
import {
  saveInstructorAction,
  type CatalogActionState,
} from "../application/actions";

type Record = Prisma.InstructorGetPayload<{
  include: { expertise: true; certificates: true };
}>;
const initialState: CatalogActionState = { ok: false, message: "" };
const fieldLabels = {
  displayName: "نام نمایشی",
  slug: "نامک انگلیسی",
  firstName: "نام",
  lastName: "نام خانوادگی",
  shortBio: "معرفی کوتاه",
  biography: "زندگی‌نامه",
  yearsOfExperience: "سال‌های تجربه تأییدشده",
  profileMediaId: "تصویر پروفایل",
  experienceSummary: "خلاصه تجربه",
  expertise: "تخصص‌ها",
  certificates: "مدارک مجاز برای نمایش",
  seoTitle: "عنوان SEO",
  seoDescription: "توضیح SEO",
};

export function InstructorEditor({
  instructor,
  media,
  canPublish,
}: {
  instructor?: Record;
  media: readonly { id: string; fileName: string; altText: string | null }[];
  canPublish: boolean;
}) {
  const authoring = useAdminAuthoringForm({
    action: saveInstructorAction,
    initialState,
    draftKey: adminRecoveryKey("instructor", instructor?.id ?? "new"),
    serverUpdatedAt: instructor?.updatedAt.toISOString() ?? null,
  });
  const { state, pending, formRef } = authoring;
  const router = useRouter();

  useEffect(() => {
    if (state.ok && state.redirectTo) router.replace(state.redirectTo);
  }, [router, state]);

  const error = (name: string) => state.fieldErrors?.[name];

  return (
    <form
      {...authoring.formProps}
      className="catalog-editor"
      aria-busy={pending || undefined}
      noValidate
    >
      {authoring.recoveryDraft ? (
        <AdminRecoveryNotice
          draft={authoring.recoveryDraft}
          conflictsWithServer={authoring.recoveryConflictsWithServer}
          onRestore={authoring.restoreRecovery}
          onDiscard={authoring.discardRecovery}
        />
      ) : null}
      <AdminSaveStatus status={authoring.saveStatus} />
      {authoring.storageWarning ? (
        <p className="ui-alert ui-alert--warning" role="status">
          مرورگر نتوانست نسخه بازیابی محلی را نگهداری کند.
        </p>
      ) : null}
      {!state.ok && state.message ? (
        <AdminErrorSummary
          message={state.message}
          fieldErrors={state.fieldErrors}
          fieldLabels={fieldLabels}
          formRef={formRef}
        />
      ) : state.ok && state.message ? (
        <div className="catalog-message is-success" role="status">
          <p>{state.message}</p>
        </div>
      ) : null}
      <input type="hidden" name="id" value={instructor?.id ?? ""} />
      <section className="catalog-editor__section">
        <h2>هویت عمومی</h2>
        <div className="catalog-form-grid">
          <Input
            label="نام نمایشی"
            name="displayName"
            required
            minLength={2}
            maxLength={180}
            error={error("displayName")}
            defaultValue={instructor?.displayName}
          />
          <Input
            label="نامک انگلیسی"
            name="slug"
            required
            dir="ltr"
            minLength={2}
            maxLength={140}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            title="فقط حروف کوچک انگلیسی، عدد و خط تیره؛ بدون فاصله"
            description="فقط حروف کوچک انگلیسی، عدد و خط تیره؛ بدون فاصله"
            error={error("slug")}
            defaultValue={instructor?.slug}
          />
          <Input
            label="نام"
            name="firstName"
            optional
            maxLength={100}
            error={error("firstName")}
            defaultValue={instructor?.firstName ?? ""}
          />
          <Input
            label="نام خانوادگی"
            name="lastName"
            optional
            maxLength={120}
            error={error("lastName")}
            defaultValue={instructor?.lastName ?? ""}
          />
        </div>
        <Textarea
          label="معرفی کوتاه"
          name="shortBio"
          optional
          description="برای انتشار اجباری است؛ حداکثر ۴۲۰ نویسه"
          error={error("shortBio")}
          defaultValue={instructor?.shortBio ?? ""}
          maxLength={420}
        />
        <Textarea
          label="زندگی‌نامه"
          name="biography"
          optional
          description="برای انتشار اجباری است؛ حداکثر ۱۰٬۰۰۰ نویسه"
          maxLength={10_000}
          error={error("biography")}
          defaultValue={instructor?.biography ?? ""}
          rows={7}
        />
      </section>
      <section className="catalog-editor__section">
        <h2>تجربه و اعتبار</h2>
        <div className="catalog-form-grid">
          <Input
            label="سال‌های تجربه تأییدشده"
            name="yearsOfExperience"
            type="number"
            min={1}
            step={1}
            optional
            error={error("yearsOfExperience")}
            defaultValue={instructor?.yearsOfExperience ?? ""}
          />
          <Select
            label="تصویر پروفایل"
            name="profileMediaId"
            optional
            error={error("profileMediaId")}
            defaultValue={instructor?.profileMediaId ?? ""}
          >
            <option value="">بدون تصویر</option>
            {media.map((item) => (
              <option key={item.id} value={item.id}>
                {item.fileName} · {item.altText ?? "بدون alt"}
              </option>
            ))}
          </Select>
        </div>
        <Textarea
          label="خلاصه تجربه"
          name="experienceSummary"
          optional
          maxLength={4_000}
          error={error("experienceSummary")}
          defaultValue={instructor?.experienceSummary ?? ""}
        />
        <Textarea
          label="تخصص‌ها"
          name="expertise"
          optional
          description="هر تخصص در یک خط؛ برای انتشار حداقل یک مورد لازم است (حداکثر ۵۰ مورد، هر مورد ۱۸۰ نویسه)"
          error={error("expertise")}
          defaultValue={
            instructor?.expertise.map((item) => item.title).join("\n") ?? ""
          }
        />
        <Textarea
          label="مدارک مجاز برای نمایش"
          name="certificates"
          optional
          description="هر مدرک در یک خط؛ فقط اطلاعات دقیق و مجاز را وارد کنید."
          error={error("certificates")}
          defaultValue={
            instructor?.certificates.map((item) => item.title).join("\n") ?? ""
          }
        />
      </section>
      <section className="catalog-editor__section">
        <h2>SEO</h2>
        <div className="catalog-form-grid">
          <Input
            label="عنوان SEO"
            name="seoTitle"
            optional
            maxLength={180}
            error={error("seoTitle")}
            defaultValue={instructor?.seoTitle ?? ""}
          />
          <Input
            label="توضیح SEO"
            name="seoDescription"
            optional
            maxLength={320}
            error={error("seoDescription")}
            defaultValue={instructor?.seoDescription ?? ""}
          />
        </div>
      </section>
      <div className="catalog-editor__actions">
        <button
          className="ui-button ui-button--primary ui-button--medium"
          name="intent"
          value="save"
        >
          ذخیره پیش‌نویس
        </button>
        {canPublish ? (
          <>
            <button
              className="ui-button ui-button--secondary ui-button--medium"
              name="intent"
              value="publish"
            >
              انتشار
            </button>
            {instructor?.status === "PUBLISHED" ? (
              <button
                className="ui-button ui-button--outline ui-button--medium"
                name="intent"
                value="unpublish"
              >
                لغو انتشار
              </button>
            ) : null}
            {instructor ? (
              <button
                className="ui-button ui-button--danger ui-button--medium"
                name="intent"
                value="archive"
              >
                آرشیو
              </button>
            ) : null}
          </>
        ) : null}
      </div>
      {pending ? (
        <p className="catalog-pending" role="status">
          در حال ذخیره…
        </p>
      ) : null}
    </form>
  );
}
