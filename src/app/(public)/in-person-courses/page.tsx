import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.inPersonCourses.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.inPersonCourses.label}
      description={publicRoutes.inPersonCourses.description}
    />
  );
}
