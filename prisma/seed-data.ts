export const systemRoles = [
  { key: "student", label: "زبان‌آموز" },
  { key: "staff", label: "کارشناس" },
  { key: "administrator", label: "مدیر سامانه" },
] as const;

export const permissions = [
  "dashboard.view",
  "users.view",
  "users.edit",
  "courses.view",
  "courses.create",
  "courses.edit",
  "courses.publish",
  "placement_tests.view",
  "placement_tests.create",
  "placement_tests.edit",
  "placement_tests.publish",
  "placement_attempts.view",
  "placement_results.export",
  "contacts.view",
  "contacts.update",
  "contacts.export",
  "content.view",
  "content.edit",
  "settings.view",
  "settings.edit",
  "audit_logs.view",
  "roles.manage",
].map((key) => ({ key, label: key })) as ReadonlyArray<
  Readonly<{ key: string; label: string }>
>;

export const rolePermissionKeys = {
  student: [] as string[],
  staff: [
    "dashboard.view",
    "users.view",
    "courses.view",
    "placement_tests.view",
    "placement_attempts.view",
    "contacts.view",
    "contacts.update",
    "content.view",
  ],
  administrator: permissions.map(({ key }) => key),
} satisfies Record<(typeof systemRoles)[number]["key"], string[]>;
