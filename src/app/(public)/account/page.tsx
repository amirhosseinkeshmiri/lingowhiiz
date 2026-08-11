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
        <p className="auth-eyebrow">حساب کاربری</p>
        <h1>خوش آمدید</h1>
        <p>از این بخش می‌توانید سابقهٔ آزمون‌های تعیین سطح خود را ببینید.</p>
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
