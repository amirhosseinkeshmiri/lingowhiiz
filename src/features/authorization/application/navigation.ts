import type { PermissionKey } from "../domain/permissions";
import { hasAllPermissions } from "../domain/permissions";

export type AdminNavigationItem = {
  label: string;
  href:
    | "/admin"
    | "/admin/access"
    | "/admin/users"
    | "/admin/crm"
    | "/admin/campaigns"
    | "/admin/courses"
    | "/admin/course-languages"
    | "/admin/course-categories"
    | "/admin/instructors"
    | "/admin/branches"
    | "/admin/media"
    | "/admin/placement-tests"
    | "/admin/placement-attempts"
    | "/admin/placement-requests"
    | "/admin/finance"
    | "/admin/discount-codes"
    | "/admin/reward-wheels"
    | "/admin/contacts"
    | "/admin/content"
    | "/admin/audit-logs"
    | "/admin/roles";
  requiredPermissions: readonly PermissionKey[];
};

export const adminNavigation = [
  {
    label: "کمپین‌ها",
    href: "/admin/campaigns",
    requiredPermissions: ["campaigns.view"],
  },
  {
    label: "مدیریت ارتباط با کاربران",
    href: "/admin/crm",
    requiredPermissions: ["crm.view"],
  },
  { label: "داشبورد", href: "/admin", requiredPermissions: ["dashboard.view"] },
  {
    label: "مدیریت دسترسی‌ها",
    href: "/admin/access",
    requiredPermissions: ["roles.manage"],
  },
  {
    label: "کاربران",
    href: "/admin/users",
    requiredPermissions: ["users.view"],
  },
  {
    label: "دوره‌ها",
    href: "/admin/courses",
    requiredPermissions: ["courses.view"],
  },
  {
    label: "دسته‌بندی دوره‌ها",
    href: "/admin/course-categories",
    requiredPermissions: ["courses.edit"],
  },
  {
    label: "زبان‌های دوره",
    href: "/admin/course-languages",
    requiredPermissions: ["courses.edit"],
  },
  {
    label: "مدرس‌ها",
    href: "/admin/instructors",
    requiredPermissions: ["instructors.view"],
  },
  {
    label: "شعب",
    href: "/admin/branches",
    requiredPermissions: ["branches.view"],
  },
  {
    label: "رسانه‌ها",
    href: "/admin/media",
    requiredPermissions: ["media.view"],
  },
  {
    label: "آزمون‌های تعیین سطح",
    href: "/admin/placement-tests",
    requiredPermissions: ["placement_tests.view"],
  },
  {
    label: "بررسی تلاش‌های آزمون",
    href: "/admin/placement-attempts",
    requiredPermissions: ["placement_attempts.view"],
  },
  {
    label: "تأیید دوره‌های پیشنهادی",
    href: "/admin/placement-requests",
    requiredPermissions: ["placement_requests.view"],
  },
  {
    label: "مالی",
    href: "/admin/finance",
    requiredPermissions: ["placement_requests.view"],
  },
  {
    label: "کدهای تخفیف",
    href: "/admin/discount-codes",
    requiredPermissions: ["discount_codes.view"],
  },
  {
    label: "گردونه",
    href: "/admin/reward-wheels",
    requiredPermissions: ["reward_wheels.view"],
  },
  {
    label: "پیام‌ها و درخواست‌ها",
    href: "/admin/contacts",
    requiredPermissions: ["contacts.view"],
  },
  {
    label: "محتوا",
    href: "/admin/content",
    requiredPermissions: ["content.view"],
  },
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
