import { officialBrand } from "./brand";

export type PublicRoute = {
  href: `/${string}` | "/";
  label: string;
  shortLabel?: string;
  description: string;
  navigation?: "primary" | "footer";
};

export const publicRoutes = {
  home: { href: "/", label: "خانه", description: "پوستهٔ عمومی لینگوویز" },
  about: {
    href: "/about",
    label: "دربارهٔ ما",
    description: "معرفی آموزشگاه در فازهای بعد تکمیل می‌شود.",
    navigation: "footer",
  },
  courses: {
    href: "/courses",
    label: "دوره‌ها",
    description: "فهرست و جزئیات دوره‌ها در فازهای بعد پیاده‌سازی می‌شود.",
    navigation: "primary",
  },
  onlineCourses: {
    href: "/online-courses",
    label: "دوره‌های آنلاین",
    shortLabel: "آنلاین",
    description: "اطلاعات دوره‌های آنلاین در فازهای بعد افزوده می‌شود.",
    navigation: "footer",
  },
  inPersonCourses: {
    href: "/in-person-courses",
    label: "دوره‌های حضوری",
    shortLabel: "حضوری",
    description: "اطلاعات دوره‌های حضوری در فازهای بعد افزوده می‌شود.",
    navigation: "footer",
  },
  instructors: {
    href: "/instructors",
    label: "مدرس‌ها",
    description: "معرفی مدرس‌ها در فازهای بعد تکمیل می‌شود.",
    navigation: "primary",
  },
  placementTest: {
    href: "/placement-test",
    label: "تعیین سطح",
    description: "تجربهٔ تعیین سطح در فاز اختصاصی آن ساخته می‌شود.",
    navigation: "primary",
  },
  branches: {
    href: "/branches",
    label: "شعب",
    description: "اطلاعات شعب پس از دریافت داده‌های تأییدشده منتشر می‌شود.",
    navigation: "primary",
  },
  contact: {
    href: "/contact",
    label: "ارتباط با ما",
    description: "راه‌های ارتباطی و فرم تماس در فازهای بعد تکمیل می‌شود.",
    navigation: "primary",
  },
  faq: {
    href: "/faq",
    label: "پرسش‌های متداول",
    description: "پرسش‌ها پس از آماده‌شدن محتوای تأییدشده منتشر می‌شوند.",
    navigation: "footer",
  },
  blog: {
    href: "/blog",
    label: "مجله",
    description: "سامانهٔ محتوای مجله در فازهای بعد پیاده‌سازی می‌شود.",
    navigation: "primary",
  },
  login: {
    href: "/login",
    label: "ورود",
    description: "ورود با شمارهٔ همراه در فاز احراز هویت پیاده‌سازی می‌شود.",
  },
} as const satisfies Record<string, PublicRoute>;

export const primaryNavigation = [
  publicRoutes.home,
  publicRoutes.courses,
  publicRoutes.instructors,
  publicRoutes.branches,
  publicRoutes.blog,
  publicRoutes.contact,
] as const;

export const footerGroups = [
  {
    title: "دوره‌ها",
    links: [
      publicRoutes.courses,
      publicRoutes.onlineCourses,
      publicRoutes.inPersonCourses,
      publicRoutes.placementTest,
    ],
  },
  {
    title: "آموزشگاه",
    links: [
      publicRoutes.about,
      publicRoutes.instructors,
      publicRoutes.branches,
      publicRoutes.blog,
    ],
  },
  {
    title: "راهنما",
    links: [publicRoutes.faq, publicRoutes.contact, publicRoutes.login],
  },
] as const;

export const announcement = {
  visible: true,
  text: `نسخهٔ عمومی ${officialBrand.persianName} در حال آماده‌سازی است.`,
  link: publicRoutes.about,
} as const;

export const publicSite = {
  brandName: officialBrand.persianName,
  englishBrandName: officialBrand.englishName,
  slogan: officialBrand.slogan,
  brandSummary: "زیرساخت یکپارچهٔ آموزش زبان برای تجربه‌های آنلاین و حضوری.",
  copyrightOwner: officialBrand.persianName,
} as const;

export function isRouteActive(
  pathname: string,
  href: PublicRoute["href"],
): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getPublicRoute(href: string): PublicRoute | undefined {
  return Object.values(publicRoutes).find((route) => route.href === href);
}
