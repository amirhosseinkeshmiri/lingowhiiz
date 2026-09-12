import type { Metadata } from "next";

import { getUserDisplayName } from "@/features/account/domain/identity";
import Link from "next/link";

import { Breadcrumbs } from "@/components/public";
import { createPublicMetadata } from "@/config/metadata";
import { getCurrentUser } from "@/features/auth/application/session";
import {
  getPublishedContactBranches,
  getPublishedContactCourses,
} from "@/features/contact/infrastructure/queries";
import { ContactForm } from "@/features/contact/presentation/contact-form";
import { ContactLocations } from "@/features/contact/presentation/contact-locations";
import { getPrisma } from "@/server/database/prisma";

import "../catalog.css";

export const dynamic = "force-dynamic";
export function generateMetadata(): Metadata {
  return createPublicMetadata({
    title: "ارتباط با لینگوویز",
    description:
      "ارسال امن درخواست درباره دوره‌ها، تعیین سطح و خدمات لینگوویز.",
    path: "/contact",
  });
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [courses, branches, user, rawParams] = await Promise.all([
    getPublishedContactCourses().catch(() => []),
    getPublishedContactBranches().catch(() => []),
    getCurrentUser(),
    searchParams,
  ]);
  const profile = user
    ? await getPrisma().user.findUnique({
        where: { id: user.id },
        select: {
          phoneNumber: true,
          profile: {
            select: { firstName: true, lastName: true, displayName: true },
          },
        },
      })
    : null;
  const parameterName = {
    utm_source: "utmSource",
    utm_medium: "utmMedium",
    utm_campaign: "utmCampaign",
    utm_term: "utmTerm",
    utm_content: "utmContent",
  } as const;
  const attribution = Object.fromEntries(
    Object.entries(parameterName).flatMap(([queryName, fieldName]) => {
      const raw = rawParams[queryName];
      const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 160);
      return value ? [[fieldName, value]] : [];
    }),
  );
  return (
    <div className="contact-page ui-container">
      <Breadcrumbs
        items={[
          { label: "صفحه اصلی", href: "/" },
          { label: "ارتباط با ما", href: "/contact" },
        ]}
      />
      <header className="contact-hero">
        <div>
          <p className="home-eyebrow">ارتباط با لینگوویز</p>
          <h1>با لینگوویز در ارتباط باشید</h1>
          <p>
            برای مشاوره دوره‌ها، تعیین سطح یا هر سؤال آموزشی، راه مناسب ارتباط
            را انتخاب کنید.
          </p>
        </div>
        <div className="contact-intents" aria-label="میانبرهای ارتباط">
          <Link href="/placement-test">
            <strong>برای انتخاب دوره مطمئن نیستید؟</strong>
            <span>شروع تعیین سطح</span>
          </Link>
          <Link href="/courses">
            <strong>درباره دوره‌ها سؤال دارید؟</strong>
            <span>مشاهده دوره‌ها</span>
          </Link>
        </div>
      </header>
      <ContactLocations branches={branches} />
      <section
        className="contact-form-card"
        aria-labelledby="contact-form-title"
      >
        <div>
          <p className="home-eyebrow">درخواست تماس</p>
          <h2 id="contact-form-title">پیامتان را برای ما بفرستید</h2>
          <p>اطلاعات لازم را وارد کنید تا تیم لینگوویز درخواست را بررسی کند.</p>
        </div>
        <ContactForm
          courses={courses}
          defaults={{
            fullName: getUserDisplayName(profile?.profile ?? null, ""),
            phoneNumber: profile?.phoneNumber ?? "",
          }}
          attribution={attribution}
        />
      </section>
    </div>
  );
}
