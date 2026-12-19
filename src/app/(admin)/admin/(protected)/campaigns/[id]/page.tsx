import { CampaignEditor } from "@/features/campaigns/presentation";

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <CampaignEditor id={(await params).id} />;
}
