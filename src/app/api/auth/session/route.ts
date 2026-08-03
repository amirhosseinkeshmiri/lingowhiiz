import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSession } from "@/features/auth/application/session";
import {
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
export async function GET(request: NextRequest) {
  const requestId = requestIdFor(request);
  const session = await getSession();
  return NextResponse.json(
    { ok: true, authenticated: Boolean(session), requestId },
    { headers: { ...privateHeaders, "x-request-id": requestId } },
  );
}
