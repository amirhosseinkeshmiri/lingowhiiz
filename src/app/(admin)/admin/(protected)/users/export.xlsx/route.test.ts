import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import {
  PermissionDeniedError,
  UnauthorizedError,
} from "@/server/errors/app-error";

const mocks = vi.hoisted(() => ({
  requireAllPermissions: vi.fn(),
  iterateUserExportRecords: vi.fn(),
  buildUserExportWorkbook: vi.fn(),
  auditCreate: vi.fn(),
}));

vi.mock("@/features/authorization/application/guards", () => ({
  requireAllPermissions: mocks.requireAllPermissions,
}));
vi.mock("@/features/account/infrastructure/admin-users", () => ({
  iterateUserExportRecords: mocks.iterateUserExportRecords,
}));
vi.mock("@/features/account/infrastructure/user-export-workbook", () => ({
  buildUserExportWorkbook: mocks.buildUserExportWorkbook,
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({ auditLog: { create: mocks.auditCreate } }),
}));

import { GET } from "./route";

function request() {
  return new NextRequest("https://lingowhiiz.example/admin/users/export.xlsx", {
    headers: { "x-request-id": "export-request-id" },
  });
}

describe("admin users Excel export route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.iterateUserExportRecords.mockReturnValue([]);
    mocks.auditCreate.mockResolvedValue({});
  });

  it("requires all relevant permissions and returns a private XLSX download", async () => {
    mocks.requireAllPermissions.mockResolvedValue({ userId: "admin-1" });
    mocks.buildUserExportWorkbook.mockResolvedValue({
      bytes: Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      rowCount: 12,
    });

    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(mocks.requireAllPermissions).toHaveBeenCalledWith([
      "users.view",
      "placement_results.export",
    ]);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    expect(response.headers.get("content-type")).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    expect(response.headers.get("content-disposition")).toMatch(
      /^attachment; filename="lingowhiiz-users-\d{4}-\d{2}-\d{2}\.xlsx"$/,
    );
    expect(Buffer.from(await response.arrayBuffer())).toEqual(
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
    );
    expect(mocks.auditCreate).toHaveBeenCalledOnce();
    expect(mocks.auditCreate).toHaveBeenCalledWith({
      data: {
        actorUserId: "admin-1",
        action: "users.excel_exported",
        entityType: "User",
        requestId: "export-request-id",
        metadata: { rowCount: 12 },
      },
    });
  });

  it.each([
    [new UnauthorizedError(), 401],
    [new PermissionDeniedError(), 403],
  ])("rejects unauthorized export access", async (error, expectedStatus) => {
    mocks.requireAllPermissions.mockRejectedValue(error);

    const response = await GET(request());

    expect(response.status).toBe(expectedStatus);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    expect(mocks.buildUserExportWorkbook).not.toHaveBeenCalled();
    expect(mocks.auditCreate).not.toHaveBeenCalled();
  });
});
