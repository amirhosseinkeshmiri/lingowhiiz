import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import {
  PermissionDeniedError,
  UnauthorizedError,
} from "@/server/errors/app-error";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  guard: vi.fn(),
  contacts: vi.fn(),
  interactions: vi.fn(),
  audit: vi.fn(),
  workbook: vi.fn(),
}));
vi.mock("@/features/authorization/application/guards", () => ({
  requireAllPermissions: mocks.guard,
}));
vi.mock("@/features/crm/queries", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/crm/queries")>()),
  exportContacts: mocks.contacts,
  exportInteractions: mocks.interactions,
}));
vi.mock("@/features/crm/workbook", () => ({
  buildCrmWorkbook: mocks.workbook,
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({ auditLog: { create: mocks.audit } }),
}));

const request = new NextRequest(
  "https://example.test/admin/crm/export.xlsx?follow=yes&from=2025-01-03",
);

it.each([
  [new UnauthorizedError(), 401],
  [new PermissionDeniedError(), 403],
] as const)("denies exports without CRM access (%s)", async (error, status) => {
  mocks.guard.mockRejectedValueOnce(error);
  expect((await GET(request)).status).toBe(status);
  expect(mocks.contacts).not.toHaveBeenCalled();
});

it("uses the same contact filter for both sheets and keeps the response private", async () => {
  mocks.guard.mockResolvedValueOnce({ userId: "admin" });
  mocks.workbook.mockResolvedValueOnce({
    bytes: new Uint8Array([1]),
    contactsCount: 1,
    interactionsCount: 1,
  });
  const response = await GET(request);
  expect(response.status).toBe(200);
  expect(mocks.guard).toHaveBeenCalledWith(["crm.view", "crm.export"]);
  const where = mocks.contacts.mock.calls[0]?.[0];
  expect(where).toBeTruthy();
  expect(mocks.interactions).toHaveBeenCalledWith(
    where,
    expect.objectContaining({ follow: "yes", from: "2025-01-03" }),
  );
  expect(response.headers.get("cache-control")).toContain("no-store");
});
