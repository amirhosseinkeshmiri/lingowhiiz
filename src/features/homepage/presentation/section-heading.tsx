export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  align = "start",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  id: string;
  align?: "start" | "center";
}) {
  return (
    <header className={`home-section-heading home-section-heading--${align}`}>
      <p className="home-eyebrow">{eyebrow}</p>
      <h2 id={id}>{title}</h2>
      {description ? <p>{description}</p> : null}
    </header>
  );
}
