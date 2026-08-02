import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.about.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.about.label}
      description={publicRoutes.about.description}
    />
  );
}
