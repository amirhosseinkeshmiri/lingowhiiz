import { describe, expect, it } from "vitest";
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  isPermissionKey,
  permissionKeys,
} from "./permissions";
import { roleKeys, roleRegistry } from "./roles";
describe("authorization policy", () => {
  it("keeps a unique typed permission registry without wildcards", () => {
    expect(new Set(permissionKeys).size).toBe(permissionKeys.length);
    expect(permissionKeys).toHaveLength(42);
    expect(permissionKeys.some((key) => key.includes("*"))).toBe(false);
    expect(isPermissionKey("dashboard.view")).toBe(true);
    expect(isPermissionKey("dashboard.veiw")).toBe(false);
  });
  it("evaluates individual, any, and all requirements", () => {
    const granted = new Set(["dashboard.view", "content.view"] as const);
    expect(hasPermission(granted, "dashboard.view")).toBe(true);
    expect(hasAnyPermission(granted, ["roles.manage", "content.view"])).toBe(
      true,
    );
    expect(hasAllPermissions(granted, ["dashboard.view", "content.view"])).toBe(
      true,
    );
    expect(hasAllPermissions(granted, ["dashboard.view", "roles.manage"])).toBe(
      false,
    );
  });
  it("defines least-privilege specialist roles and explicit full roles", () => {
    expect(roleKeys).toHaveLength(7);
    expect(roleRegistry.student.permissions).toEqual([]);
    expect(roleRegistry.content_editor.permissions).not.toContain(
      "courses.publish",
    );
    expect(roleRegistry.support_agent.permissions).toEqual([
      "dashboard.view",
      "contacts.view",
      "contacts.update",
    ]);
    expect(roleRegistry.placement_test_manager.permissions).not.toContain(
      "roles.manage",
    );
    expect(roleRegistry.placement_test_manager.permissions).toContain(
      "placement_attempts.review",
    );
    expect(roleRegistry.placement_test_manager.permissions).toContain(
      "placement_requests.approve",
    );
    expect(roleRegistry.placement_test_manager.permissions).not.toContain(
      "courses.edit",
    );
    expect(roleRegistry.placement_test_manager.permissions).not.toContain(
      "courses.create",
    );
    expect(roleRegistry.content_editor.permissions).not.toContain(
      "placement_attempts.view",
    );
    expect(roleRegistry.content_editor.permissions).toContain("content.view");
    expect(roleRegistry.content_editor.permissions).toContain("content.edit");
    expect(roleRegistry.content_editor.permissions).not.toContain(
      "roles.manage",
    );
    expect(roleRegistry.support_agent.permissions).not.toContain(
      "placement_attempts.view",
    );
    expect(roleRegistry.support_agent.permissions).not.toContain(
      "reward_wheels.edit",
    );
    expect(roleRegistry.super_administrator.permissions).toEqual(
      permissionKeys,
    );
  });
});
