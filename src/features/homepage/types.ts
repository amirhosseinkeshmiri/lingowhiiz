import type { PublicRoute } from "@/config/public-site";

export type HomepageLink = {
  label: string;
  href: PublicRoute["href"];
};

export type HomepageCard = {
  id: string;
  symbol: string;
  title: string;
  description: string;
  link?: HomepageLink;
};

export type HomepageExperiencePanel = {
  id: "personalized-learning" | "course-discovery";
  eyebrow: string;
  title: string;
  description: string;
  link: HomepageLink;
};

export type HomepageSectionId =
  | "hero"
  | "quick-actions"
  | "why"
  | "learning-paths"
  | "experience"
  | "trust"
  | "placement"
  | "faq"
  | "final-cta";
