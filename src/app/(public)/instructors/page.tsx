import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.instructors.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.instructors.label}
      description={publicRoutes.instructors.description}
    />
  );
}
