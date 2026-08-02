import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.login.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.login.label}
      description={publicRoutes.login.description}
    />
  );
}
