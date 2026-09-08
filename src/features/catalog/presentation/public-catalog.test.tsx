import type { ComponentProps } from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({
    alt,
    sizes,
    src,
    style,
  }: {
    alt: string;
    sizes: string;
    src: string;
    style?: React.CSSProperties;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} sizes={sizes} src={src} style={style} />
  ),
}));

import {
  PublicCourseCatalog,
  PublicInstructorCatalog,
  PublicLanguageCatalog,
} from "./public-catalog";

describe("PublicLanguageCatalog", () => {
  it("renders a full-card route and real published-course count", () => {
    render(
      <PublicLanguageCatalog
        languages={[
          {
            id: "language-1",
            title: "آلمانی",
            slug: "german",
            imagePath: "/images/langs/deutch.svg.webp",
            imageMediaAsset: null,
            _count: { courses: 3 },
          },
        ]}
      />,
    );
    const card = screen.getByRole("article");
    const links = within(card).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/courses/language/german");
    expect(
      screen.getByRole("img", { name: "تصویر زبان آلمانی" }),
    ).toHaveAttribute("src", "/images/langs/deutch.svg.webp");
    expect(screen.getByText("۳ دوره منتشرشده")).toBeVisible();
  });
});

describe("PublicCourseCatalog", () => {
  it("uses a minimal full-card link with a contained portrait cover", () => {
    const result = {
      items: [
        {
          id: "course-1",
          title: "دوره جامع فارسی",
          slug: "persian-course",
          summary: "خلاصه‌ای کوتاه و خوانا برای معرفی دوره",
          level: null,
          pricingType: "CONTACT" as const,
          priceRial: null,
          priceMinor: null,
          discountPriceMinor: null,
          currency: null,
          category: { title: "زبان فارسی", slug: "persian" },
          modes: [{ mode: "ONLINE" as const }],
          coverMedia: {
            publicUrl: "/course-cover.png",
            width: 900,
            height: 1_200,
            altText: "جلد کتاب دوره جامع فارسی",
            isDecorative: false,
          },
        },
      ],
      total: 1,
      categories: [{ title: "زبان فارسی", slug: "persian" }],
      levels: [],
      page: 1,
      pageCount: 1,
    } as unknown as ComponentProps<typeof PublicCourseCatalog>["result"];

    render(
      <PublicCourseCatalog
        result={result}
        filters={{ q: "", category: "", mode: "", level: "", sort: "newest" }}
        title="دوره‌ها"
        description="فهرست دوره‌ها"
      />,
    );

    const card = screen.getByRole("article");
    const links = within(card).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/courses/persian-course");
    expect(
      within(card).getByRole("heading", { name: "دوره جامع فارسی" }),
    ).toBeVisible();
    const image = within(card).getByRole("img", {
      name: "جلد کتاب دوره جامع فارسی",
    });
    expect(image.parentElement).toHaveClass("catalog-course-card__media");
    expect(image).toHaveStyle({ objectFit: "contain" });
    expect(image).toHaveAttribute("sizes", "(max-width: 24rem) 65vw, 13rem");
    expect(
      within(card).queryByText("خلاصه‌ای کوتاه و خوانا برای معرفی دوره"),
    ).not.toBeInTheDocument();
    expect(
      within(card).queryByText("مشاهده جزئیات دوره"),
    ).not.toBeInTheDocument();
  });
});

describe("PublicInstructorCatalog", () => {
  it("keeps a square image and one accessible detail link without biography copy", () => {
    const result = {
      items: [
        {
          displayName: "مدرس نمونه",
          slug: "sample-instructor",
          shortBio: "مدرس زبان",
          profileMedia: {
            id: "media-1",
            storageProvider: "LOCAL",
            storageKey: "profiles/sample.png",
            publicUrl: "/profile.png",
            fileName: "sample.png",
            mimeType: "image/png",
            fileSize: 1_024,
            width: 640,
            height: 640,
            altText: "تصویر مدرس نمونه",
            caption: null,
            isDecorative: false,
            status: "READY" as const,
            createdByUserId: null,
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
            updatedAt: new Date("2026-01-01T00:00:00.000Z"),
          },
          expertise: [{ id: "expertise-1", title: "زبان انگلیسی" }],
        },
      ],
      total: 1,
      page: 1,
      pageCount: 1,
    } as unknown as ComponentProps<typeof PublicInstructorCatalog>["result"];

    const { container } = render(
      <PublicInstructorCatalog result={result} q="" />,
    );

    const image = screen.getByRole("img", { name: "تصویر مدرس نمونه" });
    expect(image.parentElement).toHaveClass("catalog-instructor-card__media");
    expect(image).toHaveAttribute("src", "/profile.png");
    expect(image).toHaveAttribute(
      "sizes",
      "(max-width: 47.99rem) calc(100vw - 3rem), (max-width: 69.99rem) 45vw, 30vw",
    );
    expect(
      container.querySelector(".catalog-instructor-card__media"),
    ).toContainElement(image);
    const card = screen.getByRole("article");
    const links = within(card).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/instructors/sample-instructor");
    expect(within(card).getByText("مدرس نمونه")).toBeVisible();
    expect(within(card).getByText("توضیحات بیشتر")).toBeVisible();
    expect(within(card).queryByText("مدرس زبان")).not.toBeInTheDocument();
    expect(within(card).queryByText("زبان انگلیسی")).not.toBeInTheDocument();
  });
});
