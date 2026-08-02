import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.placementTest.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.placementTest.label}
      description={publicRoutes.placementTest.description}
    />
  );
}
