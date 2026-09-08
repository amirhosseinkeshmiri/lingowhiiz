import "server-only";

import { PassThrough } from "node:stream";
import { finished } from "node:stream/promises";

// @ts-expect-error The package ships index.d.ts but omits a types condition from its export map.
import ExcelJS from "@excel.js/exceljs";

import {
  mapUserExportRow,
  userExportHeaders,
  userExportRowValues,
  type UserExportSource,
} from "../domain/user-export";

const columnWidths = [
  8, 18, 20, 28, 22, 18, 16, 26, 21, 25, 20, 16, 28, 14, 20, 16, 20, 24, 28, 28,
  22, 21,
];

type ExportStats = {
  total: number;
  completed: number;
  pendingApproval: number;
  approved: number;
};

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

export async function buildUserExportWorkbook(
  sources: AsyncIterable<UserExportSource> | Iterable<UserExportSource>,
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

  const users = workbook.addWorksheet("کاربران", {
    views: [{ state: "frozen", ySplit: 1, rightToLeft: true }],
  });
  users.properties.defaultRowHeight = 22;
  userExportHeaders.forEach((header, index) => {
    const column = users.getColumn(index + 1);
    column.header = header;
    column.width = columnWidths[index];
  });
  users.autoFilter = `A1:V1`;
  styleHeader(users.getRow(1));
  users.getRow(1).commit();
  users.getColumn(6).numFmt = "@";
  for (const index of [9, 10, 22])
    users.getColumn(index).numFmt = "yyyy-mm-dd hh:mm";

  const stats: ExportStats = {
    total: 0,
    completed: 0,
    pendingApproval: 0,
    approved: 0,
  };
  for await (const source of sources) {
    const row = mapUserExportRow(source, stats.total + 1);
    stats.total += 1;
    if (row.tookPlacementTest === "بله") stats.completed += 1;
    if (row.placementStatus === "در انتظار تأیید") stats.pendingApproval += 1;
    if (row.placementStatus === "تأیید شده") stats.approved += 1;
    users.addRow(userExportRowValues(row)).commit();
  }
  users.commit();

  const summary = workbook.addWorksheet("خلاصه", {
    views: [{ state: "frozen", ySplit: 1, rightToLeft: true }],
  });
  summary.columns = [
    { header: "شاخص", key: "metric", width: 34 },
    { header: "تعداد", key: "value", width: 16 },
  ];
  styleHeader(summary.getRow(1));
  summary.getRow(1).commit();
  const summaryRows = [
    { metric: "تعداد کل کاربران", value: stats.total },
    { metric: "تعداد کاربران تعیین سطح داده", value: stats.completed },
    {
      metric: "تعداد کاربران بدون تعیین سطح",
      value: stats.total - stats.completed,
    },
    { metric: "در انتظار تأیید", value: stats.pendingApproval },
    { metric: "تأیید شده", value: stats.approved },
  ];
  for (const row of summaryRows) summary.addRow(row).commit();
  summary.autoFilter = "A1:B1";
  summary.commit();

  await workbook.commit();
  await outputFinished;
  return { bytes: Buffer.concat(chunks), rowCount: stats.total };
}
