export const permissionRegistry = {
  "dashboard.view": "مشاهده داشبورد",
  "users.view": "مشاهده کاربران",
  "users.edit": "ویرایش کاربران",
  "courses.view": "مشاهده دوره‌ها",
  "courses.create": "ایجاد دوره",
  "courses.edit": "ویرایش دوره",
  "courses.publish": "انتشار دوره",
  "placement_tests.view": "مشاهده آزمون‌ها",
  "placement_tests.create": "ایجاد آزمون",
  "placement_tests.edit": "ویرایش آزمون",
  "placement_tests.publish": "انتشار آزمون",
  "placement_attempts.view": "مشاهده پاسخ‌ها",
  "placement_results.export": "خروجی نتایج",
  "contacts.view": "مشاهده درخواست‌ها",
  "contacts.update": "پیگیری درخواست‌ها",
  "contacts.export": "خروجی درخواست‌ها",
  "content.view": "مشاهده محتوا",
  "content.edit": "ویرایش محتوا",
  "settings.view": "مشاهده تنظیمات",
  "settings.edit": "ویرایش تنظیمات",
  "audit_logs.view": "مشاهده گزارش فعالیت",
  "roles.manage": "مدیریت نقش‌ها و دسترسی‌ها",
} as const;

export type PermissionKey = keyof typeof permissionRegistry;
export const permissionKeys = Object.freeze(
  Object.keys(permissionRegistry) as PermissionKey[],
);

export function isPermissionKey(value: string): value is PermissionKey {
  return Object.hasOwn(permissionRegistry, value);
}

export function hasPermission(
  permissions: ReadonlySet<PermissionKey>,
  permission: PermissionKey,
) {
  return permissions.has(permission);
}
export function hasAnyPermission(
  permissions: ReadonlySet<PermissionKey>,
  required: readonly PermissionKey[],
) {
  return required.some((permission) => permissions.has(permission));
}
export function hasAllPermissions(
  permissions: ReadonlySet<PermissionKey>,
  required: readonly PermissionKey[],
) {
  return required.every((permission) => permissions.has(permission));
}
