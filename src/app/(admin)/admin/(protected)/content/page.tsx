import Link from "next/link";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";

export default async function AdminContentPage() {
  await requireAdminRoutePermission("content.view");
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">انتشار عمومی</p>
          <h1>مدیریت محتوا</h1>
          <p>
            مقاله‌ها، پرسش‌های متداول و نظرهای دارای مجوز از این بخش مدیریت
            می‌شوند.
          </p>
        </div>
      </header>
      <div className="admin-card-grid">
        <article className="admin-panel">
          <h2>مجله</h2>
          <p>نوشتن، بازبینی و انتشار مقاله‌های آموزشی.</p>
          <Link href="/admin/content/blog">مدیریت مقاله‌ها</Link>
        </article>
        <article className="admin-panel">
          <h2>پرسش‌های متداول</h2>
          <p>پاسخ‌های رسمی با ترتیب نمایش کنترل‌شده.</p>
          <Link href="/admin/content/faq">مدیریت پرسش‌ها</Link>
        </article>
        <article className="admin-panel">
          <h2>نظرها</h2>
          <p>نقل‌قول‌های واقعی فقط پس از بررسی مجوز انتشار.</p>
          <Link href="/admin/content/testimonials">مدیریت نظرها</Link>
        </article>
      </div>
    </section>
  );
}
