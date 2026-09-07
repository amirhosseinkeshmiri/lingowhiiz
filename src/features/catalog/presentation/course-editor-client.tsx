"use client";

import type { PublicationStatus } from "@prisma/client";
import { useEffect, useState } from "react";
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
  saveCourseAction,
  type CatalogActionState,
} from "../application/actions";
import {
  legacyDescriptionDocument,
  parseCourseDescriptionDocument,
  type CourseDescriptionDocument,
} from "../domain/course-rich-text";

type CourseEditorValue = {
  id: string;
  updatedAt: string;
  status: PublicationStatus;
  title: string;
  languageId: string;
  categoryId: string;
  coverMediaId: string;
  descriptionDocument: CourseDescriptionDocument;
  priceRial: string;
};

type CourseEditorOptions = {
  languages: readonly {
    id: string;
    title: string;
    isActive: boolean;
  }[];
  categories: readonly {
    id: string;
    title: string;
    status: string;
  }[];
  media: readonly {
    id: string;
    fileName: string;
    altText: string | null;
    status: string;
  }[];
};

const labels: Record<string, string> = {
  title: "عنوان دوره",
  languageId: "زبان دوره",
  categoryId: "دسته‌بندی دوره",
  coverMediaId: "تصویر کتاب",
  descriptionDocument: "توضیحات دوره",
  priceRial: "قیمت (ریال)",
};

function newBlock(type: CourseDescriptionDocument["blocks"][number]["type"]) {
  const common = {
    id: crypto.randomUUID(),
    bold: false,
    size: "normal" as const,
  };
  return type === "bulletList" || type === "orderedList"
    ? { ...common, type, items: [""] }
    : { ...common, type, text: "" };
}

function RichTextEditor({
  value,
  onChange,
  error,
}: {
  value: CourseDescriptionDocument;
  onChange: (value: CourseDescriptionDocument) => void;
  error?: string | undefined;
}) {
  const updateBlock = (
    index: number,
    patch: Partial<CourseDescriptionDocument["blocks"][number]>,
  ) =>
    onChange({
      ...value,
      blocks: value.blocks.map((block, blockIndex) =>
        blockIndex === index ? ({ ...block, ...patch } as typeof block) : block,
      ),
    });

  return (
    <fieldset
      className="catalog-rich-editor"
      aria-invalid={Boolean(error)}
      dir="rtl"
    >
      <legend>
        توضیحات دوره <span aria-label="الزامی">*</span>
      </legend>
      <p className="ui-field-description">
        متن را با بند، عنوان یا فهرست بسازید. فقط قالب‌های امن و مشخص ذخیره
        می‌شوند.
      </p>
      <input
        name="descriptionDocument"
        type="hidden"
        value={JSON.stringify(value)}
      />
      <div
        className="catalog-rich-editor__toolbar"
        aria-label="افزودن بخش توضیحات"
      >
        {(
          [
            ["paragraph", "بند"],
            ["heading", "عنوان"],
            ["bulletList", "فهرست نشانه‌دار"],
            ["orderedList", "فهرست شماره‌دار"],
          ] as const
        ).map(([type, label]) => (
          <button
            className="ui-button ui-button--ghost ui-button--small"
            key={type}
            onClick={() =>
              onChange({ ...value, blocks: [...value.blocks, newBlock(type)] })
            }
            type="button"
          >
            + {label}
          </button>
        ))}
      </div>
      <div className="catalog-rich-editor__blocks">
        {value.blocks.map((block, index) => (
          <section className="catalog-rich-editor__block" key={block.id}>
            <Textarea
              label={
                block.type === "heading"
                  ? "عنوان"
                  : block.type.includes("List")
                    ? "موارد فهرست"
                    : "متن بند"
              }
              description={
                block.type.includes("List")
                  ? "هر مورد را در یک خط بنویسید."
                  : undefined
              }
              maxLength={block.type.includes("List") ? 5000 : 4000}
              onChange={(event) =>
                updateBlock(
                  index,
                  block.type === "bulletList" || block.type === "orderedList"
                    ? { items: event.currentTarget.value.split("\n") }
                    : { text: event.currentTarget.value },
                )
              }
              required
              value={"items" in block ? block.items.join("\n") : block.text}
            />
            <div className="catalog-rich-editor__settings">
              <label className="ui-choice">
                <input
                  checked={block.bold}
                  onChange={(event) =>
                    updateBlock(index, { bold: event.currentTarget.checked })
                  }
                  type="checkbox"
                />
                <span>
                  <strong>پررنگ</strong>
                </span>
              </label>
              <label className="ui-label">
                اندازه متن
                <select
                  className="ui-select"
                  onChange={(event) =>
                    updateBlock(index, {
                      size: event.currentTarget.value as
                        "small" | "normal" | "large",
                    })
                  }
                  value={block.size}
                >
                  <option value="small">کوچک</option>
                  <option value="normal">معمولی</option>
                  <option value="large">بزرگ</option>
                </select>
              </label>
              <button
                className="ui-button ui-button--ghost ui-button--small"
                disabled={value.blocks.length === 1}
                onClick={() =>
                  onChange({
                    ...value,
                    blocks: value.blocks.filter((_, i) => i !== index),
                  })
                }
                type="button"
              >
                حذف بخش
              </button>
            </div>
          </section>
        ))}
      </div>
      {error ? (
        <p className="ui-field-error" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export function CourseEditorClient({
  course,
  options,
  canPublish,
  initialMessage,
}: {
  course?: CourseEditorValue;
  options: CourseEditorOptions;
  canPublish: boolean;
  initialMessage?: string;
}) {
  const [description, setDescription] = useState(
    course?.descriptionDocument ?? legacyDescriptionDocument(""),
  );
  const initialState: CatalogActionState = {
    ok: Boolean(initialMessage),
    message: initialMessage ?? "",
  };
  const authoring = useAdminAuthoringForm({
    action: saveCourseAction,
    initialState,
    draftKey: adminRecoveryKey("course", course?.id ?? "new"),
    serverUpdatedAt: course?.updatedAt ?? null,
    onBeforeRestore: (draft) => {
      const raw = draft.fields.descriptionDocument?.[0];
      if (!raw) return;
      try {
        setDescription(parseCourseDescriptionDocument(raw));
      } catch {
        /* Invalid drafts remain available in the recovered raw form data. */
      }
    },
  });
  const router = useRouter();
  const currentStatus =
    authoring.state.savedStatus ?? course?.status ?? "DRAFT";
  const hasAssignableCategory = options.categories.length > 0;
  const hasAssignableLanguage = options.languages.length > 0;
  const canSave = hasAssignableCategory && hasAssignableLanguage;

  useEffect(() => {
    if (authoring.state.ok && authoring.state.redirectTo)
      router.replace(authoring.state.redirectTo);
    else if (authoring.state.ok && authoring.state.savedStatus)
      router.refresh();
  }, [authoring.state, router]);

  const error = (name: string) => authoring.state.fieldErrors?.[name];
  return (
    <form
      {...authoring.formProps}
      className="catalog-editor"
      aria-busy={authoring.pending}
    >
      <input name="id" type="hidden" value={course?.id ?? ""} />
      <input
        name="updatedAt"
        type="hidden"
        value={authoring.effectiveServerUpdatedAt ?? ""}
      />
      {authoring.recoveryDraft ? (
        <AdminRecoveryNotice
          conflictsWithServer={authoring.recoveryConflictsWithServer}
          draft={authoring.recoveryDraft}
          onDiscard={authoring.discardRecovery}
          onRestore={authoring.restoreRecovery}
        />
      ) : null}
      <div className="admin-authoring-status-block">
        <span>وضعیت: {currentStatus}</span>
        <AdminSaveStatus status={authoring.saveStatus} />
      </div>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-basic"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-basic">۱. عنوان دوره</h2>
            <p>نامی که کاربر در پیشنهاد تعیین سطح می‌بیند.</p>
          </div>
        </div>
        <Input
          autoFocus={!course}
          error={error("title")}
          label="عنوان دوره"
          maxLength={180}
          minLength={2}
          name="title"
          required
          defaultValue={course?.title ?? ""}
        />
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-language"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-language">۲. زبان دوره</h2>
            <p>زبان اصلی این دوره را انتخاب کنید.</p>
          </div>
        </div>
        <Select
          defaultValue={course?.languageId ?? ""}
          disabled={!hasAssignableLanguage}
          error={error("languageId")}
          label="زبان دوره"
          name="languageId"
          required
        >
          <option value="">انتخاب زبان</option>
          {options.languages.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
              {!item.isActive ? " (غیرفعال؛ زبان فعلی)" : ""}
            </option>
          ))}
        </Select>
        {!hasAssignableLanguage ? (
          <div className="ui-alert ui-alert--information" role="note">
            <span aria-hidden="true">●</span>
            <p>
              ابتدا یک زبان فعال ایجاد کنید.{" "}
              <a href="/admin/course-languages">مدیریت زبان‌های دوره</a>
            </p>
          </div>
        ) : null}
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-category"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-category">۳. دسته‌بندی دوره</h2>
            <p>دسته‌بندی موجود و معتبر این دوره را انتخاب کنید.</p>
          </div>
        </div>
        <Select
          defaultValue={course?.categoryId ?? ""}
          disabled={!hasAssignableCategory}
          error={error("categoryId")}
          label="دسته‌بندی دوره"
          name="categoryId"
          required
        >
          <option value="">انتخاب دسته‌بندی</option>
          {options.categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
              {item.status === "ARCHIVED" ? " (آرشیوشده؛ دسته فعلی)" : ""}
            </option>
          ))}
        </Select>
        {!hasAssignableCategory ? (
          <div className="ui-alert ui-alert--information" role="note">
            <span aria-hidden="true">●</span>
            <p>
              ابتدا یک دسته‌بندی دوره ایجاد کنید.{" "}
              <a href="/admin/course-categories">مدیریت دسته‌بندی‌ها</a>
            </p>
          </div>
        ) : null}
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-cover"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-cover">۴. تصویر کتاب</h2>
            <p>یک تصویر آماده از کتابخانه رسانه انتخاب کنید.</p>
          </div>
        </div>
        <Select
          defaultValue={course?.coverMediaId ?? ""}
          error={error("coverMediaId")}
          label="تصویر کتاب"
          name="coverMediaId"
          required
        >
          <option value="">انتخاب کنید</option>
          {options.media.map((item) => (
            <option key={item.id} value={item.id}>
              {item.altText || item.fileName} · {item.status}
            </option>
          ))}
        </Select>
        <a
          className="ui-button ui-button--ghost ui-button--small"
          href="/admin/media"
        >
          مدیریت کتابخانه رسانه
        </a>
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-description"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-description">۵. توضیحات دوره</h2>
            <p>توضیح ساختاریافته و امن صفحه دوره.</p>
          </div>
        </div>
        <RichTextEditor
          {...(error("descriptionDocument")
            ? { error: error("descriptionDocument") }
            : {})}
          value={description}
          onChange={setDescription}
        />
      </section>
      <section
        className="catalog-editor__section"
        aria-labelledby="course-price"
      >
        <div className="catalog-section-heading">
          <div>
            <h2 id="course-price">۶. قیمت دوره</h2>
            <p>قیمت نهایی دوره را به ریال وارد کنید.</p>
          </div>
        </div>
        <div className="catalog-form-grid">
          <Input
            defaultValue={course?.priceRial ?? ""}
            dir="ltr"
            error={error("priceRial")}
            inputMode="numeric"
            label="قیمت (ریال)"
            min={0}
            name="priceRial"
            required
            type="number"
          />
        </div>
      </section>
      <div className="catalog-editor__actions">
        <AdminErrorSummary
          fieldErrors={authoring.state.fieldErrors}
          fieldLabels={labels}
          formRef={authoring.formRef}
          message={authoring.state.ok ? "" : authoring.state.message}
        />
        {authoring.state.ok && authoring.state.message ? (
          <div className="catalog-message is-success" role="status">
            <p>{authoring.state.message}</p>
          </div>
        ) : null}
        <button
          className="ui-button ui-button--secondary"
          disabled={authoring.pending || !canSave}
          name="intent"
          type="submit"
          value="save"
        >
          ذخیره
        </button>
        {canPublish &&
        currentStatus !== "PUBLISHED" &&
        currentStatus !== "ARCHIVED" ? (
          <button
            className="ui-button ui-button--primary"
            disabled={authoring.pending || !canSave}
            name="intent"
            type="submit"
            value="publish"
          >
            انتشار
          </button>
        ) : null}
        {canPublish && currentStatus === "PUBLISHED" ? (
          <button
            className="ui-button ui-button--secondary"
            disabled={authoring.pending || !canSave}
            name="intent"
            type="submit"
            value="unpublish"
          >
            لغو انتشار
          </button>
        ) : null}
        {canPublish && currentStatus !== "ARCHIVED" ? (
          <button
            className="ui-button ui-button--ghost"
            disabled={authoring.pending || !canSave}
            name="intent"
            type="submit"
            value="archive"
          >
            آرشیو
          </button>
        ) : null}
        {canPublish && currentStatus === "ARCHIVED" ? (
          <button
            className="ui-button ui-button--secondary"
            disabled={authoring.pending || !canSave}
            name="intent"
            type="submit"
            value="restore"
          >
            بازگردانی
          </button>
        ) : null}
      </div>
    </form>
  );
}
