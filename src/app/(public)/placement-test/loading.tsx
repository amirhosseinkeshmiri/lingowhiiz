export default function PlacementTestLoading() {
  return (
    <div className="placement-shell" aria-busy="true" aria-live="polite">
      <section className="placement-card placement-loading-card">
        <span className="ui-visually-hidden">در حال آماده‌سازی آزمون…</span>
        <div className="placement-skeleton placement-skeleton--eyebrow" />
        <div className="placement-skeleton placement-skeleton--title" />
        <div className="placement-skeleton placement-skeleton--progress" />
        <div className="placement-skeleton placement-skeleton--question" />
        <div className="placement-skeleton placement-skeleton--option" />
        <div className="placement-skeleton placement-skeleton--option" />
        <div className="placement-skeleton placement-skeleton--option" />
        <div className="placement-skeleton placement-skeleton--option" />
      </section>
    </div>
  );
}
