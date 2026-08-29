import { officialBrand } from "./brand";

export type PublicRoute = {
  href: `/${string}` | "/";
  label: string;
  shortLabel?: string;
  description: string;
  navigation?: "primary" | "footer";
};

export const publicRoutes = {
  home: {
    href: "/",
    label: "خانه",
    description: "مسیرهای آموزش زبان و خدمات ارتباطی لینگوویز.",
  },
  about: {
    href: "/about",
    label: "دربارهٔ ما",
    description: "داستان، مأموریت و رویکرد آموزشی لینگوویز.",
    navigation: "footer",
  },
  courses: {
    href: "/courses",
    label: "دوره‌ها",
    description: "فهرست دوره‌های منتشرشده و جزئیات مسیرهای آموزشی.",
    navigation: "primary",
  },
  onlineCourses: {
    href: "/online-courses",
    label: "دوره‌های آنلاین",
    shortLabel: "آنلاین",
    description: "دوره‌های آنلاین منتشرشده برای یادگیری از راه دور.",
    navigation: "footer",
  },
  inPersonCourses: {
    href: "/in-person-courses",
    label: "دوره‌های حضوری",
    shortLabel: "حضوری",
    description: "دوره‌های حضوری منتشرشده در شعب فعال لینگوویز.",
    navigation: "footer",
  },
  instructors: {
    href: "/instructors",
    label: "مدرس‌ها",
    description: "فهرست مدرس‌های منتشرشده و اطلاعات حرفه‌ای تأییدشدهٔ آن‌ها.",
    navigation: "primary",
  },
  placementTest: {
    href: "/placement-test",
    label: "تعیین سطح",
    description: "آزمون‌های تعیین سطح منتشرشده با نتیجه و سابقهٔ خصوصی.",
    navigation: "primary",
  },
  rewardWheel: {
    href: "/wheel",
    label: "گردونه",
    description: "گردونه جایزه لینگوویز و نتیجه ثبت‌شده هر شرکت‌کننده.",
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
    description: "ثبت امن درخواست دربارهٔ دوره‌ها، تعیین سطح و خدمات آموزشی.",
    navigation: "primary",
  },
  faq: {
    href: "/faq",
    label: "پرسش‌های متداول",
    description: "پاسخ‌های رسمی و منتشرشده به پرسش‌های متداول.",
    navigation: "footer",
  },
  blog: {
    href: "/blog",
    label: "مجله",
    description: "مقاله‌های آموزشی بازبینی‌شده و منتشرشدهٔ لینگوویز.",
    navigation: "primary",
  },
  login: {
    href: "/login",
    label: "ورود",
    description: "ورود امن با کد یک‌بارمصرف شمارهٔ همراه.",
  },
} as const satisfies Record<string, PublicRoute>;

const primaryNavigationWithBranches = [
  publicRoutes.home,
  publicRoutes.courses,
  publicRoutes.placementTest,
  publicRoutes.rewardWheel,
  publicRoutes.instructors,
  publicRoutes.branches,
  publicRoutes.blog,
  publicRoutes.contact,
] as const;

export function getPrimaryNavigation(publicBranchesEnabled = false) {
  return primaryNavigationWithBranches.filter(
    (route) => publicBranchesEnabled || route !== publicRoutes.branches,
  );
}

export const primaryNavigation = getPrimaryNavigation();

const footerGroupsWithBranches = [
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

export function getFooterGroups(publicBranchesEnabled = false) {
  return footerGroupsWithBranches.map((group) => ({
    ...group,
    links: group.links.filter(
      (route) => publicBranchesEnabled || route !== publicRoutes.branches,
    ),
  }));
}

export const footerGroups = getFooterGroups();

export const announcement = {
  visible: true,
  text: `مسیر یادگیری متناسب با هدف شما در ${officialBrand.persianName}.`,
} as const;

export const publicSite = {
  brandName: officialBrand.persianName,
  englishBrandName: officialBrand.englishName,
  slogan: officialBrand.slogan,
  brandSummary: "مسیرهای آموزش زبان حضوری، آنلاین و خصوصی برای ارتباط مؤثر.",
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
