import { Brand } from "./brand";
import { Navigation } from "./navigation";
import { getHeaderAccountNavigation } from "@/features/account/domain/identity";
import { getCurrentUser } from "@/features/auth/application/session";
import { getPrisma } from "@/server/database/prisma";

export async function PublicHeader({
  publicBranchesEnabled = false,
}: {
  publicBranchesEnabled?: boolean;
}) {
  const user = await getCurrentUser();
  const profile = user
    ? await getPrisma().userProfile.findUnique({
        where: { userId: user.id },
        select: { firstName: true },
      })
    : null;
  const accountNavigation = getHeaderAccountNavigation(Boolean(user), profile);
  return (
    <header className="public-header public-header--solid-mobile">
      <div className="ui-container public-header__content">
        <Brand />
        <Navigation
          publicBranchesEnabled={publicBranchesEnabled}
          accountNavigation={accountNavigation}
        />
      </div>
    </header>
  );
}
