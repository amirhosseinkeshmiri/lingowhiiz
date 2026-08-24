import { publicRoutes } from "@/config/public-site";

import type {
  HomepageCard,
  HomepageExperiencePanel,
  HomepageLink,
  HomepageSectionId,
} from "../types";

export const homepageSections = [
  "hero",
  "quick-actions",
  "why",
  "learning-paths",
  "experience",
  "trust",
  "placement",
  "faq",
  "final-cta",
] as const satisfies readonly HomepageSectionId[];

export const hero = {
  eyebrow: "آکادمی زبان لینگوویز",
  titleLead: "یادگیری هوشمند زبان،",
  titleAccent: "با روشی که واقعاً جواب می‌دهد.",
  description:
    "یک مسیر روشن و متناسب با هدف شما؛ همراه با مدرس‌های حرفه‌ای و امکان یادگیری آنلاین، حضوری یا خصوصی.",
  primary: {
    label: "شروع تعیین سطح",
    href: publicRoutes.placementTest.href,
  },
  secondary: {
    label: "مشاهدهٔ دوره‌ها",
    href: publicRoutes.courses.href,
  },
  proofPoints: [
    "مسیر متناسب با هدف",
    "کلاس آنلاین و حضوری",
    "بازخورد در طول مسیر",
  ],
} as const;

export const quickActions: readonly HomepageCard[] = [
  {
    id: "personal-plan",
    symbol: "مسیر",
    title: "برنامهٔ یادگیری شخصی",
    description: "انتخاب مسیر با توجه به هدف، سطح و زمان شما.",
    link: { label: "دریافت راهنمای مسیر", href: publicRoutes.contact.href },
  },
  {
    id: "learning-formats",
    symbol: "کلاس",
    title: "کلاس‌های آنلاین و حضوری",
    description: "انتخاب شیوهٔ برگزاری متناسب با شرایط یادگیری.",
    link: { label: "دیدن دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "support",
    symbol: "همراه",
    title: "مشاوره و پشتیبانی",
    description: "کمک برای انتخاب آگاهانهٔ دوره و مسیر آموزشی.",
    link: { label: "ارتباط با ما", href: publicRoutes.contact.href },
  },
  {
    id: "placement",
    symbol: "سطح",
    title: "تعیین سطح آنلاین",
    description: "ارزیابی سطح فعلی و روشن‌ترشدن گام بعدی.",
    link: { label: "شروع ارزیابی", href: publicRoutes.placementTest.href },
  },
];

export const whyLingowhiz = {
  eyebrow: "چرا لینگوویز؟",
  title: "یادگیری وقتی ماندگار می‌شود که برای شما معنا داشته باشد",
  description:
    "در لینگوویز، زبان فقط مجموعه‌ای از درس‌ها نیست. هدف، ساختن مسیری است که با زندگی، برنامه و دلیل واقعی شما برای یادگیری هماهنگ باشد.",
  link: {
    label: "آشنایی بیشتر با رویکرد ما",
    href: publicRoutes.about.href,
  },
} as const;

export const differentiators: readonly HomepageCard[] = [
  {
    id: "personalized",
    symbol: "01",
    title: "مسیر متناسب با فرد",
    description: "انتخاب مسیر با توجه به هدف، سطح و ریتم یادگیری.",
  },
  {
    id: "communication",
    symbol: "02",
    title: "کاربرد واقعی زبان",
    description: "تمرکز بر توان گفت‌وگو و استفاده از زبان در موقعیت‌های واقعی.",
  },
  {
    id: "professional",
    symbol: "03",
    title: "همراهی مدرس حرفه‌ای",
    description: "هدایت آموزشی، بازخورد و توجه به نیازهای زبان‌آموز.",
  },
  {
    id: "flexible",
    symbol: "04",
    title: "یادگیری منعطف",
    description: "گزینه‌های آنلاین، حضوری و خصوصی برای شرایط متفاوت.",
  },
  {
    id: "progress",
    symbol: "05",
    title: "پیشرفت قابل پیگیری",
    description: "بازخورد پیوسته برای تصمیم‌گیری بهتر دربارهٔ گام بعد.",
  },
];

export const courseCategories: readonly HomepageCard[] = [
  {
    id: "intensive",
    symbol: "01",
    title: "دوره‌های فشرده",
    description: "مسیر متمرکز برای زبان‌آموزانی با برنامهٔ زمانی فشرده.",
    link: { label: "بررسی دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "private",
    symbol: "02",
    title: "کلاس خصوصی",
    description: "تمرکز نزدیک‌تر بر هدف و سرعت یادگیری فردی.",
    link: { label: "درخواست مشاوره", href: publicRoutes.contact.href },
  },
  {
    id: "children",
    symbol: "03",
    title: "کودکان و نوجوانان",
    description: "یادگیری متناسب با سن و تجربهٔ ارتباطی زبان‌آموز.",
    link: { label: "بررسی دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "ielts",
    symbol: "04",
    title: "آیلتس و آزمون‌ها",
    description: "مسیر آموزشی متمرکز بر مهارت‌های مورد نیاز آزمون.",
    link: { label: "بررسی دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "conversation",
    symbol: "05",
    title: "مکالمه",
    description: "تقویت توان گفت‌وگو برای موقعیت‌های روزمره و حرفه‌ای.",
    link: { label: "بررسی دوره‌ها", href: publicRoutes.courses.href },
  },
  {
    id: "general",
    symbol: "06",
    title: "انگلیسی عمومی",
    description: "ساختن پایه‌ای منسجم برای ادامهٔ مسیر یادگیری.",
    link: { label: "بررسی دوره‌ها", href: publicRoutes.courses.href },
  },
];

export const experiencePanels: readonly HomepageExperiencePanel[] = [
  {
    id: "personalized-learning",
    eyebrow: "برنامهٔ شخصی",
    title: "یادگیری با برنامه‌ای که برای تو ساخته شده",
    description:
      "هدف، سطح و زمانت را در نظر می‌گیریم تا انتخاب مسیر آموزشی روشن‌تر و منعطف‌تر باشد.",
    link: {
      label: "دریافت راهنمای مسیر",
      href: publicRoutes.contact.href,
    },
  },
  {
    id: "course-discovery",
    eyebrow: "کشف مسیرها",
    title: "دانش را کشف کن، دنیا را بزرگ‌تر ببین",
    description:
      "دوره‌های ساختاریافته را بر اساس هدف، شیوهٔ برگزاری و سطح مورد نیاز خود بررسی کن.",
    link: {
      label: "مشاهدهٔ دوره‌ها",
      href: publicRoutes.courses.href,
    },
  },
] as const;

export const trustCommitments = [
  { title: "انتخاب آگاهانه", description: "پیشنهاد مسیر بر پایهٔ نیاز شما" },
  { title: "همراهی پیوسته", description: "بازخورد و پشتیبانی در طول مسیر" },
  { title: "یادگیری منعطف", description: "انتخاب میان شیوه‌های برگزاری واقعی" },
] as const;

export const placement = {
  eyebrow: "تعیین سطح لینگوویز",
  title: "سطح خودت را بشناس؛ مسیر درست را انتخاب کن",
  description:
    "ارزیابی اولیه کمک می‌کند تصویر روشن‌تری از سطح فعلی خود داشته باشید و دوره‌های منتشرشدهٔ متناسب‌تری را بررسی کنید.",
  benefits: [
    "تجربهٔ آنلاین",
    "نتیجه در حساب کاربری",
    "پیشنهاد مسیرهای منتشرشده",
  ],
  link: {
    label: "شروع تعیین سطح",
    href: publicRoutes.placementTest.href,
  },
} as const;

export const faqPreview = {
  eyebrow: "راهنمای انتخاب",
  title: "سوالات متداول",
  description:
    "پاسخ‌های رسمی و منتشرشده دربارهٔ دوره‌ها و مسیر یادگیری را مرور کنید.",
  allQuestions: {
    label: "مشاهدهٔ همهٔ سوالات",
    href: publicRoutes.faq.href,
  },
  support: {
    title: "هنوز سوالی دارید؟",
    description:
      "تیم لینگوویز برای انتخاب دوره یا مسیر یادگیری مناسب همراه شماست.",
    link: {
      label: "تماس با پشتیبانی",
      href: publicRoutes.contact.href,
    },
  },
} as const;

export const finalCta = {
  eyebrow: "شروع یک مسیر تازه",
  title: "همین امروز آیندهٔ زبانی خود را بسازید",
  description: "گام اول را با شناخت سطح فعلی خود بردارید.",
  link: {
    label: "شروع تعیین سطح",
    href: publicRoutes.placementTest.href,
  },
} as const;

export const finalActions: readonly HomepageLink[] = [finalCta.link];

export const allowedHomepageRoutes: ReadonlySet<string> = new Set(
  Object.values(publicRoutes).map((route) => route.href),
);
