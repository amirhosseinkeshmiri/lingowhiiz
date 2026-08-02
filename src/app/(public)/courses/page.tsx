import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.courses.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.courses.label}
      description={publicRoutes.courses.description}
    />
  );
}
