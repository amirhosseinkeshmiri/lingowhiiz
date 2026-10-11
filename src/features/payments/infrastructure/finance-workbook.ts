import "server-only";

import { PassThrough } from "node:stream";
import { finished } from "node:stream/promises";

// @ts-expect-error The package ships declarations but omits a types export condition.
import ExcelJS from "@excel.js/exceljs";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { safeSpreadsheetText } from "@/features/account/domain/user-export";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";

import type { FinanceFilters } from "../domain/finance-filters";
import type { FinanceTransaction } from "./finance-queries";

type HeaderRow = {
  height: number;
  font: object;
  fill: object;
  alignment: object;
};

function styleHeader(row: HeaderRow) {
  row.height = 28;
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF315C54" },
  };
  row.alignment = { horizontal: "center", vertical: "middle" };
}

export async function buildFinanceWorkbook(
  sources: AsyncIterable<FinanceTransaction> | Iterable<FinanceTransaction>,
  filters: FinanceFilters,
) {
  const output = new PassThrough();
  const chunks: Buffer[] = [];
  output.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
  const outputFinished = finished(output);
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: output,
    useStyles: true,
    useSharedStrings: false,
  });
  workbook.creator = "Lingowhiiz";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("تراکنش‌ها", {
    views: [{ state: "frozen", ySplit: 1, rightToLeft: true }],
  });
  sheet.columns = [
    { header: "ردیف", key: "row", width: 8 },
    { header: "تاریخ پرداخت", key: "paidAt", width: 22 },
    { header: "نام", key: "firstName", width: 18 },
    { header: "نام خانوادگی", key: "lastName", width: 20 },
    { header: "نام نمایشی", key: "displayName", width: 24 },
    { header: "شماره موبایل", key: "phone", width: 18 },
    { header: "دوره", key: "course", width: 28 },
    { header: "زبان", key: "language", width: 18 },
    { header: "دسته‌بندی", key: "category", width: 20 },
    { header: "مبلغ اولیه ریال", key: "gross", width: 20 },
    { header: "مبلغ تخفیف ریال", key: "discount", width: 20 },
    { header: "مبلغ پرداختی ریال", key: "net", width: 22 },
    { header: "نوع پرداخت", key: "type", width: 20 },
    { header: "کد تخفیف", key: "discountCode", width: 18 },
    { header: "RefNum", key: "refNum", width: 24 },
    { header: "ResNum", key: "resNum", width: 38 },
    { header: "وضعیت", key: "status", width: 16 },
  ];
  styleHeader(sheet.getRow(1));
  sheet.getRow(1).commit();
  sheet.autoFilter = "A1:Q1";
  for (const column of [6, 14, 15, 16]) sheet.getColumn(column).numFmt = "@";
  sheet.getColumn(2).numFmt = "yyyy-mm-dd hh:mm";
  for (const column of [10, 11, 12]) sheet.getColumn(column).numFmt = "0";

  let rowCount = 0;
  let gross = 0n;
  let discount = 0n;
  let net = 0n;
  let cashCount = 0;
  let freeCount = 0;
  for await (const source of sources) {
    rowCount += 1;
    gross += source.originalAmountRial;
    discount += source.discountAmountRial;
    net += source.payableAmountRial;
    if (source.paymentSource === "FREE_DISCOUNT") freeCount += 1;
    else cashCount += 1;
    const profile = source.user.profile;
    const verified = source.attempts[0];
    sheet
      .addRow({
        row: rowCount,
        paidAt: source.paidAt,
        firstName: safeSpreadsheetText(profile?.firstName),
        lastName: safeSpreadsheetText(profile?.lastName),
        displayName: safeSpreadsheetText(getUserDisplayName(profile)),
        phone: safeSpreadsheetText(
          formatPhoneForAuthorizedAdmin(source.user.phoneNumber),
        ),
        course: safeSpreadsheetText(source.course.title),
        language: safeSpreadsheetText(source.course.courseLanguage?.title),
        category: safeSpreadsheetText(source.course.category.title),
        gross: source.originalAmountRial.toString(),
        discount: source.discountAmountRial.toString(),
        net: source.payableAmountRial.toString(),
        type:
          source.paymentSource === "FREE_DISCOUNT"
            ? "رایگان با تخفیف"
            : "پرداخت آنلاین",
        discountCode: safeSpreadsheetText(source.discountCodeSnapshot),
        refNum: safeSpreadsheetText(verified?.refNum),
        resNum: safeSpreadsheetText(verified?.resNum),
        status: "تکمیل‌شده",
      })
      .commit();
  }
  sheet.commit();

  const summary = workbook.addWorksheet("خلاصه", {
    views: [{ state: "frozen", ySplit: 1, rightToLeft: true }],
  });
  summary.columns = [
    { header: "شاخص", key: "metric", width: 38 },
    { header: "مقدار", key: "value", width: 28 },
  ];
  styleHeader(summary.getRow(1));
  summary.getRow(1).commit();
  const rows = [
    ["بازه گزارش", `${filters.from} تا ${filters.to}`],
    ["تعداد پرداخت موفق", cashCount],
    ["مجموع مبلغ اولیه ریال", gross.toString()],
    ["مجموع تخفیف ریال", discount.toString()],
    ["مجموع مبلغ خالص دریافت‌شده ریال", net.toString()],
    ["تعداد تخفیف‌های ۱۰۰٪", freeCount],
  ];
  for (const [metric, value] of rows)
    summary.addRow({ metric, value }).commit();
  summary.commit();

  await workbook.commit();
  await outputFinished;
  return { bytes: Buffer.concat(chunks), rowCount };
}
