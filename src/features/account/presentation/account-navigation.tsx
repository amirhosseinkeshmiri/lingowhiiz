"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/account", label: "نمای کلی", exact: true },
  { href: "/account/placement-tests", label: "آزمون‌های تعیین سطح" },
  { href: "/account/contacts", label: "درخواست‌های تماس" },
  { href: "/account/profile", label: "اطلاعات حساب" },
] as const;

export function AccountNavigation() {
  const pathname = usePathname();
  return (
    <nav className="account-navigation" aria-label="بخش‌های حساب کاربری">
      <ul>
        {items.map((item) => {
          const active =
            item.href === "/account"
              ? pathname === item.href
              : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
