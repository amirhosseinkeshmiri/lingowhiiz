"use client";

export default function MediaError({ reset }: { reset: () => void }) {
  return (
    <section className="admin-page">
      <div className="catalog-empty" role="alert">
        <h1>بارگذاری رسانه‌ها انجام نشد.</h1>
        <p>اطلاعات فنی نمایش داده نمی‌شود. دوباره تلاش کنید.</p>
        <button className="ui-button ui-button--primary" onClick={reset}>
          تلاش مجدد
        </button>
      </div>
    </section>
  );
}
