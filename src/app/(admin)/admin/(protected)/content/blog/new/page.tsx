import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { BlogPostEditor } from "@/features/content/presentation/editors";

export default async function NewBlogPostPage() {
  await requireAdminRoutePermission("content.edit");
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">مقاله جدید</p>
          <h1>ساخت پیش‌نویس مقاله</h1>
          <p>محتوا تا انتخاب وضعیت منتشرشده در سایت عمومی دیده نمی‌شود.</p>
        </div>
      </header>
      <BlogPostEditor />
    </section>
  );
}
