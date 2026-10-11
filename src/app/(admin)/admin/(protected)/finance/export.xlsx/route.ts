import type { NextRequest } from "next/server";

import { requirePermission } from "@/features/authorization/application/guards";
import {
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import { parseFinanceFilters } from "@/features/payments/domain/finance-filters";
import { iterateFinanceTransactions } from "@/features/payments/infrastructure/finance-queries";
import { buildFinanceWorkbook } from "@/features/payments/infrastructure/finance-workbook";
import { getPrisma } from "@/server/database/prisma";

export async function GET(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    const actor = await requirePermission("placement_requests.view");
    const filters = parseFinanceFilters(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    const { bytes, rowCount } = await buildFinanceWorkbook(
      iterateFinanceTransactions(filters),
      filters,
    );
    await getPrisma().auditLog.create({
      data: {
        actorUserId: actor.userId,
        action: "financial_report.exported",
        entityType: "PaymentOrder",
        requestId,
        metadata: {
          rowCount,
          from: filters.from,
          to: filters.to,
          hasSearch: Boolean(filters.q),
          courseId: filters.course,
          languageId: filters.language,
          categoryId: filters.category,
          paymentType: filters.type,
        },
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
      `attachment; filename="lingowhiiz-finance-${filters.from}-${filters.to}.xlsx"`,
    );
    return new Response(new Uint8Array(bytes), { headers });
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
