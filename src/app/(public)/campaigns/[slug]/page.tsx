import Image from "next/image";
import { createPublicMetadata } from "@/config/metadata";
import { heroPreviewPath } from "@/features/campaigns/domain";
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
      <section
        className={
          fallback ? "campaign-banner" : "campaign-banner campaign-banner--text"
        }
      >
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
              loading="eager"
              alt={fallback.isDecorative ? "" : (fallback.altText ?? "")}
            />
          </picture>
        ) : null}
        <header className="campaign-copy">
          <h1>{campaign.headline || campaign.pageTitle || "کمپین لینگوویز"}</h1>
          {campaign.description ? <p>{campaign.description}</p> : null}
          {campaign.offerText ? (
            <p className="campaign-offer">
              <strong>{campaign.offerText}</strong>
            </p>
          ) : null}
          <a className="campaign-cta" href={`/campaigns/${slug}/register`}>
            ثبت‌نام
          </a>
        </header>
      </section>
    </div>
  );
}
