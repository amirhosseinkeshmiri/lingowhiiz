import { getAdminOverview } from "@/features/authorization/application/admin-queries";
import { requireAdminPage } from "@/features/authorization/application/guards";
const labels = {
  users: "کاربران",
  activeSessions: "نشست‌های فعال",
  roles: "نقش‌ها",
  permissions: "دسترسی‌ها",
  successfulAuth: "ورود موفق در ۲۴ ساعت",
  failedOtp: "بررسی ناموفق کد در ۲۴ ساعت",
  newContacts: "درخواست‌های جدید",
  openContacts: "درخواست‌های باز",
  unassignedContacts: "درخواست‌های بدون مسئول",
} as const;
export default async function AdminPage() {
  const context = await requireAdminPage("/admin");
  const overview = await getAdminOverview(
    context.permissions.has("contacts.view"),
  );
  return (
    <>
      <header className="admin-page-heading">
        <p>نمای کلی فنی</p>
        <h1>داشبورد مدیریت</h1>
        <p>داده‌های واقعی زیر فقط از زیرساخت موجود خوانده می‌شوند.</p>
      </header>
      <section className="admin-metrics" aria-label="شاخص‌های سامانه">
        {Object.entries(overview.metrics).map(([key, value]) => (
          <article className="admin-metric" key={key}>
            <span>{labels[key as keyof typeof labels]}</span>
            <strong>{new Intl.NumberFormat("fa-IR").format(value)}</strong>
          </article>
        ))}
      </section>
      <section className="admin-panel" aria-labelledby="recent-audit">
        <h2 id="recent-audit">آخرین فعالیت‌های ثبت‌شده</h2>
        {overview.recentAudit.length ? (
          <ul className="admin-activity-list">
            {overview.recentAudit.map((item) => (
              <li key={item.id}>
                <span>{item.action}</span>
                <time dateTime={item.createdAt.toISOString()}>
                  {new Intl.DateTimeFormat("fa-IR", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(item.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p>هنوز فعالیتی ثبت نشده است.</p>
        )}
      </section>
    </>
  );
}
