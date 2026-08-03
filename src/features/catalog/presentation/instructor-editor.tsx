import type { Prisma } from "@prisma/client";

import { Input, Select, Textarea } from "@/components/ui";
import { saveInstructorAction } from "../application/actions";
import { ActionForm } from "./action-form";

type Record = Prisma.InstructorGetPayload<{
  include: { expertise: true; certificates: true };
}>;
export function InstructorEditor({
  instructor,
  media,
  canPublish,
}: {
  instructor?: Record;
  media: readonly { id: string; fileName: string; altText: string | null }[];
  canPublish: boolean;
}) {
  return (
    <ActionForm action={saveInstructorAction}>
      <input type="hidden" name="id" value={instructor?.id ?? ""} />
      <section className="catalog-editor__section">
        <h2>هویت عمومی</h2>
        <div className="catalog-form-grid">
          <Input
            label="نام نمایشی"
            name="displayName"
            required
            defaultValue={instructor?.displayName}
          />
          <Input
            label="نامک انگلیسی"
            name="slug"
            required
            dir="ltr"
            defaultValue={instructor?.slug}
          />
          <Input
            label="نام"
            name="firstName"
            defaultValue={instructor?.firstName ?? ""}
          />
          <Input
            label="نام خانوادگی"
            name="lastName"
            defaultValue={instructor?.lastName ?? ""}
          />
        </div>
        <Textarea
          label="معرفی کوتاه"
          name="shortBio"
          defaultValue={instructor?.shortBio ?? ""}
          maxLength={420}
        />
        <Textarea
          label="زندگی‌نامه"
          name="biography"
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
            defaultValue={instructor?.yearsOfExperience ?? ""}
          />
          <Select
            label="تصویر پروفایل"
            name="profileMediaId"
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
          defaultValue={instructor?.experienceSummary ?? ""}
        />
        <Textarea
          label="تخصص‌ها"
          name="expertise"
          description="هر تخصص در یک خط"
          defaultValue={
            instructor?.expertise.map((item) => item.title).join("\n") ?? ""
          }
        />
        <Textarea
          label="مدارک مجاز برای نمایش"
          name="certificates"
          description="هر مدرک در یک خط؛ فقط اطلاعات دقیق و مجاز را وارد کنید."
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
            defaultValue={instructor?.seoTitle ?? ""}
          />
          <Input
            label="توضیح SEO"
            name="seoDescription"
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
    </ActionForm>
  );
}
