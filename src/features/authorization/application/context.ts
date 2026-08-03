import "server-only";
import { cache } from "react";
import { getSession } from "@/features/auth/application/session";
import { getUserPermissions } from "../infrastructure/permissions";

export const getAuthorizationContext = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const permissions = await getUserPermissions(session.user.id);
  return { sessionId: session.id, userId: session.user.id, permissions };
});
