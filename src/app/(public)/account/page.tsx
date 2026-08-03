import type { Metadata } from "next";
import Link from "next/link";
import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { LogoutButton } from "@/features/auth/presentation/logout-button";
export const metadata: Metadata = {
  title: "حساب کاربری",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  await requireAuthenticatedUser("/account");
  return (
    <section className="auth-page ui-container">
      <div className="auth-card">
        <p className="auth-eyebrow">حساب فنی</p>
        <h1>شما وارد شده‌اید</h1>
        <p>
          این صفحه فقط برای بررسی فنی ورود امن ایجاد شده و داشبورد دانش‌آموز
          نیست.
        </p>
        <Link
          className="ui-button ui-button--primary ui-button--medium"
          href="/account/placement-tests"
        >
          سابقه آزمون‌های تعیین سطح
        </Link>
        <LogoutButton />
      </div>
    </section>
  );
}
