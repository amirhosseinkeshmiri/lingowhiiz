import Link from "next/link";
export default function UnauthorizedPage() {
  return (
    <main id="main-content" className="admin-unauthorized" tabIndex={-1}>
      <div className="admin-panel">
        <p>دسترسی محدود</p>
        <h1>اجازه ورود به این بخش را ندارید</h1>
        <p>حساب شما فعال است، اما دسترسی مدیریتی برای آن تعریف نشده است.</p>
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
