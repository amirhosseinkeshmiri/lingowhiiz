import { getUserDisplayName } from "@/features/account/domain/identity";
import { getAdminUsers } from "@/features/account/infrastructure/admin-users";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";

export default async function AdminUsersPage() {
  await requireAdminRoutePermission("users.view");
  const users = await getAdminUsers();
  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <p>هویت کاربران</p>
        <h1>کاربران</h1>
        <p>نمای عملیاتی نام، شماره تماس و نقش‌های ثبت‌شده.</p>
      </header>
      <div className="admin-card-grid">
        {users.map((user) => (
          <article className="admin-panel" key={user.id}>
            <h2>{getUserDisplayName(user.profile)}</h2>
            <dl>
              <div>
                <dt>شماره تماس</dt>
                <dd>
                  <bdi dir="ltr">
                    {formatPhoneForAuthorizedAdmin(user.phoneNumber)}
                  </bdi>
                </dd>
              </div>
              <div>
                <dt>وضعیت</dt>
                <dd>{user.status === "ACTIVE" ? "فعال" : "غیرفعال"}</dd>
              </div>
              <div>
                <dt>نقش‌ها</dt>
                <dd>
                  {user.roles.map(({ role }) => role.label).join("، ") ||
                    "ثبت نشده"}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
