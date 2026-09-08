import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  getImageProps: ({
    alt,
    src,
  }: {
    alt: string;
    src: string | { src: string };
  }) => {
    const resolved = typeof src === "string" ? src : src.src;
    return { props: { alt, src: resolved, srcSet: resolved } };
  },
}));

import {
  HERO_SLIDE_INTERVAL_MS,
  HeroBackgroundSlideshow,
} from "./hero-background-slideshow";

function installReducedMotion(matches: boolean) {
  const addEventListener = vi.fn();
  const removeEventListener = vi.fn();
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addEventListener,
      removeEventListener,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
  return { addEventListener, removeEventListener };
}

describe("HeroBackgroundSlideshow", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("pairs two responsive decorative slides and rotates deterministically", () => {
    installReducedMotion(false);
    const { container, unmount } = render(<HeroBackgroundSlideshow />);
    const slides = Array.from(container.querySelectorAll("picture"));

    expect(slides).toHaveLength(2);
    expect(slides[0]).toHaveAttribute("data-active", "true");
    expect(slides[1]).toHaveAttribute("data-active", "false");
    expect(slides[0]?.querySelectorAll("source")[0]).toHaveAttribute(
      "srcset",
      expect.stringContaining("Hero1"),
    );
    expect(slides[0]?.querySelectorAll("source")[1]).toHaveAttribute(
      "srcset",
      expect.stringContaining("mobilehero1"),
    );
    expect(slides[1]?.querySelectorAll("source")[0]).toHaveAttribute(
      "srcset",
      expect.stringContaining("Hero2"),
    );
    expect(slides[1]?.querySelectorAll("source")[1]).toHaveAttribute(
      "srcset",
      expect.stringContaining("mobilehero2"),
    );
    expect(container.querySelectorAll('img[alt=""]')).toHaveLength(2);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");

    act(() => vi.advanceTimersByTime(HERO_SLIDE_INTERVAL_MS));
    expect(slides[0]).toHaveAttribute("data-active", "false");
    expect(slides[1]).toHaveAttribute("data-active", "true");
    act(() => vi.advanceTimersByTime(HERO_SLIDE_INTERVAL_MS));
    expect(slides[0]).toHaveAttribute("data-active", "true");

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps the first slide stable when reduced motion is requested", () => {
    installReducedMotion(true);
    const { container, unmount } = render(<HeroBackgroundSlideshow />);
    const slides = container.querySelectorAll("picture");

    act(() => vi.advanceTimersByTime(HERO_SLIDE_INTERVAL_MS * 2));
    expect(slides[0]).toHaveAttribute("data-active", "true");
    expect(slides[1]).toHaveAttribute("data-active", "false");
    expect(vi.getTimerCount()).toBe(0);
    unmount();
  });
});
