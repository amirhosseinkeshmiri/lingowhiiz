import Image from "next/image";
import { createPublicMetadata } from "@/config/metadata";
import { heroPreviewPath } from "@/features/campaigns/domain";
import { submitCampaign } from "@/features/campaigns/public-action";
import { CampaignForm } from "@/features/campaigns/public-form";
import {
  getPublicCampaign,
  unavailableMessage,
} from "@/features/campaigns/public-intake";
import { cache } from "react";
import "./campaign.css";

export const dynamic = "force-dynamic";
const load = cache((slug: string) => getPublicCampaign(slug));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const campaign = await load(slug);
  if (!campaign)
    return {
      title: unavailableMessage,
      robots: { index: false, follow: false },
    };
  return createPublicMetadata({
    title: campaign.pageTitle || "کمپین لینگوویز",
    description: campaign.description || "کمپین لینگوویز",
    path: `/campaigns/${slug}`,
  });
}

export default async function PublicCampaign({ params }: Props) {
  const { slug } = await params;
  const campaign = await load(slug);
  if (!campaign)
    return (
      <section className="ui-container campaign-landing" dir="rtl">
        <h1>{unavailableMessage}</h1>
      </section>
    );
  const desktop =
    campaign.desktopHeroMedia?.status === "READY"
      ? campaign.desktopHeroMedia
      : null;
  const mobile =
    campaign.mobileHeroMedia?.status === "READY"
      ? campaign.mobileHeroMedia
      : null;
  const fallback = mobile ?? desktop;
  return (
    <div dir="rtl" className="campaign-landing ui-container">
      {fallback ? (
        <picture>
          {desktop ? (
            <source
              media="(min-width: 48rem)"
              srcSet={heroPreviewPath(desktop.storageKey)}
            />
          ) : null}
          <Image
            unoptimized
            src={heroPreviewPath(fallback.storageKey)}
            width={1200}
            height={600}
            alt={fallback.isDecorative ? "" : (fallback.altText ?? "")}
          />
        </picture>
      ) : null}
      <header>
        <h1>{campaign.headline || campaign.pageTitle || "کمپین لینگوویز"}</h1>
        {campaign.offerText ? (
          <p>
            <strong>{campaign.offerText}</strong>
          </p>
        ) : null}
        {campaign.description ? <p>{campaign.description}</p> : null}
      </header>
      <section>
        <h2>{campaign.formTitle || "ثبت درخواست"}</h2>
        <CampaignForm
          action={submitCampaign.bind(null, slug)}
          submitLabel={campaign.submitButtonText || "ثبت درخواست"}
        />
      </section>
    </div>
  );
}
