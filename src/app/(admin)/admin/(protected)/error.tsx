"use client";
export default function AdminError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="admin-panel" role="alert">
      <h1>بارگذاری بخش مدیریت انجام نشد</h1>
      <p>اطلاعات حساس نمایش داده نشده است. دوباره تلاش کنید.</p>
      <button className="ui-button ui-button--primary" onClick={reset}>
        تلاش دوباره
      </button>
    </div>
  );
}
