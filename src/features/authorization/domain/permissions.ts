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
  "crm.view": "مشاهده سوابق ارتباط",
  "crm.manage": "ثبت ارتباط با کاربر",
  "crm.export": "خروجی اکسل سوابق ارتباط",
  "campaigns.view": "مشاهده کمپین‌ها و شرکت‌کنندگان",
  "campaigns.manage": "مدیریت کمپین‌ها و وضعیت پیگیری",
  "campaigns.export": "خروجی اکسل شرکت‌کنندگان کمپین",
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

export const permissionGroups = [
  {
    key: "campaigns",
    label: "کمپین‌ها",
    permissions: ["campaigns.view", "campaigns.manage", "campaigns.export"],
  },
  {
    key: "crm",
    label: "مدیریت ارتباط با کاربران",
    permissions: ["crm.view", "crm.manage", "crm.export"],
  },
  {
    key: "dashboard",
    label: "داشبورد مدیریت",
    permissions: ["dashboard.view"],
  },
  {
    key: "users",
    label: "کاربران",
    permissions: ["users.view", "users.edit"],
  },
  {
    key: "courses",
    label: "دوره‌ها",
    permissions: [
      "courses.view",
      "courses.create",
      "courses.edit",
      "courses.publish",
    ],
  },
  {
    key: "instructors",
    label: "مدرس‌ها",
    permissions: [
      "instructors.view",
      "instructors.create",
      "instructors.edit",
      "instructors.publish",
    ],
  },
  {
    key: "branches",
    label: "شعب",
    permissions: ["branches.view", "branches.edit", "branches.publish"],
  },
  {
    key: "media",
    label: "رسانه‌ها",
    permissions: ["media.view", "media.upload", "media.delete"],
  },
  {
    key: "placement",
    label: "آزمون تعیین سطح",
    permissions: [
      "placement_tests.view",
      "placement_tests.create",
      "placement_tests.edit",
      "placement_tests.publish",
      "placement_attempts.view",
      "placement_attempts.review",
      "placement_attempts.note",
      "placement_results.export",
      "placement_requests.view",
      "placement_requests.approve",
    ],
  },
  {
    key: "discounts",
    label: "کدهای تخفیف",
    permissions: ["discount_codes.view", "discount_codes.edit"],
  },
  {
    key: "rewards",
    label: "گردونه و جوایز",
    permissions: [
      "reward_wheels.view",
      "reward_wheels.create",
      "reward_wheels.edit",
      "reward_wheels.publish",
      "reward_wheel_results.view",
      "reward_wheel_results.manage",
    ],
  },
  {
    key: "contacts",
    label: "پیام‌ها و درخواست‌ها",
    permissions: ["contacts.view", "contacts.update", "contacts.export"],
  },
  {
    key: "content",
    label: "محتوا",
    permissions: ["content.view", "content.edit"],
  },
  {
    key: "settings",
    label: "تنظیمات",
    permissions: ["settings.view", "settings.edit"],
  },
  {
    key: "audit",
    label: "گزارش فعالیت‌ها",
    permissions: ["audit_logs.view"],
  },
  {
    key: "access",
    label: "مدیریت دسترسی‌ها",
    permissions: ["roles.manage"],
  },
] as const satisfies readonly {
  key: string;
  label: string;
  permissions: readonly PermissionKey[];
}[];

export const permissionDependencies: Partial<
  Record<PermissionKey, readonly PermissionKey[]>
> = {
  "crm.manage": ["crm.view"],
  "crm.export": ["crm.view"],
  "campaigns.manage": ["campaigns.view"],
  "campaigns.export": ["campaigns.view"],
  "users.edit": ["users.view"],
  "courses.create": ["courses.view"],
  "courses.edit": ["courses.view"],
  "courses.publish": ["courses.view"],
  "instructors.create": ["instructors.view"],
  "instructors.edit": ["instructors.view"],
  "instructors.publish": ["instructors.view"],
  "branches.edit": ["branches.view"],
  "branches.publish": ["branches.view"],
  "media.upload": ["media.view"],
  "media.delete": ["media.view"],
  "placement_tests.create": ["placement_tests.view"],
  "placement_tests.edit": ["placement_tests.view"],
  "placement_tests.publish": ["placement_tests.view"],
  "placement_attempts.review": ["placement_attempts.view"],
  "placement_attempts.note": ["placement_attempts.view"],
  "placement_results.export": ["placement_attempts.view"],
  "placement_requests.approve": ["placement_requests.view"],
  "discount_codes.edit": ["discount_codes.view"],
  "reward_wheels.create": ["reward_wheels.view"],
  "reward_wheels.edit": ["reward_wheels.view"],
  "reward_wheels.publish": ["reward_wheels.view"],
  "reward_wheel_results.manage": ["reward_wheel_results.view"],
  "contacts.update": ["contacts.view"],
  "contacts.export": ["contacts.view"],
  "content.edit": ["content.view"],
  "settings.edit": ["settings.view"],
};

export function expandPermissionDependencies(
  requested: Iterable<PermissionKey>,
) {
  const expanded = new Set<PermissionKey>(["dashboard.view", ...requested]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const permission of expanded) {
      for (const dependency of permissionDependencies[permission] ?? []) {
        if (!expanded.has(dependency)) {
          expanded.add(dependency);
          changed = true;
        }
      }
    }
  }
  return expanded;
}

export function removePermissionAndDependents(
  current: Iterable<PermissionKey>,
  removed: PermissionKey,
) {
  const remaining = new Set(current);
  remaining.delete(removed);
  let changed = true;
  while (changed) {
    changed = false;
    for (const permission of remaining) {
      if ((permissionDependencies[permission] ?? []).includes(removed)) {
        remaining.delete(permission);
        changed = true;
      }
    }
  }
  return remaining;
}
