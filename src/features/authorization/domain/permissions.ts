export const permissionRegistry = {
  "dashboard.view": "مشاهده داشبورد",
  "users.view": "مشاهده کاربران",
  "users.edit": "ویرایش کاربران",
  "courses.view": "مشاهده دوره‌ها",
  "courses.create": "ایجاد دوره",
  "courses.edit": "ویرایش دوره",
  "courses.publish": "انتشار دوره",
  "instructors.view": "مشاهده مدرس‌ها",
  "instructors.create": "ایجاد مدرس",
  "instructors.edit": "ویرایش مدرس",
  "instructors.publish": "انتشار مدرس",
  "branches.view": "مشاهده شعب",
  "branches.edit": "ویرایش شعب",
  "branches.publish": "انتشار شعب",
  "media.view": "مشاهده رسانه‌ها",
  "media.upload": "بارگذاری رسانه",
  "media.delete": "حذف رسانه بدون استفاده",
  "placement_tests.view": "مشاهده آزمون‌ها",
  "placement_tests.create": "ایجاد آزمون",
  "placement_tests.edit": "ویرایش آزمون",
  "placement_tests.publish": "انتشار آزمون",
  "placement_attempts.view": "مشاهده پاسخ‌ها",
  "placement_attempts.review": "بررسی پاسخ‌ها و وضعیت آزمون",
  "placement_attempts.note": "ثبت یادداشت داخلی آزمون",
  "placement_results.export": "خروجی نتایج",
  "placement_requests.view": "مشاهده درخواست‌های تأیید دوره",
  "placement_requests.approve": "تأیید دوره پیشنهادی",
  "discount_codes.view": "مشاهده کدهای تخفیف",
  "discount_codes.edit": "مدیریت کدهای تخفیف",
  "reward_wheels.view": "مشاهده گردونه‌ها",
  "reward_wheels.create": "ایجاد گردونه",
  "reward_wheels.edit": "ویرایش گردونه و جایزه‌ها",
  "reward_wheels.publish": "انتشار گردونه",
  "reward_wheel_results.view": "مشاهده نتایج گردونه",
  "reward_wheel_results.manage": "مدیریت تحویل جایزه‌ها",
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
