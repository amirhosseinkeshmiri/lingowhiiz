import { describe, expect, it } from "vitest";

import {
  footerGroups,
  getFooterGroups,
  getPrimaryNavigation,
  isRouteActive,
  primaryNavigation,
  publicRoutes,
} from "./public-site";

describe("public site configuration", () => {
  it("uses unique, real route paths", () => {
    const paths = Object.values(publicRoutes).map((route) => route.href);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.every((path) => path === "/" || path.startsWith("/"))).toBe(
      true,
    );
    expect(paths).not.toContain("#");
  });

  it("keeps navigation and footer links within the route registry", () => {
    const registered = new Set(
      Object.values(publicRoutes).map((route) => route.href),
    );
    const configured = [
      ...primaryNavigation.map((route) => route.href),
      ...footerGroups.flatMap((group) =>
        group.links.map((route) => route.href),
      ),
    ];
    expect(configured.every((href) => registered.has(href))).toBe(true);
    expect(primaryNavigation.map(({ href }) => href)).toContain("/wheel");
  });

  it("matches nested routes intentionally without activating home globally", () => {
    expect(isRouteActive("/", "/")).toBe(true);
    expect(isRouteActive("/courses/example", "/courses")).toBe(true);
    expect(isRouteActive("/courses", "/")).toBe(false);
    expect(isRouteActive("/online-courses", "/courses")).toBe(false);
  });

  it("hides Branch navigation by default and can restore it centrally", () => {
    expect(primaryNavigation.map(({ href }) => href)).not.toContain(
      "/branches",
    );
    expect(
      footerGroups.flatMap(({ links }) => links.map(({ href }) => href)),
    ).not.toContain("/branches");
    expect(getPrimaryNavigation(true).map(({ href }) => href)).toContain(
      "/branches",
    );
    expect(
      getFooterGroups(true).flatMap(({ links }) =>
        links.map(({ href }) => href),
      ),
    ).toContain("/branches");
  });
});
