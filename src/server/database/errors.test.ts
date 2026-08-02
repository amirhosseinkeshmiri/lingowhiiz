import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { normalizeDatabaseError } from "./errors";

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("sensitive table details", {
    code,
    clientVersion: "7.9.1",
  });
}

describe("normalizeDatabaseError", () => {
  it.each([
    ["P2002", "DATABASE_CONFLICT", 409],
    ["P2003", "DATABASE_REFERENCE_ERROR", 409],
    ["P2025", "NOT_FOUND", 404],
    ["P1001", "DATABASE_UNAVAILABLE", 503],
    ["P2024", "DATABASE_UNAVAILABLE", 503],
  ])(
    "maps %s without exposing Prisma diagnostics",
    (prismaCode, appCode, statusCode) => {
      const result = normalizeDatabaseError(prismaError(prismaCode));
      expect(result).toMatchObject({ code: appCode, statusCode });
      expect(result.message).not.toContain("table");
    },
  );

  it("maps unknown failures to a hidden internal error", () => {
    expect(
      normalizeDatabaseError(new Error("postgresql://secret")),
    ).toMatchObject({ code: "INTERNAL_ERROR", expose: false });
  });
});
