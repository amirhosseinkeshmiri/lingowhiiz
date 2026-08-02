import { fa } from "@/i18n/fa/common";

export default function Home() {
  return (
    <main className="shell" id="main-content">
      <section className="foundation-card" aria-labelledby="foundation-title">
        <p className="eyebrow">{fa.shell.eyebrow}</p>
        <h1 id="foundation-title">{fa.shell.title}</h1>
        <p className="description">{fa.shell.description}</p>
      </section>
    </main>
  );
}
