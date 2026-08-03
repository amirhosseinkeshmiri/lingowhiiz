import type { PublicRoute } from "@/config/public-site";

export type HomepageLink = {
  label: string;
  href: PublicRoute["href"];
};

export type HomepageCard = {
  id: string;
  title: string;
  description: string;
  link?: HomepageLink;
};

export type HomepageSectionId =
  | "audiences"
  | "courses"
  | "formats"
  | "why"
  | "corporate"
  | "placement"
  | "journey"
  | "instructors"
  | "trust"
  | "contact"
  | "editorial"
  | "faq"
  | "final-cta";
