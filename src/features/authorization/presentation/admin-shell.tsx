import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { officialBrand } from "@/config/brand";
import { LogoutButton } from "@/features/auth/presentation/logout-button";
import type { AdminNavigationItem } from "../application/navigation";
import { AdminMobileDrawer } from "./admin-mobile-drawer";
import { AdminNavigation } from "./admin-navigation";

export function AdminShell({
  items,
  children,
}: {
  items: readonly AdminNavigationItem[];
  children: ReactNode;
}) {
  return (
    <div className="admin-shell">
      <a className="admin-skip-link" href="#main-content">
        رفتن به محتوای اصلی
      </a>
      <aside className="admin-sidebar">
        <Link
          className="admin-brand"
          href="/admin"
          aria-label={`${officialBrand.englishName} — مدیریت`}
        >
          <Image
            className="admin-brand__logo"
            src={officialBrand.logoPath}
            width={500}
            height={500}
            sizes="72px"
            loading="eager"
            alt=""
          />
          <span>لینگوویز · مدیریت</span>
        </Link>
        <AdminNavigation items={items} />
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <AdminMobileDrawer items={items} />
          <span className="admin-account" aria-label="حساب مدیریتی فعال">
            حساب مدیر
          </span>
          <LogoutButton />
        </header>
        <main id="main-content" className="admin-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
