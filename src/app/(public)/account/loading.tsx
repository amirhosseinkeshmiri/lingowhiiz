import { Skeleton } from "@/components/ui";

export default function AccountLoading() {
  return (
    <div className="account-page" aria-label="در حال بارگذاری حساب">
      <Skeleton className="account-loading-title" />
      <div className="account-overview-grid">
        <Skeleton className="account-loading-panel" />
        <Skeleton className="account-loading-panel" />
      </div>
    </div>
  );
}
