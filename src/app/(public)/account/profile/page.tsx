import type { Metadata } from "next";

import { formatAccountDate } from "@/features/account/domain/presentation";
import { getLearnerAccount } from "@/features/account/infrastructure/queries";
import { ProfileForm } from "@/features/account/presentation/profile-form";
import { requireAuthenticatedUser } from "@/features/auth/application/session";
import { formatPhoneForOwner } from "@/features/auth/domain/phone-display";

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
          نام و نام خانوادگی خود را می‌توانید ویرایش کنید. شماره تماس هویت ورود
          شماست.
        </p>
      </header>
      <div className="account-profile-grid">
        <section className="account-panel" aria-labelledby="profile-edit-title">
          <h2 id="profile-edit-title">نام و نام خانوادگی</h2>
          <ProfileForm
            firstName={account.profile?.firstName ?? ""}
            lastName={account.profile?.lastName ?? ""}
          />
        </section>
        <section className="account-panel" aria-labelledby="identity-title">
          <h2 id="identity-title">اطلاعات هویتی حساب</h2>
          <dl className="account-detail-facts">
            <div>
              <dt>شماره تماس</dt>
              <dd>
                <bdi dir="ltr">{formatPhoneForOwner(account.phoneNumber)}</bdi>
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
