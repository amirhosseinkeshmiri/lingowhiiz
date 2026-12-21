import { permissionKeys, type PermissionKey } from "./permissions.ts";

// Campaign grants require an explicit rollout, including for built-in admins.
const defaultAdminPermissions = Object.freeze(
  permissionKeys.filter((key) => !key.startsWith("campaigns.")),
);

export const roleRegistry = {
  platform_owner: { label: "مالک پلتفرم", permissions: permissionKeys },
  student: { label: "زبان‌آموز", permissions: [] },
  staff: {
    label: "کارشناس",
    permissions: [
      "dashboard.view",
      "users.view",
      "courses.view",
      "placement_tests.view",
      "contacts.view",
      "contacts.update",
      "content.view",
    ],
  },
  content_editor: {
    label: "ویرایشگر محتوا",
    permissions: [
      "dashboard.view",
      "content.view",
      "content.edit",
      "courses.view",
      "courses.edit",
      "courses.create",
      "instructors.view",
      "instructors.create",
      "instructors.edit",
      "branches.view",
      "branches.edit",
      "media.view",
      "media.upload",
    ],
  },
  support_agent: {
    label: "کارشناس پشتیبانی",
    permissions: ["dashboard.view", "contacts.view", "contacts.update"],
  },
  placement_test_manager: {
    label: "مدیر آزمون تعیین سطح",
    permissions: [
      "dashboard.view",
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
  administrator: {
    label: "مدیر سامانه",
    // Phase 4 historically granted every stable permission. Preserve that
    // compatibility; future narrowing requires an owner-approved data plan.
    permissions: defaultAdminPermissions,
  },
  super_administrator: {
    label: "مدیر ارشد سامانه",
    permissions: defaultAdminPermissions,
  },
} as const satisfies Record<
  string,
  { label: string; permissions: readonly PermissionKey[] }
>;

export type RoleKey = keyof typeof roleRegistry;
export const roleKeys = Object.freeze(Object.keys(roleRegistry) as RoleKey[]);
