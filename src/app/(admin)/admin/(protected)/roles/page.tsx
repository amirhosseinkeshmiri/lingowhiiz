import { getRoleSummary } from "@/features/authorization/application/admin-queries";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
export default async function RolesPage() {
  await requireAdminRoutePermission("roles.manage");
  const roles = await getRoleSummary();
  return (
    <>
      <header className="admin-page-heading">
        <p>فقط خواندنی</p>
        <h1>نقش‌ها و دسترسی‌ها</h1>
        <p>
          این نمای مدیریتی فقط خلاصهٔ نقش‌ها و دسترسی‌های ثبت‌شده را نمایش
          می‌دهد.
        </p>
      </header>
      <section className="admin-card-grid" aria-label="نقش‌های سامانه">
        {roles.map((role) => (
          <article className="admin-panel" key={role.id}>
            <h2>{role.label}</h2>
            <p>
              <bdi dir="ltr">{role.key}</bdi>
            </p>
            <dl>
              <div>
                <dt>تعداد دسترسی</dt>
                <dd>{role._count.permissions}</dd>
              </div>
              <div>
                <dt>تعداد کاربران</dt>
                <dd>{role._count.users}</dd>
              </div>
            </dl>
          </article>
        ))}
      </section>
    </>
  );
}
