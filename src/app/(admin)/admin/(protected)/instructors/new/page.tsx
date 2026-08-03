import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { InstructorEditor } from "@/features/catalog/presentation/instructor-editor";
export default async function NewInstructorPage() {
  const context = await requireAdminRoutePermission("instructors.create");
  const media = await getPrisma().mediaAsset.findMany({
    where: { status: "READY" },
    take: 100,
    orderBy: { createdAt: "desc" },
    select: { id: true, fileName: true, altText: true },
  });
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">مدرس جدید</p>
          <h1>ساخت پروفایل مدرس</h1>
          <p>هیچ مدرک یا سابقه‌ای بدون تأیید مالک منتشر نکنید.</p>
        </div>
      </header>
      <InstructorEditor
        media={media}
        canPublish={context.permissions.has("instructors.publish")}
      />
    </section>
  );
}
