"use client";

export default function PlacementTestError({ retry }: { retry: () => void }) {
  return (
    <div className="placement-shell">
      <section
        className="placement-card placement-route-error"
        aria-labelledby="placement-error-title"
      >
        <span className="placement-state-icon" aria-hidden="true">
          !
        </span>
        <p className="placement-kicker">ارتباط با آزمون</p>
        <h1 id="placement-error-title">مشکلی در نمایش این بخش پیش آمد</h1>
        <p>
          اتصال خود را بررسی کنید و دوباره تلاش کنید. هیچ نتیجه‌ای در این صفحه
          به‌صورت محلی محاسبه نمی‌شود.
        </p>
        <button
          className="ui-button ui-button--primary ui-button--medium"
          onClick={() => retry()}
          type="button"
        >
          تلاش دوباره
        </button>
      </section>
    </div>
  );
}
