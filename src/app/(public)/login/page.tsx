import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { publicRoutes } from "@/config/public-site";
import { getCurrentUser } from "@/features/auth/application/session";
import { authenticatedLoginDestination } from "@/features/auth/domain/return-path";
import { LoginForm } from "@/features/auth/presentation/login-form";

export const metadata: Metadata = {
  title: publicRoutes.login.label,
  description: publicRoutes.login.description,
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  if (await getCurrentUser()) redirect(authenticatedLoginDestination(returnTo));
  return (
    <section className="auth-page ui-container" aria-labelledby="login-title">
      <div className="auth-card">
        <LoginForm {...(returnTo ? { returnTo } : {})} />
      </div>
    </section>
  );
}
