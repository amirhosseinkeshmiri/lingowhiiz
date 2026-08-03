"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  isAdminRouteActive,
  type AdminNavigationItem,
} from "../application/navigation";

export function AdminNavigation({
  items,
  onNavigate,
}: {
  items: readonly AdminNavigationItem[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="ناوبری مدیریت">
      <ul className="admin-nav-list">
        {items.map((item) => {
          const active = isAdminRouteActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={active ? "is-active" : ""}
                aria-current={active ? "page" : undefined}
                {...(onNavigate ? { onClick: onNavigate } : {})}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
