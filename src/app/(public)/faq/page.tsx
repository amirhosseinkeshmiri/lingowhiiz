import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.faq.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.faq.label}
      description={publicRoutes.faq.description}
    />
  );
}
