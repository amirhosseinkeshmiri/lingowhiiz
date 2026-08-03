import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getEnvironment } from "@/config/env";
import { getPublishedBranches } from "@/features/catalog/infrastructure/queries";
import "../catalog.css";
export const revalidate = 300;
export const metadata: Metadata = {
  title: "شعب لینگوویز",
  description: "اطلاعات تأییدشده شعب منتشرشده لینگوویز.",
  alternates: { canonical: new URL("/branches", getEnvironment().appUrl) },
};
export default async function BranchesPage() {
  const branches = await getPublishedBranches();
  return (
    <div className="catalog-public ui-container">
      <header className="catalog-public__header">
        <p className="home-eyebrow">دسترسی حضوری</p>
        <h1>شعب لینگوویز</h1>
        <p>تنها اطلاعاتی نمایش داده می‌شود که مالک تکمیل و منتشر کرده باشد.</p>
      </header>
      {branches.length ? (
        <div className="catalog-course-grid">
          {branches.map((branch) => (
            <article className="catalog-course-card" key={branch.id}>
              {branch.coverMedia ? (
                <Image
                  src={branch.coverMedia.publicUrl}
                  width={branch.coverMedia.width}
                  height={branch.coverMedia.height}
                  alt={
                    branch.coverMedia.isDecorative
                      ? ""
                      : (branch.coverMedia.altText ?? "")
                  }
                />
              ) : null}
              <div>
                <h2>{branch.title}</h2>
                {branch.shortDescription ? (
                  <p>{branch.shortDescription}</p>
                ) : null}
                {branch.address ? <address>{branch.address}</address> : null}
                {branch.phone ? <p dir="ltr">{branch.phone}</p> : null}
                {branch.email ? (
                  <p>
                    <a href={`mailto:${branch.email}`}>{branch.email}</a>
                  </p>
                ) : null}
                {branch.businessHours ? <p>{branch.businessHours}</p> : null}
                {branch.mapUrl ? (
                  <a href={branch.mapUrl} rel="noreferrer">
                    مشاهده نقشه تأییدشده
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-truthful-empty">
          <h2>اطلاعات شعب هنوز منتشر نشده است</h2>
          <p>
            رکورد اولیه تا تکمیل نشانی و راه ارتباطی در حالت پیش‌نویس باقی
            می‌ماند.
          </p>
          <Link
            className="ui-button ui-button--primary ui-button--medium"
            href="/contact"
          >
            ارتباط با ما
          </Link>
        </div>
      )}
    </div>
  );
}
