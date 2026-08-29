import {
  AnnouncementBar,
  BeeCursor,
  FlyingBee,
  PublicFooter,
  PublicHeader,
} from "@/components/public";
import { getPublicEnvironment } from "@/config/env";

import "./public-shell.css";
import "./auth.css";
import "./content.css";

export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { publicBranchesEnabled } = getPublicEnvironment();
  return (
    <div className="public-shell">
      <AnnouncementBar />
      <PublicHeader publicBranchesEnabled={publicBranchesEnabled} />
      <FlyingBee />
      <BeeCursor />
      <main id="main-content" className="public-main" data-public-background>
        {children}
      </main>
      <PublicFooter publicBranchesEnabled={publicBranchesEnabled} />
    </div>
  );
}
