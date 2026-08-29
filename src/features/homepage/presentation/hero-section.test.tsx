import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  getImageProps: ({ src, alt }: { src: string; alt: string }) => ({
    props: { src, srcSet: src, alt },
  }),
}));

import { HeroSection } from "./hero-section";

describe("HeroSection", () => {
  it("keeps the canonical title and exposes the two focused actions", () => {
    render(<HeroSection />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "آکادمی زبان لینگوویز",
      }),
    ).toHaveClass("home-hero__title");
    expect(screen.getByRole("link", { name: "تعیین سطح" })).toHaveAttribute(
      "href",
      "/placement-test",
    );
    expect(screen.getByRole("link", { name: "ارتباط با ما" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });
});
