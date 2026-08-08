import Link from "next/link";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import {
  contactFilterSchema,
  parseContactSearchParams,
} from "@/features/contact/domain/filters";
import { getAdminContacts } from "@/features/contact/infrastructure/queries";
import {
  contactMethodLabels,
  contactPriorityLabels,
  contactStatusLabels,
} from "@/features/contact/presentation/labels";
import { Pagination } from "@/features/catalog/presentation/pagination";

export const dynamic = "force-dynamic";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireAdminRoutePermission("contacts.view");
  const raw = parseContactSearchParams(await searchParams);
  const filters = contactFilterSchema.parse(raw);
  const data = await getAdminContacts(filters);
  const params = new URLSearchParams(raw as Record<string, string>);
  params.delete("page");
  return (
    <section className="admin-page contact-admin-list-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">پشتیبانی</p>
          <h1>پیام‌ها و درخواست‌ها</h1>
          <p>فهرست خصوصی درخواست‌های واقعی ثبت‌شده در فرم تماس.</p>
        </div>
        {context.permissions.has("contacts.export") ? (
          <Link
            className="ui-button ui-button--secondary ui-button--small"
            href={`/admin/contacts/export?${params.toString()}`}
          >
            خروجی CSV همین فیلترها
          </Link>
        ) : null}
      </header>
      <form className="contact-admin-filters">
        <label>
          جست‌وجو
          <input
            className="ui-input"
            name="q"
            defaultValue={filters.q}
            maxLength={100}
            placeholder="نام، موبایل، ایمیل، موضوع یا شناسه"
          />
        </label>
        <label>
          وضعیت
          <select
            className="ui-select"
            name="status"
            defaultValue={filters.status}
          >
            <option value="ALL">همه</option>
            {Object.entries(contactStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          اولویت
          <select
            className="ui-select"
            name="priority"
            defaultValue={filters.priority}
          >
            <option value="ALL">همه</option>
            {Object.entries(contactPriorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          مسئول
          <select
            className="ui-select"
            name="assignedTo"
            defaultValue={filters.assignedTo}
          >
            <option value="">همه</option>
            <option value="UNASSIGNED">بدون مسئول</option>
            {data.assignees.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          دوره
          <select
            className="ui-select"
            name="courseId"
            defaultValue={filters.courseId}
          >
            <option value="">همه</option>
            {data.courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          روش ترجیحی
          <select
            className="ui-select"
            name="method"
            defaultValue={filters.method}
          >
            <option value="">همه</option>
            {Object.entries(contactMethodLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          نوع فرستنده
          <select
            className="ui-select"
            name="identity"
            defaultValue={filters.identity}
          >
            <option value="ALL">همه</option>
            <option value="AUTHENTICATED">کاربر واردشده</option>
            <option value="GUEST">مهمان</option>
          </select>
        </label>
        <label>
          از تاریخ
          <input
            className="ui-input"
            type="date"
            name="from"
            defaultValue={filters.from}
          />
        </label>
        <label>
          تا تاریخ
          <input
            className="ui-input"
            type="date"
            name="to"
            defaultValue={filters.to}
          />
        </label>
        <label>
          ترتیب
          <select className="ui-select" name="sort" defaultValue={filters.sort}>
            <option value="newest">جدیدترین</option>
            <option value="oldest">قدیمی‌ترین</option>
            <option value="priority">اولویت</option>
          </select>
        </label>
        <button className="ui-button ui-button--primary ui-button--small">
          اعمال فیلترها
        </button>
      </form>
      <p>
        {new Intl.NumberFormat("fa-IR").format(data.total)} درخواست یافت شد.
      </p>
      {data.items.length ? (
        <div className="contact-admin-cards">
          {data.items.map((item) => (
            <article key={item.id}>
              <div className="contact-admin-card-heading">
                <div>
                  <p>
                    {item.fullName} · <bdi dir="ltr">{item.maskedPhone}</bdi>
                  </p>
                  <h2>{item.subject}</h2>
                </div>
                <span
                  className={`contact-status is-${item.status.toLowerCase()}`}
                >
                  {contactStatusLabels[item.status]}
                </span>
              </div>
              <dl className="contact-admin-summary">
                <div>
                  <dt>اولویت</dt>
                  <dd>{contactPriorityLabels[item.priority]}</dd>
                </div>
                <div>
                  <dt>روش تماس</dt>
                  <dd>{contactMethodLabels[item.preferredContactMethod]}</dd>
                </div>
                <div>
                  <dt>دوره</dt>
                  <dd>{item.courseTitleSnapshot ?? "—"}</dd>
                </div>
                <div>
                  <dt>مسئول</dt>
                  <dd>{item.assignedToLabel ?? "بدون مسئول"}</dd>
                </div>
                <div>
                  <dt>فرستنده</dt>
                  <dd>{item.userId ? "کاربر واردشده" : "مهمان"}</dd>
                </div>
                <div>
                  <dt>زمان ثبت</dt>
                  <dd>
                    <time dateTime={item.submittedAt.toISOString()}>
                      {item.submittedAt.toLocaleString("fa-IR")}
                    </time>
                  </dd>
                </div>
              </dl>
              <Link href={`/admin/contacts/${item.id}`}>بازکردن جزئیات</Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>درخواستی یافت نشد</h2>
          <p>
            فیلترها را تغییر دهید. داده آزمایشی یا پیام ساختگی نمایش داده
            نمی‌شود.
          </p>
        </div>
      )}
      <Pagination page={data.page} pageCount={data.pageCount} params={params} />
    </section>
  );
}
