import Link from "next/link";

import { getFooterGroups, publicSite } from "@/config/public-site";

import { Brand } from "./brand";

export function PublicFooter({
  publicBranchesEnabled = false,
}: {
  publicBranchesEnabled?: boolean;
}) {
  return (
    <footer className="public-footer" data-public-background>
      <div className="ui-container public-footer__grid">
        <section
          className="public-footer__brand"
          aria-label={`دربارهٔ ${publicSite.brandName}`}
        >
          <Brand surface="dark" />
          <p>{publicSite.brandSummary}</p>
        </section>
        {getFooterGroups(publicBranchesEnabled).map((group) => (
          <nav aria-labelledby={`footer-${group.title}`} key={group.title}>
            <h2 id={`footer-${group.title}`}>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="ui-container public-footer__bottom">
        <p>
          © {new Date().getFullYear()} {publicSite.copyrightOwner}. تمامی حقوق
          محفوظ است.
        </p>
      </div>
    </footer>
  );
}
