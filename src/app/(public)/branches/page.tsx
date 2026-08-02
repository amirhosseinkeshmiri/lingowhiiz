import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.branches.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.branches.label}
      description={publicRoutes.branches.description}
    />
  );
}
