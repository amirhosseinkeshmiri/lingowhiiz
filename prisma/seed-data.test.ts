import { describe, expect, it } from "vitest";

import {
  initialBranch,
  placementSkillCategories,
  permissions,
  rolePermissionKeys,
  sourceCourseCategories,
  systemRoles,
} from "./seed-data";
import { permissionKeys } from "../src/features/authorization/domain/permissions";

describe("reference seed data", () => {
  it("has unique stable role and permission keys", () => {
    expect(new Set(systemRoles.map(({ key }) => key)).size).toBe(
      systemRoles.length,
    );
    expect(new Set(permissions.map(({ key }) => key)).size).toBe(
      permissions.length,
    );
    expect(permissions.every(({ key }) => /^[a-z_]+\.[a-z_]+$/.test(key))).toBe(
      true,
    );
  });

  it("maps only declared permissions and creates no user", () => {
    const known = new Set(permissions.map(({ key }) => key));
    expect(
      Object.values(rolePermissionKeys)
        .flat()
        .every((key) => known.has(key)),
    ).toBe(true);
    expect(systemRoles).toHaveLength(8);
    expect(permissions.map(({ key }) => key)).toEqual(permissionKeys);
    expect(Object.keys(rolePermissionKeys).sort()).toEqual(
      systemRoles.map(({ key }) => key).sort(),
    );
  });

  it("owns only stable draft catalog bootstrap records", () => {
    expect(sourceCourseCategories).toHaveLength(7);
    expect(new Set(sourceCourseCategories.map(({ key }) => key)).size).toBe(7);
    expect(initialBranch).toEqual({
      key: "main-branch",
      title: "شعبه اصلی",
      slug: "main-branch",
    });
  });

  it("owns only unique stable placement skill references", () => {
    expect(placementSkillCategories).toHaveLength(7);
    expect(new Set(placementSkillCategories.map(({ key }) => key)).size).toBe(
      7,
    );
  });
});
