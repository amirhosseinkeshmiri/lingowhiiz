import Image from "next/image";
import Link from "next/link";

import { publicRoutes } from "@/config/public-site";

import { SectionHeading } from "./section-heading";

type SupportedLanguage = {
  name: string;
  flagAlt: string;
  imagePath: `/images/langs/${string}.svg.webp`;
};

export const supportedLanguages = [
  {
    name: "انگلیسی",
    flagAlt: "پرچم انگلیس",
    imagePath: "/images/langs/english.svg.webp",
  },
  {
    name: "آلمانی",
    flagAlt: "پرچم آلمان",
    // The asset name intentionally uses "deutch".
    imagePath: "/images/langs/deutch.svg.webp",
  },
  {
    name: "چینی",
    flagAlt: "پرچم چین",
    imagePath: "/images/langs/chinese.svg.webp",
  },
  {
    name: "ایتالیایی",
    flagAlt: "پرچم ایتالیا",
    imagePath: "/images/langs/italy.svg.webp",
  },
  {
    name: "اسپانیایی",
    flagAlt: "پرچم اسپانیا",
    imagePath: "/images/langs/spanish.svg.webp",
  },
  {
    name: "ژاپنی",
    flagAlt: "پرچم ژاپن",
    imagePath: "/images/langs/japanese.svg.webp",
  },
  {
    name: "روسی",
    flagAlt: "پرچم روسیه",
    imagePath: "/images/langs/russian.svg.webp",
  },
  {
    name: "فرانسوی",
    flagAlt: "پرچم فرانسه",
    imagePath: "/images/langs/french.svg.webp",
  },
] as const satisfies readonly SupportedLanguage[];

function LanguageItems({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <ul
      className="home-languages__group"
      aria-label={duplicate ? undefined : "زبان‌های آموزشی"}
      aria-hidden={duplicate || undefined}
    >
      {supportedLanguages.map((language) => (
        <li key={language.name}>
          <Link
            className="home-language-card"
            href={publicRoutes.courses.href}
            aria-label={`مشاهده دوره‌های زبان ${language.name}`}
            tabIndex={duplicate ? -1 : undefined}
          >
            <Image
              className="home-language-card__flag"
              src={language.imagePath}
              alt={language.flagAlt}
              width={48}
              height={48}
              sizes="48px"
            />
            <strong>{language.name}</strong>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function LanguagesRail() {
  return (
    <section
      className="home-section home-languages"
      aria-labelledby="languages-title"
    >
      <div className="ui-container">
        <div className="home-section-heading-row">
          <SectionHeading
            id="languages-title"
            eyebrow="انتخاب زبان"
            title="زبان‌های ما"
            description="زبان مورد علاقه‌تان را انتخاب کنید و دوره‌های آموزشی را ببینید."
          />
          <Link className="home-text-link" href={publicRoutes.courses.href}>
            همهٔ دوره‌ها <span aria-hidden="true">←</span>
          </Link>
        </div>
        <div className="home-languages__viewport">
          <div className="home-languages__track">
            <LanguageItems />
            <LanguageItems duplicate />
          </div>
        </div>
      </div>
    </section>
  );
}
