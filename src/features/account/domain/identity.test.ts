import { describe, expect, it } from "vitest";

import {
  getAccountNavigationIdentity,
  getHeaderAccountNavigation,
  getUserDisplayName,
  isUserProfileComplete,
} from "./identity";

describe("user identity presentation", () => {
  it("builds full names with transitional legacy fallback", () => {
    expect(getUserDisplayName({ firstName: "امیر", lastName: "کشمیری" })).toBe(
      "امیر کشمیری",
    );
    expect(getUserDisplayName({ firstName: "امیر", lastName: null })).toBe(
      "امیر",
    );
    expect(getUserDisplayName({ displayName: "نام قدیمی" })).toBe("نام قدیمی");
    expect(getUserDisplayName(null)).toBe("ثبت نشده");
  });

  it("uses only firstName for the authenticated header", () => {
    expect(getAccountNavigationIdentity({ firstName: "امیر" })).toEqual({
      href: "/account",
      label: "سلام امیر 👋",
    });
    expect(getAccountNavigationIdentity(null)).toEqual({
      href: "/account",
      label: "حساب کاربری 👤",
    });
  });

  it("distinguishes guest, named, and unnamed header states", () => {
    expect(getHeaderAccountNavigation(false, null)).toEqual({
      href: "/login",
      label: "ورود",
    });
    expect(getHeaderAccountNavigation(true, { firstName: "امیر" })).toEqual({
      href: "/account",
      label: "سلام امیر 👋",
    });
    expect(getHeaderAccountNavigation(true, null)).toEqual({
      href: "/account",
      label: "حساب کاربری 👤",
    });
  });

  it("requires both name parts for profile completion", () => {
    expect(
      isUserProfileComplete({ firstName: "امیر", lastName: "کشمیری" }),
    ).toBe(true);
    expect(isUserProfileComplete({ firstName: "امیر" })).toBe(false);
  });
});
