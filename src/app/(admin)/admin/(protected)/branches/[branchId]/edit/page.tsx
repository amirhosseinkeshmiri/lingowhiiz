import { notFound } from "next/navigation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { BranchEditor } from "@/features/catalog/presentation/branch-editor";
import { getPrisma } from "@/server/database/prisma";
export default async function EditBranchPage({
  params,
}: {
  params: Promise<{ branchId: string }>;
}) {
  const context = await requireAdminRoutePermission("branches.edit");
  const { branchId } = await params;
  const [branch, media] = await Promise.all([
    getPrisma().branch.findUnique({ where: { id: branchId } }),
    getPrisma().mediaAsset.findMany({
      where: { status: "READY" },
      take: 100,
      orderBy: { createdAt: "desc" },
      select: { id: true, fileName: true, altText: true },
    }),
  ]);
  if (!branch) notFound();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">{branch.status}</p>
          <h1>ویرایش {branch.title}</h1>
        </div>
      </header>
      <BranchEditor
        branch={branch}
        media={media}
        canPublish={context.permissions.has("branches.publish")}
      />
    </section>
  );
}
