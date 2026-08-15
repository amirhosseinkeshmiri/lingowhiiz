import type { Metadata } from "next";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { LogoutButton } from "@/features/auth/presentation/logout-button";
import { AccountNavigation } from "@/features/account/presentation/account-navigation";

import "./account.css";

export const metadata: Metadata = {
  title: { default: "حساب کاربری", template: "%s | حساب کاربری" },
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAuthenticatedUser("/account");
  return (
    <div className="account-shell ui-container">
      <header className="account-shell__header">
        <div>
          <p className="account-eyebrow">فضای شخصی یادگیرنده</p>
          <strong>حساب کاربری لینگوویز</strong>
        </div>
        <LogoutButton />
      </header>
      <AccountNavigation />
      <div className="account-shell__content">{children}</div>
    </div>
  );
}
