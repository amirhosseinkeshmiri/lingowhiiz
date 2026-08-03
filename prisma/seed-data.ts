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
