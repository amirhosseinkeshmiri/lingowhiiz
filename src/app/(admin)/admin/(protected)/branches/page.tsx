import Link from "next/link";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
export default async function BranchesPage() {
  const context = await requireAdminRoutePermission("branches.view");
  const branches = await getPrisma().branch.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      address: true,
      phone: true,
      email: true,
    },
  });
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">موقعیت‌های آموزشی</p>
          <h1>شعب</h1>
          <p>
            فعلاً فقط شعبه اصلی مدیریت می‌شود؛ ایجاد شعبه جدید نیازمند تصمیم
            مالک است.
          </p>
        </div>
      </header>
      <div className="catalog-admin-list">
        {branches.map((branch) => {
          const incomplete =
            !branch.address || (!branch.phone && !branch.email);
          return (
            <article key={branch.id}>
              <div>
                <span
                  className={`catalog-status is-${branch.status.toLowerCase()}`}
                >
                  {branch.status}
                </span>
                <h2>{branch.title}</h2>
                <p>
                  {incomplete
                    ? "اطلاعات عمومی ناقص است"
                    : "اطلاعات لازم تکمیل شده است"}
                </p>
              </div>
              {context.permissions.has("branches.edit") ? (
                <Link href={`/admin/branches/${branch.id}/edit`}>
                  ویرایش شعبه
                </Link>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
