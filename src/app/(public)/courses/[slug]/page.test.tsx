import type { ComponentProps } from "react";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getPublishedCourse = vi.hoisted(() => vi.fn());

vi.mock("@/features/catalog/infrastructure/queries", () => ({
  getPublishedCourse,
}));
vi.mock("@/server/cache/public-data", () => ({
  cachePublicData: (callback: unknown) => callback,
}));
vi.mock("@/config/env", () => ({
  getPublicEnvironment: () => ({
    appUrl: "https://lingowhiiz.test",
    publicBranchesEnabled: false,
  }),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("next/image", () => ({
  default: ({ alt = "", ...props }: ComponentProps<"img">) => (
    // The real component receives intrinsic dimensions and responsive sizes.
    // eslint-disable-next-line @next/next/no-img-element
    <img {...props} alt={alt} />
  ),
}));

import CourseDetailPage from "./page";

function courseFixture() {
  return {
    id: "course-1",
    slug: "english-course",
    title: "دوره جامع انگلیسی برای ارتباط حرفه‌ای",
    seoTitle: null,
    seoDescription: null,
    shortDescription: "توضیح کوتاه واقعی دوره برای معرفی روشن مسیر آموزشی.",
    fullDescription: null,
    descriptionDocument: {
      version: 1,
      blocks: [
        {
          id: "intro",
          type: "paragraph",
          text: "توضیح ساختاریافته و واقعی دوره",
          bold: false,
          size: "normal",
        },
      ],
    },
    pricingType: "CONTACT",
    priceRial: null,
    priceMinor: null,
    discountPriceMinor: null,
    currency: null,
    level: "میانی",
    durationText: "سه ماه",
    sessionCount: 24,
    registrationInstructions: null,
    goal: "تقویت ارتباط روزمره",
    audience: "زبان‌آموزان سطح میانی",
    suitableAgeText: null,
    category: { title: "بزرگسالان", slug: "adults" },
    courseLanguage: {
      title: "انگلیسی",
      slug: "english",
      isActive: true,
    },
    modes: [{ mode: "ONLINE" }],
    coverMedia: {
      publicUrl: "/course-cover.png",
      width: 900,
      height: 1200,
      altText: "جلد دوره جامع انگلیسی",
      isDecorative: false,
    },
    outcomes: [{ id: "outcome-1", text: "دستاورد واقعی دوره" }],
    syllabusItems: [
      {
        id: "syllabus-1",
        title: "سرفصل واقعی",
        description: "شرح سرفصل واقعی",
      },
    ],
    books: [{ id: "book-1", title: "کتاب واقعی", author: null }],
    prerequisites: [],
    schedules: [],
    instructors: [],
    galleryItems: [],
  };
}

async function renderPage(course: Record<string, unknown> = courseFixture()) {
  getPublishedCourse.mockResolvedValue(course);
  render(
    await CourseDetailPage({
      params: Promise.resolve({ slug: String(course.slug) }),
    }),
  );
}

describe("public course detail page", () => {
  beforeEach(() => {
    getPublishedCourse.mockReset();
  });

  it("renders real course identity, portrait cover, metadata and canonical CTAs", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "دوره جامع انگلیسی برای ارتباط حرفه‌ای",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "جلد دوره جامع انگلیسی" }),
    ).toHaveAttribute("loading", "eager");
    const hero = document.querySelector(".catalog-detail__hero")!;
    expect(
      within(hero as HTMLElement).getByRole("link", { name: "انگلیسی" }),
    ).toHaveAttribute("href", "/courses/language/english");
    expect(screen.getByText("بزرگسالان")).toBeInTheDocument();
    expect(screen.getByText("آنلاین")).toBeInTheDocument();
    expect(screen.getByText("میانی")).toBeInTheDocument();
    expect(screen.getByText("سه ماه · ۲۴ جلسه")).toBeInTheDocument();
    expect(screen.getByText("شهریه پس از مشاوره")).toBeInTheDocument();
    expect(screen.getByText("توضیح ساختاریافته و واقعی دوره")).toHaveClass(
      "course-rich-text__body",
    );

    expect(
      within(hero as HTMLElement).getByRole("link", { name: "شروع تعیین سطح" }),
    ).toHaveAttribute("href", "/placement-test");
    expect(
      within(hero as HTMLElement).getByRole("link", { name: "درخواست مشاوره" }),
    ).toHaveAttribute("href", "/contact");
    expect(screen.queryByRole("link", { name: /خرید|پرداخت/ })).toBeNull();
  });

  it("omits absent optional facts and fabricated reference sections", async () => {
    const minimal = {
      ...courseFixture(),
      shortDescription: null,
      fullDescription: null,
      descriptionDocument: null,
      pricingType: "UNSET",
      level: null,
      durationText: null,
      sessionCount: null,
      category: { title: "دوره زبان", slug: "language" },
      courseLanguage: null,
      modes: [],
      coverMedia: null,
      goal: null,
      audience: null,
      outcomes: [],
      syllabusItems: [],
      books: [],
    };
    await renderPage(minimal);

    expect(document.querySelector(".catalog-detail__meta")).toBeNull();
    expect(
      screen.queryByRole("heading", { name: "درباره این دوره" }),
    ).toBeNull();
    expect(screen.queryByRole("heading", { name: /سرفصل/ })).toBeNull();
    expect(screen.queryByRole("heading", { name: /مهارت/ })).toBeNull();
    expect(screen.queryByRole("heading", { name: /پرسش|سؤالات/ })).toBeNull();
    expect(screen.queryByText(/ترم|دقیقه|رایگان/)).toBeNull();
    expect(
      document.querySelector(".catalog-detail__cover-fallback"),
    ).not.toBeNull();
  });
});
