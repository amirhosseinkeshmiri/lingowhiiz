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
        <p className="eyebrow">اطلاعات لینگوویز</p>
        <h1 id="page-title">{title}</h1>
        <p className="description">{description}</p>
        <p className="public-page__note">
          محتوای این بخش هنوز برای انتشار تأیید نشده است. برای دریافت اطلاعات
          قابل اتکا می‌توانید با لینگوویز در ارتباط باشید.
        </p>
      </section>
    </div>
  );
}
