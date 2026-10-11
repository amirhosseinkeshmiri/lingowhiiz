import { describe, expect, it } from "vitest";
import { filterAdminNavigation, isAdminRouteActive } from "./navigation";
describe("admin navigation", () => {
  it("shows only server-approved destinations", () => {
    expect(filterAdminNavigation(new Set(["dashboard.view"]))).toEqual([
      expect.objectContaining({ href: "/admin" }),
    ]);
    expect(
      filterAdminNavigation(new Set(["dashboard.view", "audit_logs.view"])),
    ).toHaveLength(2);
    expect(
      filterAdminNavigation(
        new Set(["dashboard.view", "roles.manage", "audit_logs.view"]),
      ),
    ).toHaveLength(4);
    expect(
      filterAdminNavigation(new Set(["dashboard.view", "courses.view"])),
    ).toEqual([
      expect.objectContaining({ href: "/admin" }),
      expect.objectContaining({ href: "/admin/courses" }),
    ]);
  });
  it("matches the root exactly and nested routes intentionally", () => {
    expect(isAdminRouteActive("/admin/roles", "/admin")).toBe(false);
    expect(isAdminRouteActive("/admin/roles/detail", "/admin/roles")).toBe(
      true,
    );
  });
  it("exposes the user directory only with users.view", () => {
    expect(
      filterAdminNavigation(new Set(["users.view"])).map(({ href }) => href),
    ).toEqual(["/admin/users"]);
    expect(filterAdminNavigation(new Set([]))).toEqual([]);
  });
  it("separates authoring navigation from private attempt review", () => {
    expect(
      filterAdminNavigation(new Set(["placement_tests.view"])).map(
        ({ href }) => href,
      ),
    ).toEqual(["/admin/placement-tests"]);
    expect(
      filterAdminNavigation(new Set(["placement_attempts.view"])).map(
        ({ href }) => href,
      ),
    ).toEqual(["/admin/placement-attempts"]);
  });
  it("shows category and language management to course editors", () => {
    expect(
      filterAdminNavigation(new Set(["courses.edit"])).map(({ href }) => href),
    ).toEqual(["/admin/course-categories", "/admin/course-languages"]);
  });
  it("requires explicit Reward Wheel access", () => {
    expect(
      filterAdminNavigation(new Set(["reward_wheels.view"])).map(
        ({ href }) => href,
      ),
    ).toEqual(["/admin/reward-wheels"]);
    expect(
      filterAdminNavigation(new Set([])).map(({ href }) => href),
    ).not.toContain("/admin/reward-wheels");
  });
  it("keeps the private approval queue behind its own permission", () => {
    expect(
      filterAdminNavigation(new Set(["placement_requests.view"])).map(
        ({ href }) => href,
      ),
    ).toEqual(["/admin/placement-requests", "/admin/finance"]);
    expect(
      filterAdminNavigation(new Set(["placement_attempts.view"])).map(
        ({ href }) => href,
      ),
    ).not.toContain("/admin/placement-requests");
  });
  it("keeps finance navigation aligned with existing payment visibility", () => {
    expect(
      filterAdminNavigation(new Set(["placement_requests.view"])).map(
        ({ href }) => href,
      ),
    ).toContain("/admin/finance");
    expect(
      filterAdminNavigation(new Set(["placement_requests.approve"])).map(
        ({ href }) => href,
      ),
    ).not.toContain("/admin/finance");
  });
  it("shows access management only to role managers", () => {
    expect(
      filterAdminNavigation(new Set(["roles.manage"])).map(({ href }) => href),
    ).toEqual(["/admin/access", "/admin/roles"]);
    expect(
      filterAdminNavigation(new Set(["users.view"])).map(({ href }) => href),
    ).not.toContain("/admin/access");
  });
});
