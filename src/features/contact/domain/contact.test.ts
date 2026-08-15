import { describe, expect, it } from "vitest";

import { contactDeduplicationHash, contactRateLimitKeys } from "./abuse";
import { neutralizeCsvCell, rowsToCsv } from "./csv";
import { contactFilterSchema } from "./filters";
import { maskContactPhone } from "./privacy";
import {
  normalizeFullName,
  normalizeSourcePage,
  publicContactInputSchema,
} from "./validation";
import {
  canTransitionContactStatus,
  contactLifecycleTimestamps,
  contactStatusTransitions,
} from "./workflow";

const validInput = {
  fullName: "  امیر   کشمیری  ",
  phoneNumber: "۰۹۱۲۱۲۳۴۵۶۷",
  email: " USER@Example.COM ",
  subject: "  مشاوره   دوره ",
  message: "این یک پیام معتبر برای پشتیبانی است.",
  preferredContactMethod: "EMAIL",
  courseId: "",
  sourcePage: "/contact?token=must-not-persist#form",
  website: "",
} as const;

describe("contact input", () => {
  it("normalizes Persian names, mobile, email, source path, and omitted UTM", () => {
    expect(normalizeFullName("  علی\t رضایی ")).toBe("علی رضایی");
    expect(publicContactInputSchema.parse(validInput)).toMatchObject({
      fullName: "امیر کشمیری",
      phoneNumber: "+989121234567",
      email: "user@example.com",
      subject: "مشاوره دوره",
      sourcePage: "/contact",
      utmSource: null,
    });
  });

  it("rejects invalid phones, emails, private workflow fields, and oversized text", () => {
    expect(
      publicContactInputSchema.safeParse({ ...validInput, phoneNumber: "123" })
        .success,
    ).toBe(false);
    expect(
      publicContactInputSchema.safeParse({ ...validInput, email: "bad" })
        .success,
    ).toBe(false);
    for (const extra of [
      { status: "RESOLVED" },
      { priority: "URGENT" },
      { assignedToUserId: "35268d95-6fb1-480d-860f-048fc183a533" },
      { userId: "35268d95-6fb1-480d-860f-048fc183a533" },
    ])
      expect(
        publicContactInputSchema.safeParse({ ...validInput, ...extra }).success,
      ).toBe(false);
    expect(
      publicContactInputSchema.safeParse({
        ...validInput,
        message: "x".repeat(5_001),
      }).success,
    ).toBe(false);
    expect(
      publicContactInputSchema.safeParse({
        ...validInput,
        utmCampaign: "x".repeat(161),
      }).success,
    ).toBe(false);
    expect(
      publicContactInputSchema.safeParse({
        ...validInput,
        preferredContactMethod: "TELEGRAM",
      }).success,
    ).toBe(false);
  });

  it("requires email only when email is preferred and accepts XSS-like text as inert plain text", () => {
    expect(
      publicContactInputSchema.safeParse({ ...validInput, email: "" }).success,
    ).toBe(false);
    expect(
      publicContactInputSchema.parse({
        ...validInput,
        preferredContactMethod: "PHONE",
        email: "",
        message: '<script>alert("stored as text")</script>',
      }).message,
    ).toContain("<script>");
  });

  it("accepts only internal paths and strips query/fragment", () => {
    expect(normalizeSourcePage("/courses/test?utm_source=x#form")).toBe(
      "/courses/test",
    );
    expect(normalizeSourcePage("https://evil.example/contact")).toBeNull();
    expect(normalizeSourcePage("//evil.example/contact")).toBeNull();
  });
});

describe("contact workflow", () => {
  it("accepts every documented transition and rejects every other pair", () => {
    const statuses = Object.keys(contactStatusTransitions) as Array<
      keyof typeof contactStatusTransitions
    >;
    for (const current of statuses) {
      for (const next of statuses) {
        expect(canTransitionContactStatus(current, next)).toBe(
          contactStatusTransitions[current].includes(next as never),
        );
      }
    }
  });

  it("sets and clears lifecycle timestamps consistently", () => {
    const now = new Date("2026-08-08T12:00:00Z");
    expect(contactLifecycleTimestamps("OPEN", "RESOLVED", now, null)).toEqual({
      firstRespondedAt: now,
      resolvedAt: now,
    });
    expect(contactLifecycleTimestamps("RESOLVED", "OPEN", now, now)).toEqual({
      firstRespondedAt: now,
      resolvedAt: null,
    });
  });
});

describe("contact privacy and abuse helpers", () => {
  it("creates stable private dedup/rate keys without plaintext", () => {
    const secret = "test-secret-at-least-thirty-two-characters";
    const one = contactDeduplicationHash({
      phoneNumber: "+989121234567",
      subject: "مشاوره",
      message: "پیام یکسان",
      secret,
    });
    const two = contactDeduplicationHash({
      phoneNumber: "+989121234567",
      subject: "  مشاوره ",
      message: "پیام   یکسان",
      secret,
    });
    expect(one).toBe(two);
    expect(one).not.toContain("0912");
    const keys = contactRateLimitKeys({
      phoneNumber: "+989121234567",
      networkIdentity: "untrusted-network",
      userId: "user-id",
      secret,
    });
    expect(
      Object.values(keys).every((value) => /^[a-f0-9]{64}$/.test(value)),
    ).toBe(true);
  });

  it("masks phone numbers and neutralizes CSV formulas before quoting", () => {
    expect(maskContactPhone("+989121234567")).toBe("09••• ••• ••67");
    for (const prefix of [
      "",
      " ",
      "\t",
      "\r\n",
      "\u0000",
      "\u200b",
      "\ufeff",
    ]) {
      for (const operator of ["=", "+", "-", "@"]) {
        const value = `${prefix}${operator}2+2`;
        expect(neutralizeCsvCell(value)).toBe(`'${value}`);
      }
    }
    expect(neutralizeCsvCell("عادی")).toBe("عادی");
    expect(rowsToCsv([["نام", '=HYPERLINK("bad")']])).toContain(
      '"\'=HYPERLINK(""bad"")"',
    );
  });

  it("rejects disallowed control characters in public text fields", () => {
    for (const field of ["fullName", "subject", "message"] as const) {
      expect(
        publicContactInputSchema.safeParse({
          ...validInput,
          [field]: `${validInput[field]}\u0000payload`,
        }).success,
      ).toBe(false);
    }
  });

  it("parses bounded filters and neutralizes invalid values", () => {
    expect(
      contactFilterSchema.parse({
        page: "2",
        q: "x".repeat(101),
        status: "DROP TABLE",
      }),
    ).toMatchObject({ page: 2, q: "", status: "ALL" });
    expect(contactFilterSchema.parse({ q: "%' OR 1=1 --" }).q).toBe(
      "%' OR 1=1 --",
    );
  });
});
