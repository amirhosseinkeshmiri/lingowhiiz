import type { BlogPost, FaqItem, Testimonial } from "@prisma/client";

import { Input, Select, Textarea } from "@/components/ui";
import {
  saveBlogPostAction,
  saveFaqItemAction,
  saveTestimonialAction,
} from "../application/actions";
import { blogCategories, publicationStatuses } from "../domain/validation";
import { publicationStatusLabels } from "../domain/presentation";
import { ContentActionForm } from "./action-form";

function StatusField({ status = "DRAFT" }: { status?: string | undefined }) {
  return (
    <Select label="وضعیت انتشار" name="status" defaultValue={status} required>
      {publicationStatuses.map((value) => (
        <option key={value} value={value}>
          {publicationStatusLabels[value]}
        </option>
      ))}
    </Select>
  );
}

function SaveBar({ label }: { label: string }) {
  return (
    <div className="catalog-editor__actions">
      <button className="ui-button ui-button--primary ui-button--medium">
        {label}
      </button>
    </div>
  );
}

export function BlogPostEditor({ post }: { post?: BlogPost }) {
  return (
    <ContentActionForm action={saveBlogPostAction}>
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <section className="catalog-editor__section" aria-labelledby="blog-main">
        <h2 id="blog-main">محتوای مقاله</h2>
        <div className="catalog-form-grid">
          <Input
            label="عنوان"
            name="title"
            required
            maxLength={180}
            defaultValue={post?.title}
          />
          <Input
            label="نامک"
            name="slug"
            required
            dir="ltr"
            maxLength={120}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            defaultValue={post?.slug}
            description="پس از انتشار فقط با آگاهی از تغییر نشانی ویرایش شود."
          />
          <Select
            label="دسته"
            name="category"
            defaultValue={post?.category ?? ""}
            optional
          >
            <option value="">بدون دسته</option>
            {Object.entries(blogCategories).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <StatusField status={post?.status} />
        </div>
        <Textarea
          label="خلاصه"
          name="excerpt"
          required
          minLength={20}
          maxLength={420}
          rows={4}
          defaultValue={post?.excerpt}
        />
        <Textarea
          label="متن مقاله"
          name="body"
          required
          minLength={40}
          maxLength={50_000}
          rows={18}
          defaultValue={post?.body}
          description="Markdown محدود: ## و ### برای تیتر، - برای فهرست، **پررنگ**، *تأکید* و [عنوان](نشانی). HTML اجرا نمی‌شود."
        />
      </section>
      <section className="catalog-editor__section" aria-labelledby="blog-seo">
        <h2 id="blog-seo">فراداده جست‌وجو</h2>
        <div className="catalog-form-grid">
          <Input
            label="عنوان SEO"
            name="seoTitle"
            maxLength={70}
            optional
            defaultValue={post?.seoTitle ?? ""}
            description="در صورت خالی بودن، عنوان مقاله استفاده می‌شود."
          />
          <Input
            label="توضیح SEO"
            name="seoDescription"
            maxLength={170}
            optional
            defaultValue={post?.seoDescription ?? ""}
            description="در صورت خالی بودن، خلاصه مقاله استفاده می‌شود."
          />
        </div>
      </section>
      <SaveBar label="ذخیره مقاله" />
    </ContentActionForm>
  );
}

export function FaqEditor({ item }: { item?: FaqItem }) {
  return (
    <ContentActionForm action={saveFaqItemAction}>
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <section
        className="catalog-editor__section"
        aria-labelledby="faq-content"
      >
        <h2 id="faq-content">پرسش و پاسخ</h2>
        <Textarea
          label="پرسش"
          name="question"
          required
          minLength={5}
          maxLength={240}
          rows={3}
          defaultValue={item?.question}
        />
        <Textarea
          label="پاسخ"
          name="answer"
          required
          minLength={10}
          maxLength={4_000}
          rows={8}
          defaultValue={item?.answer}
          description="پاسخ به‌صورت متن ساده و امن نمایش داده می‌شود."
        />
        <div className="catalog-form-grid">
          <Input
            label="ترتیب نمایش"
            name="sortOrder"
            type="number"
            min={0}
            max={10_000}
            required
            defaultValue={item?.sortOrder ?? 0}
          />
          <StatusField status={item?.status} />
        </div>
      </section>
      <SaveBar label="ذخیره پرسش" />
    </ContentActionForm>
  );
}

export function TestimonialEditor({ item }: { item?: Testimonial }) {
  return (
    <ContentActionForm action={saveTestimonialAction}>
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <section
        className="catalog-editor__section"
        aria-labelledby="testimonial-content"
      >
        <h2 id="testimonial-content">متن و انتساب</h2>
        <p className="catalog-help">
          انتشار فقط پس از دریافت مجوز مناسب از صاحب نام یا نقل‌قول مجاز است؛
          سامانه رضایت را ثبت نمی‌کند.
        </p>
        <Textarea
          label="نقل‌قول"
          name="quote"
          required
          minLength={10}
          maxLength={1_200}
          rows={8}
          defaultValue={item?.quote}
        />
        <div className="catalog-form-grid">
          <Input
            label="نام نمایشی"
            name="displayName"
            maxLength={120}
            optional
            defaultValue={item?.displayName ?? ""}
          />
          <Input
            label="نقش یا زمینهٔ تأییدشده"
            name="context"
            maxLength={180}
            optional
            defaultValue={item?.context ?? ""}
          />
          <Input
            label="تاریخ مرتبط"
            name="occurredAt"
            type="date"
            dir="ltr"
            optional
            defaultValue={item?.occurredAt?.toISOString().slice(0, 10) ?? ""}
          />
          <Input
            label="ترتیب نمایش"
            name="sortOrder"
            type="number"
            min={0}
            max={10_000}
            required
            defaultValue={item?.sortOrder ?? 0}
          />
          <StatusField status={item?.status} />
        </div>
      </section>
      <SaveBar label="ذخیره نظر" />
    </ContentActionForm>
  );
}
