import { describe, expect, it } from "vitest";

import {
  mapUserExportRow,
  safeSpreadsheetText,
  type UserExportSource,
} from "./user-export";

function source(overrides: Partial<UserExportSource> = {}): UserExportSource {
  return {
    phoneNumber: "+989121234567",
    status: "ACTIVE",
    createdAt: new Date("2026-01-02T03:04:05.000Z"),
    profile: null,
    roles: [],
    relevantAttemptCount: 0,
    latestAttempt: null,
    ...overrides,
  };
}

describe("user Excel export mapping", () => {
  it("keeps a user without a placement result valid and preserves the local phone zero", () => {
    const row = mapUserExportRow(source(), 1);

    expect(row).toMatchObject({
      rowNumber: 1,
      firstName: "ثبت نشده",
      lastName: "ثبت نشده",
      phoneNumber: "09121234567",
      tookPlacementTest: "خیر",
      attemptCount: 0,
      latestScore: null,
      maximumScore: null,
      displayScore: "",
      placementStatus: "آزمون نداده",
    });
  });

  it("maps only persisted result data, course taxonomy, and pending approval", () => {
    const finalizedAt = new Date("2026-04-06T07:08:09.000Z");
    const row = mapUserExportRow(
      source({
        profile: {
          firstName: "مریم",
          lastName: "محمدی",
          displayName: "مریم",
          updatedAt: new Date("2026-03-01T00:00:00.000Z"),
        },
        relevantAttemptCount: 3,
        latestAttempt: {
          completedAt: null,
          test: { title: "آزمون جامع" },
          testVersion: { versionNumber: 2 },
          result: {
            totalScore: 17,
            maximumScore: 30,
            finalizedAt,
            suggestedCourse: {
              title: '=HYPERLINK("https://invalid.example")',
              courseLanguage: { title: "انگلیسی" },
              category: { title: "بزرگسالان" },
            },
          },
          approvalRequest: { status: "PENDING_CONFIRMATION" },
        },
      }),
      7,
    );

    expect(row).toMatchObject({
      rowNumber: 7,
      fullName: "مریم محمدی",
      tookPlacementTest: "بله",
      attemptCount: 3,
      latestTestTitle: "آزمون جامع",
      latestTestVersion: 2,
      latestScore: 17,
      maximumScore: 30,
      displayScore: "17 از 30",
      suggestedCourseLanguage: "انگلیسی",
      suggestedCourseCategory: "بزرگسالان",
      suggestedCourse: '\'=HYPERLINK("https://invalid.example")',
      placementStatus: "در انتظار تأیید",
      latestPlacementAt: finalizedAt,
    });
  });

  it("protects text cells from spreadsheet formula injection", () => {
    expect(safeSpreadsheetText("  +SUM(A1:A2) ")).toBe("'+SUM(A1:A2)");
    expect(safeSpreadsheetText("@command")).toBe("'@command");
    expect(safeSpreadsheetText("-10")).toBe("'-10");
    expect(safeSpreadsheetText("متن عادی")).toBe("متن عادی");
  });

  it("maps an approved result without changing the persisted score", () => {
    const row = mapUserExportRow(
      source({
        relevantAttemptCount: 1,
        latestAttempt: {
          completedAt: new Date("2026-05-01T12:00:00.000Z"),
          test: { title: "آزمون" },
          testVersion: { versionNumber: 4 },
          result: {
            totalScore: 0,
            maximumScore: 25,
            finalizedAt: new Date("2026-05-01T11:59:00.000Z"),
            suggestedCourse: null,
          },
          approvalRequest: { status: "APPROVED" },
        },
      }),
      1,
    );

    expect(row.latestScore).toBe(0);
    expect(row.displayScore).toBe("0 از 25");
    expect(row.placementStatus).toBe("تأیید شده");
  });
});
