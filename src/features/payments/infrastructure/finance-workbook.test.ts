import { describe, expect, it } from "vitest";

// @ts-expect-error The package ships declarations but omits a types export condition.
import ExcelJS from "@excel.js/exceljs";

import type { FinanceFilters } from "../domain/finance-filters";
import type { FinanceTransaction } from "./finance-queries";
import { buildFinanceWorkbook } from "./finance-workbook";

const filters: FinanceFilters = {
  page: 1,
  q: "",
  from: "2026-10-01",
  to: "2026-10-31",
  type: "ALL",
};

const cash: FinanceTransaction = {
  id: "11111111-1111-4111-8111-111111111111",
  status: "PAID",
  originalAmountRial: 100_000_000n,
  discountAmountRial: 10_000_000n,
  payableAmountRial: 90_000_000n,
  discountCodeSnapshot: "-FORMULA",
  paymentSource: "SEP",
  paidAt: new Date("2026-10-10T08:00:00Z"),
  user: {
    phoneNumber: "+989121234567",
    profile: { firstName: "=2+2", lastName: "رضایی", displayName: null },
  },
  course: {
    title: "Evolve 2",
    courseLanguage: { title: "انگلیسی" },
    category: { title: "عمومی" },
  },
  attempts: [
    {
      refNum: "001234567890",
      resNum: "22222222-2222-4222-8222-222222222222",
      verifiedAt: new Date("2026-10-10T08:00:00Z"),
    },
  ],
};

const free: FinanceTransaction = {
  ...cash,
  id: "33333333-3333-4333-8333-333333333333",
  discountAmountRial: 100_000_000n,
  payableAmountRial: 0n,
  paymentSource: "FREE_DISCOUNT",
  attempts: [],
};

describe("finance Excel workbook", () => {
  it("exports filtered snapshots safely and summarizes cash separately from free", async () => {
    const { bytes, rowCount } = await buildFinanceWorkbook(
      [cash, free],
      filters,
    );
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);

    expect(rowCount).toBe(2);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    expect(
      workbook.worksheets.map((sheet: { name: string }) => sheet.name),
    ).toEqual(["تراکنش‌ها", "خلاصه"]);

    const transactions = workbook.getWorksheet("تراکنش‌ها");
    expect(transactions.getCell("C2").value).toBe("'=2+2");
    expect(transactions.getCell("C2").formula).toBeUndefined();
    expect(transactions.getCell("F2").value).toBe("09121234567");
    expect(transactions.getCell("O2").value).toBe("001234567890");
    expect(transactions.getCell("L3").value).toBe("0");

    const summary = workbook.getWorksheet("خلاصه");
    expect(summary.getCell("B2").value).toBe("2026-10-01 تا 2026-10-31");
    expect(summary.getCell("B3").value).toBe(1);
    expect(summary.getCell("B4").value).toBe("200000000");
    expect(summary.getCell("B6").value).toBe("90000000");
    expect(summary.getCell("B7").value).toBe(1);
  });
});
