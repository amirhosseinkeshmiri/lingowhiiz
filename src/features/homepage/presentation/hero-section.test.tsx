import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));
vi.mock("./hero-background-slideshow", () => ({
  HeroBackgroundSlideshow: () => <div data-testid="hero-background" />,
}));

import { HeroSection } from "./hero-section";

describe("HeroSection", () => {
  it("renders the approved copy, languages, and two focused actions", () => {
    render(<HeroSection />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /سفر زبان تو از لینگوویز\s+شروع می‌شود/,
      }),
    ).toHaveClass("home-hero__title");
    expect(
      screen.getByText(
        "با یک نقشه راه روشن، قدم‌به‌قدم تا تسلط واقعی بر زبان، همراهت هستیم.",
      ),
    ).toHaveClass("home-hero__subtitle");
    expect(
      screen.getByRole("list", { name: "زبان‌های آموزشی" }),
    ).toHaveTextContent("انگلیسیآلمانیفرانسویترکی استانبولیاسپانیایی");
    expect(
      screen.getByRole("link", { name: "شروع تعیین سطح" }),
    ).toHaveAttribute("href", "/placement-test");
    expect(
      screen.getByRole("link", { name: "مشاهده دوره‌ها" }),
    ).toHaveAttribute("href", "/courses");
    expect(screen.getByTestId("hero-background")).toBeInTheDocument();
    expect(
      screen.getByText("ترکی استانبولی").parentElement?.querySelector("img"),
    ).toHaveAttribute("src", "/images/langs/flag-tr.svg.webp");
  });
});
