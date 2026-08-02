import { Brand } from "./brand";
import { Navigation } from "./navigation";

export function PublicHeader() {
  return (
    <header className="public-header">
      <div className="ui-container public-header__content">
        <Brand />
        <Navigation />
      </div>
    </header>
  );
}
