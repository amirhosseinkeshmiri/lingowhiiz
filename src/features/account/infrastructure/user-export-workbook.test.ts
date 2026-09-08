import { describe, expect, it } from "vitest";

// @ts-expect-error The package ships index.d.ts but omits a types condition from its export map.
import ExcelJS from "@excel.js/exceljs";

import {
  userExportHeaders,
  type UserExportSource,
} from "../domain/user-export";
import { buildUserExportWorkbook } from "./user-export-workbook";

const completedUser: UserExportSource = {
  phoneNumber: "+989121234567",
  status: "ACTIVE",
  createdAt: new Date("2026-01-02T03:04:05.000Z"),
  profile: {
    firstName: "علی",
    lastName: "رضایی",
    displayName: "علی",
    updatedAt: new Date("2026-02-03T04:05:06.000Z"),
  },
  roles: [{ role: { label: "زبان‌آموز" } }],
  relevantAttemptCount: 2,
  latestAttempt: {
    completedAt: new Date("2026-03-04T05:06:07.000Z"),
    test: { title: "آزمون اصلی" },
    testVersion: { versionNumber: 3 },
    result: {
      totalScore: 18,
      maximumScore: 30,
      finalizedAt: new Date("2026-03-04T05:05:00.000Z"),
      suggestedCourse: {
        title: "=2+2",
        courseLanguage: { title: "انگلیسی" },
        category: { title: "عمومی" },
      },
    },
    approvalRequest: { status: "APPROVED" },
  },
};

describe("user Excel workbook", () => {
  it("creates a valid, RTL workbook with intact operational fields", async () => {
    const { bytes, rowCount } = await buildUserExportWorkbook([completedUser]);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);

    expect(rowCount).toBe(1);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    const sheetNames = workbook.worksheets.map(
      (sheet: { name: string }) => sheet.name,
    );
    expect(sheetNames).toEqual(["کاربران", "خلاصه"]);

    const users = workbook.getWorksheet("کاربران");
    expect(users).toBeDefined();
    expect(users.views[0].rightToLeft).toBe(true);
    expect(users.views[0].state).toBe("frozen");
    expect(users.autoFilter).toBe("A1:V1");
    expect(
      userExportHeaders.map((_, index) => users.getCell(1, index + 1).value),
    ).toEqual([...userExportHeaders]);
    expect(users.getCell("F2").value).toBe("09121234567");
    expect(users.getCell("O2").value).toBe(18);
    expect(users.getCell("P2").value).toBe(30);
    expect(users.getCell("Q2").value).toBe("18 از 30");
    expect(users.getCell("R2").value).toBe("انگلیسی");
    expect(users.getCell("S2").value).toBe("عمومی");
    expect(users.getCell("T2").value).toBe("'=2+2");
    expect(users.getCell("T2").formula).toBeUndefined();
    expect(users.getCell("U2").value).toBe("تأیید شده");

    const headerValues = users.getRow(1).values.join(" ");
    expect(headerValues).not.toMatch(/otp|session|token|password/i);
    const summary = workbook.getWorksheet("خلاصه");
    expect(summary.getCell("B2").value).toBe(1);
    expect(summary.getCell("B3").value).toBe(1);
    expect(summary.getCell("B6").value).toBe(1);
  });
});
