import { notFound } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { InstructorEditor } from "@/features/catalog/presentation/instructor-editor";
export default async function EditInstructorPage({
  params,
}: {
  params: Promise<{ instructorId: string }>;
}) {
  const context = await requireAdminRoutePermission("instructors.edit");
  const { instructorId } = await params;
  const [instructor, media] = await Promise.all([
    getPrisma().instructor.findUnique({
      where: { id: instructorId },
      include: {
        expertise: { orderBy: { sortOrder: "asc" } },
        certificates: { orderBy: { sortOrder: "asc" } },
      },
    }),
    getPrisma().mediaAsset.findMany({
      where: { status: "READY" },
      take: 100,
      orderBy: { createdAt: "desc" },
      select: { id: true, fileName: true, altText: true },
    }),
  ]);
  if (!instructor) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">{instructor.status}</p>
          <h1>ویرایش {instructor.displayName}</h1>
        </div>
      </header>
      <InstructorEditor
        instructor={instructor}
        media={media}
        canPublish={context.permissions.has("instructors.publish")}
      />
    </section>
  );
}
