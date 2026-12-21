import { describe, expect, it } from "vitest";
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  isPermissionKey,
  permissionKeys,
  permissionGroups,
  expandPermissionDependencies,
  removePermissionAndDependents,
} from "./permissions";
import { roleKeys, roleRegistry } from "./roles";
describe("authorization policy", () => {
  it("keeps a unique typed permission registry without wildcards", () => {
    expect(new Set(permissionKeys).size).toBe(permissionKeys.length);
    expect(permissionKeys).toHaveLength(50);
    expect(permissionKeys.some((key) => key.includes("*"))).toBe(false);
    expect(isPermissionKey("dashboard.view")).toBe(true);
    expect(isPermissionKey("dashboard.veiw")).toBe(false);
  });
  it("adds CRM viewing without granting unrelated operational permissions", () => {
    expect(expandPermissionDependencies(["crm.manage", "crm.export"])).toEqual(
      new Set(["dashboard.view", "crm.view", "crm.manage", "crm.export"]),
    );
  });
  it("registers campaign permissions without default role grants", () => {
    const campaignKeys = [
      "campaigns.view",
      "campaigns.manage",
      "campaigns.export",
    ] as const;
    for (const key of campaignKeys) {
      expect(isPermissionKey(key)).toBe(true);
      for (const role of Object.values(roleRegistry)) {
        if (role === roleRegistry.platform_owner) {
          expect(role.permissions).toContain(key);
          continue;
        }
        expect(role.permissions).not.toContain(key);
      }
    }

    for (const key of ["campaigns.manage", "campaigns.export"] as const) {
      expect(expandPermissionDependencies([key])).toEqual(
        new Set(["dashboard.view", "campaigns.view", key]),
      );
    }
    expect(
      removePermissionAndDependents(campaignKeys, "campaigns.view"),
    ).toEqual(new Set());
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
    expect(roleKeys).toHaveLength(8);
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
    const existingPermissions = permissionKeys.filter(
      (key) => !key.startsWith("campaigns."),
    );
    expect(roleRegistry.administrator.permissions).toEqual(existingPermissions);
    expect(roleRegistry.super_administrator.permissions).toEqual(
      existingPermissions,
    );
  });
  it("groups every manageable permission once with Persian labels", () => {
    const grouped = permissionGroups.flatMap(({ permissions }) => permissions);
    expect(grouped).toHaveLength(permissionKeys.length);
    expect(new Set(grouped)).toEqual(new Set(permissionKeys));
    expect(
      permissionGroups.every(
        (group) => group.label.trim() && group.permissions.length,
      ),
    ).toBe(true);
  });
  it("adds placement view dependencies and removes unusable dependents", () => {
    expect(
      expandPermissionDependencies(["placement_requests.approve"]),
    ).toEqual(
      new Set([
        "dashboard.view",
        "placement_requests.approve",
        "placement_requests.view",
      ]),
    );
    expect(
      removePermissionAndDependents(
        ["placement_requests.view", "placement_requests.approve"],
        "placement_requests.view",
      ),
    ).toEqual(new Set());
  });
});
