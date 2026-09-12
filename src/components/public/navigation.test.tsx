import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/courses";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span aria-label={alt || undefined} />,
}));

import { Navigation } from "./navigation";

describe("mobile public navigation", () => {
  beforeEach(() => {
    pathname = "/courses";
    document.body.style.overflow = "";
  });
  it("keeps the closed overlay hidden and inert", () => {
    render(<Navigation />);
    const trigger = screen.getByRole("button", { name: "باز کردن منو" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    const overlay = document.querySelector(".mobile-menu-layer");
    expect(overlay).toHaveAttribute("aria-hidden", "true");
    expect(overlay).toHaveAttribute("inert");
    expect(screen.queryByRole("dialog", { name: "منوی اصلی" })).toBeNull();
  });
  it("opens accessibly, exposes guest and placement actions, and closes with Escape", () => {
    render(<Navigation />);
    const trigger = screen.getByRole("button", { name: "باز کردن منو" });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAccessibleName("بستن منو");
    expect(trigger.querySelectorAll("i")).toHaveLength(3);
    const dialog = screen.getByRole("dialog", { name: "منوی اصلی" });
    expect(dialog).toBeVisible();
    expect(
      within(dialog).getByRole("link", { name: "دوره‌ها" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "شروع تعیین سطح" }),
    ).toHaveAttribute("href", "/placement-test");
    expect(
      within(screen.getByRole("dialog", { name: "منوی اصلی" })).getByRole(
        "link",
        { name: "ورود" },
      ),
    ).toHaveAttribute("href", "/login");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
  it("closes from the morphing header button and presents an authenticated account block", () => {
    render(
      <Navigation
        accountNavigation={{ href: "/account", label: "سلام سارا 👋" }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "باز کردن منو" }));
    expect(screen.getByText("سارا")).toBeVisible();
    expect(screen.getByRole("link", { name: "مشاهده حساب" })).toHaveAttribute(
      "href",
      "/account",
    );
    fireEvent.click(screen.getByRole("button", { name: "بستن منو" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("starts closing immediately when a navigation link is used", () => {
    render(<Navigation />);
    fireEvent.click(screen.getByRole("button", { name: "باز کردن منو" }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "منوی اصلی" })).getByRole(
        "link",
        { name: "مجله" },
      ),
    );
    expect(
      screen.getByRole("button", { name: "باز کردن منو" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
