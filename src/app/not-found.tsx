import { LinkButton } from "@/components/ui";
import { fa } from "@/i18n/fa/common";

export default function NotFound() {
  return (
    <div className="shell">
      <section className="foundation-card system-state">
        <h1>{fa.errors.notFoundTitle}</h1>
        <p className="description">{fa.errors.notFoundDescription}</p>
        <div className="system-state__actions">
          <LinkButton href="/">{fa.errors.home}</LinkButton>
          <LinkButton href="/contact" variant="outline">
            ارتباط با ما
          </LinkButton>
        </div>
      </section>
    </div>
  );
}
