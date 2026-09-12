import Link from "next/link";
export default function UnauthorizedPage() {
  return (
    <main id="main-content" className="admin-unauthorized" tabIndex={-1}>
      <div className="admin-panel">
        <p>دسترسی محدود</p>
        <h1>شما دسترسی لازم برای این بخش را ندارید.</h1>
        <p>
          حساب شما فعال است، اما این بخش در دسترسی‌های مدیریتی شما قرار ندارد.
          برای دریافت دسترسی با مدیر سیستم تماس بگیرید.
        </p>
        <div className="admin-safe-links">
          <Link className="ui-button ui-button--primary" href="/account">
            بازگشت به حساب
          </Link>
          <Link className="ui-button ui-button--outline" href="/">
            صفحه اصلی
          </Link>
        </div>
      </div>
    </main>
  );
}
