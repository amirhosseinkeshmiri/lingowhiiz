import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.blog.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.blog.label}
      description={publicRoutes.blog.description}
    />
  );
}
