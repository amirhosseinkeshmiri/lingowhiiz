import type { Branch } from "@prisma/client";

import { Input, Select, Textarea } from "@/components/ui";
import { saveBranchAction } from "../application/actions";
import { ActionForm } from "./action-form";

export function BranchEditor({
  branch,
  media,
  canPublish,
}: {
  branch: Branch;
  media: readonly { id: string; fileName: string; altText: string | null }[];
  canPublish: boolean;
}) {
  const incomplete = !branch.address || (!branch.phone && !branch.email);
  return (
    <ActionForm action={saveBranchAction}>
      <input type="hidden" name="id" value={branch.id} />
      {incomplete ? (
        <p className="catalog-incomplete" role="status">
          این شعبه پیش‌نویس و ناقص است و در سایت عمومی نمایش داده نمی‌شود.
        </p>
      ) : null}
      <section className="catalog-editor__section">
        <h2>معرفی شعبه</h2>
        <div className="catalog-form-grid">
          <Input
            label="عنوان"
            name="title"
            required
            defaultValue={branch.title}
          />
          <Input
            label="نامک"
            name="slug"
            required
            dir="ltr"
            defaultValue={branch.slug}
          />
          <Select
            label="تصویر کاور"
            name="coverMediaId"
            defaultValue={branch.coverMediaId ?? ""}
          >
            <option value="">بدون تصویر</option>
            {media.map((item) => (
              <option value={item.id} key={item.id}>
                {item.fileName}
              </option>
            ))}
          </Select>
        </div>
        <Textarea
          label="توضیح کوتاه"
          name="shortDescription"
          defaultValue={branch.shortDescription ?? ""}
        />
        <Textarea
          label="توضیح کامل"
          name="fullDescription"
          defaultValue={branch.fullDescription ?? ""}
        />
      </section>
      <section className="catalog-editor__section">
        <h2>نشانی و ارتباط</h2>
        <Textarea
          label="نشانی"
          name="address"
          defaultValue={branch.address ?? ""}
        />
        <div className="catalog-form-grid">
          <Input
            label="تلفن تأییدشده"
            name="phone"
            dir="ltr"
            defaultValue={branch.phone ?? ""}
          />
          <Input
            label="ایمیل تأییدشده"
            name="email"
            type="email"
            dir="ltr"
            defaultValue={branch.email ?? ""}
          />
          <Input
            label="پیوند نقشه تأییدشده"
            name="mapUrl"
            type="url"
            dir="ltr"
            defaultValue={branch.mapUrl ?? ""}
          />
          <Input
            label="عرض جغرافیایی تأییدشده"
            name="latitude"
            type="number"
            step="any"
            min={-90}
            max={90}
            dir="ltr"
            defaultValue={branch.latitude?.toString() ?? ""}
          />
          <Input
            label="طول جغرافیایی تأییدشده"
            name="longitude"
            type="number"
            step="any"
            min={-180}
            max={180}
            dir="ltr"
            defaultValue={branch.longitude?.toString() ?? ""}
          />
        </div>
        <Textarea
          label="ساعات کاری"
          name="businessHours"
          defaultValue={branch.businessHours ?? ""}
        />
      </section>
      <section className="catalog-editor__section">
        <h2>SEO</h2>
        <div className="catalog-form-grid">
          <Input
            label="عنوان SEO"
            name="seoTitle"
            defaultValue={branch.seoTitle ?? ""}
          />
          <Input
            label="توضیح SEO"
            name="seoDescription"
            defaultValue={branch.seoDescription ?? ""}
          />
        </div>
      </section>
      <div className="catalog-editor__actions">
        <button
          className="ui-button ui-button--primary ui-button--medium"
          name="intent"
          value="save"
        >
          ذخیره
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
            {branch.status === "PUBLISHED" ? (
              <button
                className="ui-button ui-button--outline ui-button--medium"
                name="intent"
                value="unpublish"
              >
                لغو انتشار
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </ActionForm>
  );
}
