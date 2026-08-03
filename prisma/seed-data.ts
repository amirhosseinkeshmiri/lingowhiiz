import {
  permissionKeys,
  permissionRegistry,
} from "../src/features/authorization/domain/permissions.ts";
import {
  roleKeys,
  roleRegistry,
} from "../src/features/authorization/domain/roles.ts";

export const systemRoles = roleKeys.map((key) => ({
  key,
  label: roleRegistry[key].label,
}));
export const permissions = permissionKeys.map((key) => ({
  key,
  label: permissionRegistry[key],
}));
export const rolePermissionKeys = Object.fromEntries(
  roleKeys.map((key) => [key, roleRegistry[key].permissions]),
) as {
  [
    Key in (typeof roleKeys)[number]
  ]: readonly (typeof permissionKeys)[number][];
};

export const sourceCourseCategories = [
  { key: "kids", title: "کودکان", slug: "kids", sortOrder: 10 },
  { key: "teens", title: "نوجوانان", slug: "teens", sortOrder: 20 },
  { key: "adults", title: "بزرگسالان", slug: "adults", sortOrder: 30 },
  {
    key: "business-english",
    title: "انگلیسی تجاری",
    slug: "business-english",
    sortOrder: 40,
  },
  { key: "ielts", title: "آیلتس", slug: "ielts", sortOrder: 50 },
  {
    key: "private-classes",
    title: "کلاس خصوصی",
    slug: "private-classes",
    sortOrder: 60,
  },
  {
    key: "online-classes",
    title: "کلاس آنلاین",
    slug: "online-classes",
    sortOrder: 70,
  },
] as const;

export const initialBranch = {
  key: "main-branch",
  title: "شعبه اصلی",
  slug: "main-branch",
} as const;
