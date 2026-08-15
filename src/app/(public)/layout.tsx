import {
  AnnouncementBar,
  PublicFooter,
  PublicHeader,
} from "@/components/public";

import "./public-shell.css";
import "./auth.css";
import "./content.css";

export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="public-shell">
      <AnnouncementBar />
      <PublicHeader />
      <main id="main-content" className="public-main" data-public-background>
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
