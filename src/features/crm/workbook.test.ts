import { expect, it } from "vitest";
// @ts-expect-error The package omits the types condition from its export map.
import ExcelJS from "@excel.js/exceljs";
import { buildCrmWorkbook } from "./workbook";

it("writes both CRM sheets with text phone numbers and protected text cells", async () => {
  const date = new Date("2025-01-03T07:30:00Z");
  const profile = { firstName: "=1+1", lastName: null, displayName: null };
  const identity = { profile, phoneNumber: "+989121234567" };
  const { bytes } = await buildCrmWorkbook(
    (async function* () {
      yield {
        ...identity,
        id: "contact",
        status: "ACTIVE",
        createdAt: date,
        _count: { crmInteractions: 1 },
        crmInteractions: [{ occurredAt: date }],
        followUpAt: null,
      };
    })(),
    (async function* () {
      yield {
        id: "interaction",
        occurredAt: date,
        createdAt: date,
        type: "PHONE",
        user: identity,
        subject: "+subject",
        description: "@description",
        followUpAt: null,
        createdBy: { profile },
      };
    })(),
  );
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes);
  const contacts = workbook.getWorksheet("مخاطبان");
  const history = workbook.getWorksheet("سوابق ارتباط");
  expect(contacts.getCell("D2").value).toBe("09121234567");
  expect(history.getCell("D2").value).toBe("09121234567");
  expect(contacts.getCell("B2").value).toBe("'=1+1");
  expect(history.getCell("F2").value).toBe("'+subject");
  expect(history.getCell("G2").value).toBe("'@description");
  expect(history.getCell("I2").value).toBe("'=1+1");
});
