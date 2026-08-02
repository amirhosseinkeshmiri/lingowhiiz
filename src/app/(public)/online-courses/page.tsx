import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.onlineCourses.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.onlineCourses.label}
      description={publicRoutes.onlineCourses.description}
    />
  );
}
