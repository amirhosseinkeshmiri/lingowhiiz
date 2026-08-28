import { Brand } from "./brand";
import { Navigation } from "./navigation";

export function PublicHeader({
  publicBranchesEnabled = false,
}: {
  publicBranchesEnabled?: boolean;
}) {
  return (
    <header className="public-header">
      <div className="ui-container public-header__content">
        <Brand />
        <Navigation publicBranchesEnabled={publicBranchesEnabled} />
      </div>
    </header>
  );
}
