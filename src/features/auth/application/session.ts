import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionCookieEnvironment } from "@/config/env";
import { getPrisma } from "@/server/database/prisma";
import { UnauthorizedError } from "@/server/errors/app-error";
import { hashSessionToken } from "../domain/crypto";
import { safeReturnPath } from "../domain/return-path";
import { sessionCookieName } from "../infrastructure/cookies";

export async function getSession() {
  const environment = getSessionCookieEnvironment();
  const token = (await cookies()).get(sessionCookieName(environment))?.value;
  if (!token) return null;
  const session = await getPrisma().session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: { select: { id: true, status: true } } },
  });
  if (
    !session ||
    session.revokedAt ||
    session.expiresAt <= new Date() ||
    session.user.status !== "ACTIVE"
  )
    return null;
  return {
    id: session.id,
    expiresAt: session.expiresAt,
    user: { id: session.user.id },
  };
}

export async function getCurrentUser() {
  return (await getSession())?.user ?? null;
}
export async function requireAuthenticatedUser(returnTo = "/account") {
  const user = await getCurrentUser();
  if (!user)
    redirect(`/login?returnTo=${encodeURIComponent(safeReturnPath(returnTo))}`);
  return user;
}
export async function requireApiUser() {
  const session = await getSession();
  if (!session) throw new UnauthorizedError("ورود به حساب لازم است.");
  return session;
}
