import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { FaqEditor } from "@/features/content/presentation/editors";
export default async function NewFaqPage() {
  await requireAdminRoutePermission("content.edit");
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">پرسش جدید</p>
          <h1>ثبت پرسش متداول</h1>
          <p>فقط پاسخ‌های رسمی و تأییدشده را منتشر کنید.</p>
        </div>
      </header>
      <FaqEditor />
    </section>
  );
}
