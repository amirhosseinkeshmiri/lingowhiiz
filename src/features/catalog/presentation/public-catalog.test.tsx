import type { ComponentProps } from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

import { PublicCourseCatalog } from "./public-catalog";

describe("PublicCourseCatalog", () => {
  it("uses one full-card link with the title and concise summary", () => {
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
          coverMedia: null,
        },
      ],
      total: 1,
      categories: [{ title: "زبان فارسی", slug: "persian" }],
      levels: [],
      page: 1,
      pageCount: 1,
    } as ComponentProps<typeof PublicCourseCatalog>["result"];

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
    expect(
      within(card).getByText("خلاصه‌ای کوتاه و خوانا برای معرفی دوره"),
    ).toBeVisible();
  });
});
