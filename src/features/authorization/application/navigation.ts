import type { PermissionKey } from "../domain/permissions";
import { hasAllPermissions } from "../domain/permissions";

export type AdminNavigationItem = {
  label: string;
  href: "/admin" | "/admin/audit-logs" | "/admin/roles";
  requiredPermissions: readonly PermissionKey[];
};

export const adminNavigation = [
  { label: "داشبورد", href: "/admin", requiredPermissions: ["dashboard.view"] },
  {
    label: "گزارش فعالیت‌ها",
    href: "/admin/audit-logs",
    requiredPermissions: ["audit_logs.view"],
  },
  {
    label: "نقش‌ها و دسترسی‌ها",
    href: "/admin/roles",
    requiredPermissions: ["roles.manage"],
  },
] as const satisfies readonly AdminNavigationItem[];

export function filterAdminNavigation(permissions: ReadonlySet<PermissionKey>) {
  return adminNavigation.filter((item) =>
    hasAllPermissions(permissions, item.requiredPermissions),
  );
}
export function isAdminRouteActive(
  pathname: string,
  href: AdminNavigationItem["href"],
) {
  return href === "/admin"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}
