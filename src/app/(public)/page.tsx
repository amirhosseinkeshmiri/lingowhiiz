import { Container } from "@/components/ui";

export default function Home() {
  return (
    <Container className="public-home-placeholder">
      <section aria-labelledby="home-title">
        <p className="eyebrow">پوستهٔ عمومی لینگوهویز</p>
        <h1 id="home-title">مسیر یادگیری زبان، در حال شکل‌گیری است</h1>
        <p className="description">
          این صفحه فقط زیرساخت عمومی و ناوبری را نمایش می‌دهد. صفحهٔ اصلی نهایی
          در فاز اختصاصی آن طراحی و پیاده‌سازی خواهد شد.
        </p>
      </section>
    </Container>
  );
}
