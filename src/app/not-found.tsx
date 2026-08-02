import Link from "next/link";

import { fa } from "@/i18n/fa/common";

export default function NotFound() {
  return (
    <main className="shell" id="main-content">
      <section className="foundation-card">
        <h1>{fa.errors.notFoundTitle}</h1>
        <p className="description">{fa.errors.notFoundDescription}</p>
        <p>
          <Link className="button" href="/">
            {fa.errors.home}
          </Link>
        </p>
      </section>
    </main>
  );
}
