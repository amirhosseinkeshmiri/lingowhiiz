import Link from "next/link";
import type { Metadata } from "next";

import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { getLearnerPlacementHistory } from "@/features/placement/infrastructure/learner-queries";

export const metadata: Metadata = {
  title: "سابقه تعیین سطح",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function PlacementHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireAuthenticatedUser("/account/placement-tests");
  const rawPage = Number((await searchParams).page ?? 1);
  const page =
    Number.isInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 1000) : 1;
  const history = await getLearnerPlacementHistory(user.id, page);
  return (
    <div className="placement-run ui-container">
      <section className="placement-run-card">
        <h1>سابقه آزمون‌های تعیین سطح</h1>
        {history.items.length ? (
          <ol className="placement-history">
            {history.items.map((item) => (
              <li key={item.id}>
                <div>
                  <h2>{item.test.title}</h2>
                  <p>
                    {item.startedAt.toLocaleString("fa-IR")} · {item.status}
                  </p>
                  <p>
                    {item.score === null
                      ? "هنوز نتیجه نهایی نشده است"
                      : `${item.score} از ${item.maximumScore} · ${item.calculatedLevelTitle}`}
                  </p>
                </div>
                {item.status === "IN_PROGRESS" || item.status === "STARTED" ? (
                  <Link href={`/placement-test/attempts/${item.id}`}>
                    ادامه آزمون
                  </Link>
                ) : item.score !== null ? (
                  <Link href={`/placement-test/results/${item.id}`}>
                    مشاهده نتیجه
                  </Link>
                ) : null}
              </li>
            ))}
          </ol>
        ) : (
          <div>
            <h2>هنوز آزمونی ثبت نشده است</h2>
            <Link href="/placement-test">مشاهده آزمون‌های موجود</Link>
          </div>
        )}
      </section>
    </div>
  );
}
