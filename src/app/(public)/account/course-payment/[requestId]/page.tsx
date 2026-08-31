import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { formatRial } from "@/features/catalog/domain/money";
import { getPaymentEligibility } from "@/features/placement-approval/infrastructure/queries";

export const metadata: Metadata = {
  title: "پرداخت دوره",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function CoursePaymentPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;
  const user = await requireAuthenticatedUser(
    `/account/course-payment/${requestId}`,
  );
  const eligibility = await getPaymentEligibility(requestId, user.id);
  if (!eligibility) notFound();
  return (
    <div className="account-page">
      <section className="account-panel">
        <p className="account-eyebrow">دوره تأییدشده</p>
        <h1>{eligibility.suggestedCourse.title}</h1>
        <p>
          مبلغ قابل پرداخت:{" "}
          <strong>
            {formatRial(eligibility.suggestedCourse.priceRial) ??
              "قیمت ثبت نشده"}
          </strong>
        </p>
        <div className="ui-alert ui-alert--warning" role="status">
          <p>
            درگاه پرداخت هنوز متصل نشده است. هیچ پرداختی در این صفحه انجام یا
            ثبت نمی‌شود.
          </p>
        </div>
        <Link
          className="ui-button ui-button--outline ui-button--medium"
          href={`/courses/${eligibility.suggestedCourse.slug}`}
        >
          مشاهده دوره
        </Link>
      </section>
    </div>
  );
}
