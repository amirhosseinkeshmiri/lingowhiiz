import type { Metadata } from "next";

import { formatAccountDate } from "@/features/account/domain/presentation";
import { getLearnerAccount } from "@/features/account/infrastructure/queries";
import { ProfileForm } from "@/features/account/presentation/profile-form";
import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { maskContactPhone } from "@/features/contact/domain/privacy";

export const metadata: Metadata = { title: "اطلاعات حساب" };

export default async function AccountProfilePage() {
  const user = await requireAuthenticatedUser("/account/profile");
  const account = await getLearnerAccount(user.id);
  return (
    <div className="account-page">
      <header className="account-page__header">
        <p className="account-eyebrow">پروفایل و هویت ورود</p>
        <h1>اطلاعات حساب</h1>
        <p>
          نام نمایشی را می‌توانید ویرایش کنید. شماره موبایل هویت ورود شماست.
        </p>
      </header>
      <div className="account-profile-grid">
        <section className="account-panel" aria-labelledby="profile-edit-title">
          <h2 id="profile-edit-title">نام نمایشی</h2>
          <ProfileForm displayName={account.profile?.displayName ?? ""} />
        </section>
        <section className="account-panel" aria-labelledby="identity-title">
          <h2 id="identity-title">اطلاعات هویتی حساب</h2>
          <dl className="account-detail-facts">
            <div>
              <dt>شماره موبایل ورود</dt>
              <dd>
                <bdi dir="ltr">{maskContactPhone(account.phoneNumber)}</bdi>
              </dd>
            </div>
            <div>
              <dt>تاریخ ایجاد حساب</dt>
              <dd>{formatAccountDate(account.createdAt)}</dd>
            </div>
          </dl>
          <div className="ui-alert ui-alert--information" role="note">
            <span aria-hidden="true">●</span>
            <p>
              تغییر شماره موبایل بدون تأیید دوباره هویت پشتیبانی نمی‌شود؛ به
              همین دلیل این شماره قابل ویرایش نیست.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
