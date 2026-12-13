import "server-only";
import { PassThrough } from "node:stream";
import { finished } from "node:stream/promises";
// @ts-expect-error The package omits the types condition from its export map.
import ExcelJS from "@excel.js/exceljs";
import { getUserDisplayName } from "@/features/account/domain/identity";
import { safeSpreadsheetText } from "@/features/account/domain/user-export";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { formatFinanceDate } from "@/features/payments/domain/finance-presentation";
import { statusLabels, typeLabels } from "./domain";
import type { Contact, exportInteractions } from "./queries";

type Interaction = typeof exportInteractions extends (
  ...args: never[]
) => AsyncIterable<infer Row>
  ? Row
  : never;

export async function buildCrmWorkbook(
  contacts: AsyncIterable<Contact>,
  interactions: AsyncIterable<Interaction>,
) {
  const output = new PassThrough();
  const chunks: Buffer[] = [];
  output.on("data", (chunk: Buffer) => chunks.push(chunk));
  const done = finished(output);
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: output,
    useStyles: true,
  });
  workbook.creator = "Lingowhiiz";
  function sheet(
    name: string,
    headings: string[],
    widths: number[],
    phoneColumn: number,
  ) {
    const worksheet = workbook.addWorksheet(name, {
      views: [{ state: "frozen", ySplit: 1, rightToLeft: true }],
    });
    worksheet.columns = headings.map((header, index) => ({
      header,
      width: widths[index] ?? 24,
    }));
    worksheet.getColumn(phoneColumn).numFmt = "@";
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).commit();
    return worksheet;
  }
  const date = formatFinanceDate;
  const phone = (value: string) =>
    safeSpreadsheetText(formatPhoneForAuthorizedAdmin(value));
  const safe = safeSpreadsheetText;
  let contactsCount = 0;
  let interactionsCount = 0;
  try {
    const people = sheet(
      "مخاطبان",
      [
        "ردیف",
        "نام",
        "نام خانوادگی",
        "شماره موبایل",
        "وضعیت حساب",
        "تاریخ ثبت‌نام",
        "تعداد تعاملات",
        "آخرین ارتباط",
        "پیگیری بعدی",
      ],
      [8, 24, 24, 20],
      4,
    );
    for await (const item of contacts) {
      if (++contactsCount > 1_048_575)
        throw new RangeError("Excel contact row limit exceeded");
      people
        .addRow([
          contactsCount,
          safe(
            item.profile?.firstName?.trim() ||
              (item.profile?.lastName?.trim()
                ? ""
                : getUserDisplayName(item.profile)),
          ),
          safe(item.profile?.lastName?.trim()),
          phone(item.phoneNumber),
          statusLabels[item.status],
          date(item.createdAt),
          item._count.crmInteractions,
          date(item.crmInteractions[0]?.occurredAt ?? null),
          date(item.followUpAt),
        ])
        .commit();
    }
    people.commit();
    const history = sheet(
      "سوابق ارتباط",
      [
        "ردیف",
        "تاریخ ارتباط",
        "نام مخاطب",
        "شماره موبایل",
        "نوع ارتباط",
        "موضوع",
        "توضیحات",
        "تاریخ پیگیری بعدی",
        "ثبت‌کننده",
        "تاریخ ثبت در سامانه",
      ],
      [8, 24, 26, 20, 20, 32, 60],
      4,
    );
    for await (const item of interactions) {
      if (++interactionsCount > 1_048_575)
        throw new RangeError("Excel interaction row limit exceeded");
      history
        .addRow([
          interactionsCount,
          date(item.occurredAt),
          safe(getUserDisplayName(item.user.profile)),
          phone(item.user.phoneNumber),
          typeLabels[item.type],
          safe(item.subject),
          safe(item.description),
          date(item.followUpAt),
          safe(getUserDisplayName(item.createdBy.profile)),
          date(item.createdAt),
        ])
        .commit();
    }
    history.commit();
    await workbook.commit();
    await done;
    return { bytes: Buffer.concat(chunks), contactsCount, interactionsCount };
  } catch (error) {
    output.destroy();
    await done.catch(() => undefined);
    throw error;
  }
}
