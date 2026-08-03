import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAdminOverview } from "@/features/authorization/application/admin-queries";
import { requirePermission } from "@/features/authorization/application/guards";
import {
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";

export async function GET(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    await requirePermission("dashboard.view");
    const overview = await getAdminOverview();
    return NextResponse.json(
      { ok: true, requestId, overview },
      { headers: { ...privateHeaders, "x-request-id": requestId } },
    );
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
