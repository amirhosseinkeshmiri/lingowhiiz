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
  it("opens accessibly, exposes guest and placement actions, and closes with Escape", () => {
    render(<Navigation />);
    const trigger = screen.getByRole("button", { name: "باز کردن منو" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "منوی اصلی" })).toBeVisible();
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
  });
  it("closes from the backdrop and presents an authenticated account block", () => {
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
    fireEvent.click(screen.getAllByRole("button", { name: "بستن منو" })[0]!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
