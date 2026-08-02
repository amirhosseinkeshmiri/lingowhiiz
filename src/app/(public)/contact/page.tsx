import { PublicPage } from "@/components/public";
import { publicRoutes } from "@/config/public-site";
export const metadata = { title: publicRoutes.contact.label };
export default function Page() {
  return (
    <PublicPage
      title={publicRoutes.contact.label}
      description={publicRoutes.contact.description}
    />
  );
}
