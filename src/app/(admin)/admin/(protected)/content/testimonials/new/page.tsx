import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { TestimonialEditor } from "@/features/content/presentation/editors";
export default async function NewTestimonialPage() {
  await requireAdminRoutePermission("content.edit");
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">نظر جدید</p>
          <h1>ثبت نقل‌قول مجاز</h1>
          <p>ثبت فنی این رکورد جایگزین دریافت رضایت یا مجوز انتشار نیست.</p>
        </div>
      </header>
      <TestimonialEditor />
    </section>
  );
}
