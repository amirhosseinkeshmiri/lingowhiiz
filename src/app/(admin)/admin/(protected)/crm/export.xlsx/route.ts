import type { NextRequest } from "next/server";
import { requireAllPermissions } from "@/features/authorization/application/guards";
import {
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import { crmFilters } from "@/features/crm/domain";
import {
  contactWhere,
  exportContacts,
  exportInteractions,
} from "@/features/crm/queries";
import { buildCrmWorkbook } from "@/features/crm/workbook";
import { getPrisma } from "@/server/database/prisma";

export async function GET(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    const actor = await requireAllPermissions(["crm.view", "crm.export"]);
    const filters = crmFilters(request.nextUrl.searchParams);
    const where = contactWhere(filters);
    const { bytes, contactsCount, interactionsCount } = await buildCrmWorkbook(
      exportContacts(where),
      exportInteractions(where, filters),
    );
    await getPrisma().auditLog.create({
      data: {
        actorUserId: actor.userId,
        action: "crm.excel_exported",
        entityType: "CrmInteraction",
        requestId,
        metadata: { contactsCount, interactionsCount },
      },
    });
    const headers = new Headers(privateHeaders);
    headers.set("x-request-id", requestId);
    headers.set(
      "content-type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    headers.set(
      "content-disposition",
      'attachment; filename="lingowhiiz-crm.xlsx"',
    );
    return new Response(new Uint8Array(bytes), { headers });
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
