import type { Metadata } from "next";

import { getUserDisplayName } from "@/features/account/domain/identity";
import Link from "next/link";

import { Breadcrumbs } from "@/components/public";
import { createPublicMetadata } from "@/config/metadata";
import { getCurrentUser } from "@/features/auth/application/session";
import { getPublishedContactCourses } from "@/features/contact/infrastructure/queries";
import { ContactForm } from "@/features/contact/presentation/contact-form";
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
  const [courses, user, rawParams] = await Promise.all([
    getPublishedContactCourses(),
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
        <p className="home-eyebrow">ارتباط با لینگوویز</p>
        <h1>درخواستتان را برای بررسی ثبت کنید.</h1>
        <p>
          درباره دوره‌ها، آزمون تعیین سطح یا خدمات آموزشی پیام بفرستید. اطلاعات
          مستقیم تماس پس از تأیید مالک در همین صفحه منتشر خواهد شد.
        </p>
        <div className="contact-actions">
          <Link href="/courses">دوره‌ها</Link>
          <Link href="/placement-test">آزمون تعیین سطح</Link>
        </div>
      </header>
      <section
        className="contact-form-card"
        aria-labelledby="contact-form-title"
      >
        <div>
          <p className="home-eyebrow">فرم تماس</p>
          <h2 id="contact-form-title">پیام جدید</h2>
          <p>همه فیلدهای دارای ستاره الزامی هستند.</p>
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
      <aside className="contact-channel-note">
        <h2>راه‌های تماس مستقیم</h2>
        <p>
          شماره تلفن، نشانی، نقشه، ساعت کاری و پیوندهای بله، تلگرام و اینستاگرام
          هنوز از سوی مالک تأیید نشده‌اند؛ بنابراین فقط فرم امن درخواست در دسترس
          است و اطلاعات تأییدنشده نمایش داده نمی‌شود.
        </p>
      </aside>
    </div>
  );
}
