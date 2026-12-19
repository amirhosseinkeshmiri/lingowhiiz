import Link from "next/link";
import { boundedPage } from "@/features/account/domain/presentation";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { Pagination } from "@/features/catalog/presentation/pagination";
import { crmFilters } from "@/features/crm/domain";
import { contactPage, contactWhere } from "@/features/crm/queries";
import { contactName, ContactSummary } from "@/features/crm/summary";
import "./crm.css";

export default async function CrmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminRoutePermission("crm.view");
  const raw = await searchParams;
  const filters = crmFilters(
    new URLSearchParams(
      Object.entries(raw).flatMap(([key, value]) =>
        typeof value === "string" ? [[key, value]] : [],
      ),
    ),
  );
  const params = new URLSearchParams(filters);
  const result = await contactPage(
    contactWhere(filters),
    boundedPage(
      typeof raw.page === "string" ? raw.page : undefined,
      Number.MAX_SAFE_INTEGER / 25,
    ),
  );
  return (
    <section className="admin-page crm-page">
      <header className="admin-page-heading">
        <div>
          <h1>مدیریت ارتباط با کاربران</h1>
          <Link href="/admin/crm/campaigns">شرکت‌کنندگان کمپین‌ها</Link>
          <p>مخاطبان، سوابق ارتباط و تاریخ پیگیری را بررسی کنید.</p>
        </div>
        {actor.permissions.has("crm.export") ? (
          <a
            className="ui-button ui-button--secondary ui-button--medium"
            href={`/admin/crm/export.xlsx?${params}`}
          >
            خروجی اکسل
          </a>
        ) : null}
      </header>
      <form className="admin-panel crm-filters">
        <label>
          نام یا شماره موبایل
          <input
            className="ui-input"
            name="q"
            maxLength={80}
            defaultValue={filters.q}
          />
        </label>
        <label>
          سابقه ارتباط
          <select
            className="ui-select"
            name="history"
            defaultValue={filters.history}
          >
            <option value="">همه</option>
            <option value="yes">دارای سابقه</option>
            <option value="no">بدون سابقه</option>
          </select>
        </label>
        <label>
          پیگیری
          <select
            className="ui-select"
            name="follow"
            defaultValue={filters.follow}
          >
            <option value="">همه</option>
            <option value="due">سررسید پیگیری</option>
            <option value="yes">دارای پیگیری</option>
            <option value="no">بدون پیگیری</option>
          </select>
        </label>
        <label>
          ارتباط از تاریخ
          <input
            className="ui-input"
            type="date"
            name="from"
            defaultValue={filters.from}
          />
        </label>
        <label>
          ارتباط تا تاریخ
          <input
            className="ui-input"
            type="date"
            name="to"
            defaultValue={filters.to}
          />
        </label>
        <button className="ui-button ui-button--primary ui-button--medium">
          اعمال فیلتر
        </button>
        <Link href="/admin/crm">پاک کردن فیلترها</Link>
      </form>
      {result.items.map((contact) => (
        <article className="admin-panel" key={contact.id}>
          <h2>
            <Link href={`/admin/crm/${contact.id}`}>
              {contactName(contact)}
            </Link>
          </h2>
          <ContactSummary contact={contact} />
        </article>
      ))}
      {!result.items.length ? <p>مخاطبی پیدا نشد.</p> : null}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={params}
      />
    </section>
  );
}
