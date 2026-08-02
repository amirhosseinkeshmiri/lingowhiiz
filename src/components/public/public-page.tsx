import { Breadcrumbs } from "./breadcrumbs";

export function PublicPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="public-page">
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: title }]} />
      <section className="public-page__content" aria-labelledby="page-title">
        <p className="eyebrow">زیرساخت مسیر عمومی</p>
        <h1 id="page-title">{title}</h1>
        <p className="description">{description}</p>
        <p className="public-page__note">
          این صفحه یک جای‌نگهدار فنی است و قابلیت نهایی آن در فاز مربوط ساخته
          می‌شود.
        </p>
      </section>
    </div>
  );
}
