import { officialBrand } from "@/config/brand";
import { publicRoutes } from "@/config/public-site";

import type { HomepageCard, HomepageLink, HomepageSectionId } from "../types";

export const homepageSections = [
  "audiences",
  "courses",
  "formats",
  "why",
  "corporate",
  "placement",
  "journey",
  "instructors",
  "trust",
  "contact",
  "editorial",
  "faq",
  "final-cta",
] as const satisfies readonly HomepageSectionId[];

export const hero = {
  eyebrow: "آکادمی چندزبانهٔ لینگوویز",
  title: "زبان، پلی برای ارتباط با جهان",
  slogan: officialBrand.slogan,
  description:
    "مسیرهای یادگیری حضوری، آنلاین و خصوصی برای کودکان، نوجوانان، بزرگسالان و سازمان‌ها؛ با تمرکز بر ارتباط واقعی و نیازهای هر زبان‌آموز.",
  primary: {
    label: "شروع مسیر تعیین سطح",
    href: publicRoutes.placementTest.href,
  },
  secondary: {
    label: "آشنایی با دوره‌ها",
    href: publicRoutes.courses.href,
  },
} as const;

export const audiences: readonly HomepageCard[] = [
  {
    id: "children",
    title: "کودکان",
    description: "یادگیری متناسب با سن، با مشارکت و ارتباط در مرکز تجربه.",
  },
  {
    id: "teens",
    title: "نوجوانان",
    description:
      "تقویت مهارت‌های زبانی برای مدرسه، زندگی و ارتباطات گسترده‌تر.",
  },
  {
    id: "adults",
    title: "بزرگسالان",
    description: "مسیرهای منعطف برای اهداف عمومی، تحصیلی و حرفه‌ای.",
  },
  {
    id: "organizations",
    title: "سازمان‌ها",
    description: "راهکارهای زبانی و ارتباطی متناسب با تیم‌ها و مدیران.",
  },
];

export const courseCategories: readonly HomepageCard[] = [
  {
    id: "kids",
    title: "کودکان",
    description: "پایه‌گذاری تجربه‌ای هدفمند و متناسب با سن.",
    link: { label: "مشاهده مسیر دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "teens",
    title: "نوجوانان",
    description: "توسعهٔ زبان برای یادگیری و ارتباط روزمره.",
    link: { label: "مشاهده مسیر دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "adults",
    title: "بزرگسالان",
    description: "یادگیری برای زندگی، تحصیل و محیط حرفه‌ای.",
    link: { label: "مشاهده مسیر دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "business",
    title: "انگلیسی تجاری",
    description: "ارتباط حرفه‌ای برای فضای کسب‌وکار و همکاری بین‌المللی.",
    link: { label: "بررسی دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "ielts",
    title: "IELTS",
    description: "مسیر آموزشی متمرکز بر مهارت‌های مورد نیاز آزمون.",
    link: { label: "بررسی دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "private",
    title: "کلاس خصوصی",
    description: "تمرکز بیشتر بر هدف و سرعت یادگیری فردی.",
    link: { label: "درخواست مشاوره", href: publicRoutes.contact.href },
  },
  {
    id: "online",
    title: "کلاس آنلاین",
    description: "دسترسی منعطف به یادگیری از موقعیت‌های مختلف.",
    link: {
      label: "آشنایی با یادگیری آنلاین",
      href: publicRoutes.onlineCourses.href,
    },
  },
];

export const learningFormats: readonly HomepageCard[] = [
  {
    id: "online",
    title: "آنلاین",
    description: "برای افرادی که دسترسی و انعطاف مکانی برایشان اولویت دارد.",
    link: { label: "دوره‌های آنلاین", href: publicRoutes.onlineCourses.href },
  },
  {
    id: "in-person",
    title: "حضوری",
    description: "برای تجربهٔ مستقیم کلاس و تعامل چهره‌به‌چهره.",
    link: { label: "دوره‌های حضوری", href: publicRoutes.inPersonCourses.href },
  },
  {
    id: "private",
    title: "خصوصی",
    description: "برای تمرکز نزدیک‌تر بر نیاز، هدف و ریتم فردی.",
    link: {
      label: "گفت‌وگو دربارهٔ کلاس خصوصی",
      href: publicRoutes.contact.href,
    },
  },
];

export const differentiators: readonly HomepageCard[] = [
  {
    id: "multi-language",
    title: "نگاه چندزبانه",
    description: "یادگیری زبان به‌عنوان بخشی از ارتباط گسترده‌تر با جهان.",
  },
  {
    id: "personalized",
    title: "مسیر متناسب با فرد",
    description: "انتخاب مسیر با توجه به هدف، سطح و شیوهٔ یادگیری.",
  },
  {
    id: "communication",
    title: "ارتباط در اولویت",
    description:
      "تمرکز بر کاربرد زبان و ساختن توان گفت‌وگو در موقعیت‌های واقعی.",
  },
  {
    id: "international",
    title: "نگاه بین‌المللی",
    description: "توجه به چارچوب‌های آموزشی و نیازهای ارتباطی فرامرزی.",
  },
  {
    id: "flexible",
    title: "یادگیری منعطف",
    description: "گزینه‌های حضوری، آنلاین و خصوصی برای شرایط متفاوت.",
  },
  {
    id: "progress",
    title: "بازخورد پیوسته",
    description: "مسیر یادگیری با توجه به پیشرفت و نیازهای در حال تغییر.",
  },
  {
    id: "beyond",
    title: "فراتر از زبان",
    description:
      "رشد اعتماد در ارتباط، درک فرهنگی و آمادگی برای موقعیت‌های تازه.",
  },
];

export const corporateServices: readonly HomepageCard[] = [
  {
    id: "learning",
    title: "راهکارهای آموزشی سازمانی",
    description:
      "دوره‌های متناسب با صنعت برای کارکنان، تیم‌ها و مدیران؛ همراه با امکان ارزیابی اولیه و گزارش پیشرفت.",
  },
  {
    id: "translation",
    title: "ترجمه و تفسیر",
    description: "خدمات ترجمه، تفسیر هم‌زمان و پشتیبانی زبانی جلسات و مذاکرات.",
  },
  {
    id: "hospitality",
    title: "مهمان‌داری و ارتباطات بین‌المللی",
    description:
      "پشتیبانی از مهمانان بین‌المللی و تسهیل ارتباط در تعاملات سازمانی.",
  },
];

export const journey = [
  {
    title: "شناخت هدف و سطح",
    description: "آغاز با گفت‌وگو یا ارزیابی اولیه برای روشن‌شدن نیاز.",
  },
  {
    title: "انتخاب مسیر یادگیری",
    description: "هماهنگ‌کردن قالب و جهت آموزشی با هدف زبان‌آموز.",
  },
  {
    title: "مشارکت در دوره",
    description: "تمرین و تعامل در قالب حضوری، آنلاین یا خصوصی.",
  },
  {
    title: "بازخورد و ادامهٔ مسیر",
    description: "مرور پیشرفت و تصمیم‌گیری آگاهانه برای گام بعد.",
  },
] as const;

export const finalActions: readonly HomepageLink[] = [
  { label: "شروع تعیین سطح", href: publicRoutes.placementTest.href },
  { label: "ارتباط با لینگوویز", href: publicRoutes.contact.href },
];

export const allowedHomepageRoutes: ReadonlySet<string> = new Set(
  Object.values(publicRoutes).map((route) => route.href),
);
