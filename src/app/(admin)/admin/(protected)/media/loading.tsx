export default function MediaLoading() {
  return (
    <section className="admin-page media-library" aria-busy="true">
      <header className="admin-page-heading">
        <p className="admin-eyebrow">کتابخانه رسانه</p>
        <h1>رسانه‌ها</h1>
      </header>
      <div
        className="media-grid media-grid-skeleton"
        aria-label="در حال بارگذاری"
      >
        {Array.from({ length: 8 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
    </section>
  );
}
