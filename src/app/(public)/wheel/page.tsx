import type { Metadata } from "next";

import { publicRoutes } from "@/config/public-site";
import { getCurrentUser } from "@/features/auth/application/session";
import { getPublicRewardWheel } from "@/features/rewards/infrastructure/queries";
import { RewardWheelExperience } from "@/features/rewards/presentation/reward-wheel";

import "./wheel.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: publicRoutes.rewardWheel.label,
  description: publicRoutes.rewardWheel.description,
};

export default async function RewardWheelPage() {
  const user = await getCurrentUser();
  const wheel = await getPublicRewardWheel(user?.id ?? null);
  return (
    <section className="reward-page" aria-labelledby="reward-title">
      <div className="ui-container reward-page__container">
        <header className="reward-intro">
          <p className="reward-eyebrow">یک فرصت، یک نتیجه ثبت‌شده</p>
          <h1 id="reward-title">{wheel?.title ?? "گردونه جایزه لینگوویز"}</h1>
          <p>
            {wheel?.description ??
              "گردونه در حال آماده‌سازی است. به‌زودی با جایزه‌های جدید برمی‌گردیم."}
          </p>
        </header>
        {wheel && (wheel.result || wheel.segments.length >= 4) ? (
          <RewardWheelExperience
            segments={wheel.segments}
            ctaLabel={wheel.ctaLabel}
            authenticated={Boolean(user)}
            eligible={wheel.eligibility.eligible}
            reason={wheel.eligibility.reason}
            initialResult={wheel.result}
            helpText={wheel.helpText}
          />
        ) : (
          <div className="reward-unavailable" role="status">
            <strong>گردونه در حال آماده‌سازی است</strong>
            <p>
              پس از آماده‌شدن جایزه‌های معتبر، امکان شرکت از همین صفحه فراهم
              می‌شود.
            </p>
          </div>
        )}
        <aside className="reward-rules" aria-labelledby="reward-rules-title">
          <h2 id="reward-rules-title">قوانین کوتاه</h2>
          <ul>
            <li>هر حساب در هر گردونه فعال فقط یک نتیجه ثبت‌شده دارد.</li>
            <li>نتیجه روی سرور انتخاب و هم‌زمان ذخیره می‌شود.</li>
            <li>نمایش گردونه تضمین دریافت جایزه نیست.</li>
          </ul>
        </aside>
      </div>
    </section>
  );
}
