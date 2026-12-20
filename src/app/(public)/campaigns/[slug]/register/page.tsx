import { submitCampaign } from "@/features/campaigns/public-action";
import { CampaignForm } from "@/features/campaigns/public-form";
import {
  getPublicCampaign,
  unavailableMessage,
} from "@/features/campaigns/public-intake";
import "../campaign.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "ثبت‌نام کمپین لینگوویز",
  robots: { index: false, follow: false },
};

export default async function CampaignRegistration({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const campaign = await getPublicCampaign(slug);
  return (
    <section className="ui-container campaign-registration" dir="rtl">
      <div className="campaign-card">
        <a className="campaign-back" href={`/campaigns/${slug}`}>
          بازگشت به کمپین
        </a>
        <h1>
          {campaign ? campaign.formTitle || "ثبت درخواست" : unavailableMessage}
        </h1>
        {campaign ? (
          <CampaignForm
            action={submitCampaign.bind(null, slug)}
            submitLabel={campaign.submitButtonText || "ثبت درخواست"}
          />
        ) : null}
      </div>
    </section>
  );
}
