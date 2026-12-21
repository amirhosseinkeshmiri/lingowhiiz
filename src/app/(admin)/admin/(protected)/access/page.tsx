import Link from "next/link";
import { z } from "zod";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  getAccessUser,
  getAccessUsers,
} from "@/features/authorization/infrastructure/access-management";
import { AccessEditor } from "@/features/authorization/presentation/access-editor";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { Pagination } from "@/features/catalog/presentation/pagination";

const searchSchema = z.object({
  q: z.string().trim().max(80).catch(""),
  page: z.coerce.number().int().min(1).catch(1),
  user: z.string().uuid().optional().catch(undefined),
});

export default async function AccessManagementPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminRoutePermission("roles.manage");
  const raw = await searchParams;
  const filters = searchSchema.parse({
    q: typeof raw.q === "string" ? raw.q : "",
    page: typeof raw.page === "string" ? raw.page : 1,
    user: typeof raw.user === "string" ? raw.user : undefined,
  });
  const [result, selectedUser] = await Promise.all([
    getAccessUsers({ query: filters.q, page: filters.page }),
    filters.user
      ? getAccessUser(filters.user, actor.userId)
      : Promise.resolve(null),
  ]);
  const params = new URLSearchParams(filters.q ? { q: filters.q } : {});

  return (
    <section className="admin-page access-management">
      <header className="admin-page-heading">
        <p>کنترل دسترسی مبتنی بر نقش</p>
        <h1>مدیریت دسترسی‌ها</h1>
        <p>
          کاربران موجود را به مدیر تبدیل کنید و سطح دسترسی آن‌ها را مشخص کنید.
        </p>
      </header>
      <form className="access-search" role="search">
        <label htmlFor="access-search">جست‌وجوی کاربر</label>
        <div>
          <input
            className="ui-input"
            id="access-search"
            name="q"
            type="search"
            maxLength={80}
            defaultValue={filters.q}
            placeholder="شماره موبایل، نام یا نام خانوادگی"
          />
          <button className="ui-button ui-button--primary ui-button--small">
            جست‌وجو
          </button>
        </div>
      </form>
      <div className="access-layout">
        <section aria-labelledby="access-results">
          <h2 id="access-results">کاربران ({result.total})</h2>
          <div className="access-user-list">
            {result.items.map((user) => {
              const linkParams = new URLSearchParams(params);
              linkParams.set("page", String(result.page));
              linkParams.set("user", user.id);
              return (
                <article className="admin-panel" key={user.id}>
                  <div>
                    <h3>{getUserDisplayName(user.profile)}</h3>
                    <p>
                      <bdi dir="ltr">
                        {formatPhoneForAuthorizedAdmin(user.phoneNumber)}
                      </bdi>
                    </p>
                  </div>
                  <dl>
                    <div>
                      <dt>وضعیت</dt>
                      <dd>{user.status === "ACTIVE" ? "فعال" : "غیرفعال"}</dd>
                    </div>
                    <div>
                      <dt>نقش فعلی</dt>
                      <dd>
                        {user.roles.map(({ role }) => role.label).join("، ") ||
                          "ثبت نشده"}
                      </dd>
                    </div>
                    <div>
                      <dt>تعداد دسترسی‌ها</dt>
                      <dd>{user.permissionCount}</dd>
                    </div>
                  </dl>
                  <Link
                    className="ui-button ui-button--outline ui-button--small"
                    href={`/admin/access?${linkParams.toString()}`}
                  >
                    مدیریت دسترسی
                  </Link>
                </article>
              );
            })}
          </div>
          {!result.items.length ? (
            <div className="admin-panel">
              <p>کاربری با این مشخصات پیدا نشد.</p>
            </div>
          ) : null}
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            params={params}
          />
        </section>
        {selectedUser ? (
          <AccessEditor
            key={selectedUser.id}
            isCurrentUser={selectedUser.id === actor.userId}
            user={{
              id: selectedUser.id,
              name: getUserDisplayName(selectedUser.profile),
              phone: formatPhoneForAuthorizedAdmin(selectedUser.phoneNumber),
              status: selectedUser.status === "ACTIVE" ? "فعال" : "غیرفعال",
              roleLabels: selectedUser.roles.map(({ role }) => role.label),
              hasAdminAccess: selectedUser.hasAdminAccess,
              permissions: selectedUser.permissions,
              isProtected: selectedUser.isProtected,
            }}
          />
        ) : null}
      </div>
    </section>
  );
}
