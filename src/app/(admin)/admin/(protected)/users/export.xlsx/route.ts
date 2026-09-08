import type { NextRequest } from "next/server";

import { iterateUserExportRecords } from "@/features/account/infrastructure/admin-users";
import { buildUserExportWorkbook } from "@/features/account/infrastructure/user-export-workbook";
import { requireAllPermissions } from "@/features/authorization/application/guards";
import {
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import { getPrisma } from "@/server/database/prisma";

const exportPermissions = ["users.view", "placement_results.export"] as const;

export async function GET(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    const actor = await requireAllPermissions(exportPermissions);
    const { bytes, rowCount } = await buildUserExportWorkbook(
      iterateUserExportRecords(),
    );
    await getPrisma().auditLog.create({
      data: {
        actorUserId: actor.userId,
        action: "users.excel_exported",
        entityType: "User",
        requestId,
        metadata: { rowCount },
      },
    });

    const date = new Date().toISOString().slice(0, 10);
    const headers = new Headers(privateHeaders);
    headers.set("x-request-id", requestId);
    headers.set(
      "content-type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    headers.set(
      "content-disposition",
      `attachment; filename="lingowhiiz-users-${date}.xlsx"`,
    );
    return new Response(new Uint8Array(bytes), { headers });
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
