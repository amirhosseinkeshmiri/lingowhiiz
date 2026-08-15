import { notFound } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getTestimonialForEdit } from "@/features/content/infrastructure/queries";
import { TestimonialEditor } from "@/features/content/presentation/editors";
export default async function EditTestimonialPage({
  params,
}: {
  params: Promise<{ testimonialId: string }>;
}) {
  await requireAdminRoutePermission("content.edit");
  const { testimonialId } = await params;
  const item = await getTestimonialForEdit(testimonialId);
  if (!item) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ویرایش نظر</p>
          <h1>{item.displayName || "نقل‌قول بدون نام نمایشی"}</h1>
        </div>
      </header>
      <TestimonialEditor item={item} />
    </section>
  );
}
