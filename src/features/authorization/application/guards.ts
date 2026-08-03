import "server-only";
import { redirect } from "next/navigation";
import { getPrisma } from "@/server/database/prisma";
import {
  PermissionDeniedError,
  UnauthorizedError,
} from "@/server/errors/app-error";
import { safeReturnPath } from "@/features/auth/domain/return-path";
import {
  hasAllPermissions,
  hasAnyPermission,
  type PermissionKey,
} from "../domain/permissions";
import { getAuthorizationContext } from "./context";

export async function requirePermission(permission: PermissionKey) {
  const context = await getAuthorizationContext();
  if (!context) throw new UnauthorizedError("ورود به حساب لازم است.");
  if (!context.permissions.has(permission)) throw new PermissionDeniedError();
  return context;
}
export async function requireAnyPermission(required: readonly PermissionKey[]) {
  const context = await getAuthorizationContext();
  if (!context) throw new UnauthorizedError("ورود به حساب لازم است.");
  if (!hasAnyPermission(context.permissions, required))
    throw new PermissionDeniedError();
  return context;
}
export async function requireAllPermissions(
  required: readonly PermissionKey[],
) {
  const context = await getAuthorizationContext();
  if (!context) throw new UnauthorizedError("ورود به حساب لازم است.");
  if (!hasAllPermissions(context.permissions, required))
    throw new PermissionDeniedError();
  return context;
}

export async function requireAdminPage(returnTo = "/admin") {
  const context = await getAuthorizationContext();
  if (!context)
    redirect(
      `/login?returnTo=${encodeURIComponent(safeReturnPath(returnTo, "/admin"))}`,
    );
  if (!context.permissions.has("dashboard.view")) {
    await getPrisma().auditLog.create({
      data: {
        actorUserId: context.userId,
        action: "authorization.admin_access_denied",
        entityType: "AdminRoute",
      },
    });
    redirect("/admin/unauthorized");
  }
  return context;
}

export async function requireAdminRoutePermission(permission: PermissionKey) {
  const context = await requireAdminPage();
  if (!context.permissions.has(permission)) redirect("/admin/unauthorized");
  return context;
}
