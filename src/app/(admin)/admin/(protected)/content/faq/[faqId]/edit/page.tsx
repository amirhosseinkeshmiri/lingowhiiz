import { notFound } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getFaqItemForEdit } from "@/features/content/infrastructure/queries";
import { FaqEditor } from "@/features/content/presentation/editors";
export default async function EditFaqPage({
  params,
}: {
  params: Promise<{ faqId: string }>;
}) {
  await requireAdminRoutePermission("content.edit");
  const { faqId } = await params;
  const item = await getFaqItemForEdit(faqId);
  if (!item) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ویرایش پرسش</p>
          <h1>{item.question}</h1>
        </div>
      </header>
      <FaqEditor item={item} />
    </section>
  );
}
