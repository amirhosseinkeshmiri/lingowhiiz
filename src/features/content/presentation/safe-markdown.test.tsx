import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SafeMarkdown, safeContentUrl } from "./safe-markdown";

describe("SafeMarkdown", () => {
  it("renders supported structure without interpreting stored HTML", () => {
    const { container } = render(
      <SafeMarkdown
        source={"## عنوان\n\n<script>alert(1)</script>\n\n- مورد\n- **مهم**"}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "عنوان" }),
    ).toBeInTheDocument();
    expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
  });

  it("drops unsafe URLs and preserves safe links", () => {
    render(
      <SafeMarkdown
        source={"[خطر](javascript:alert(1)) [امن](https://example.com)"}
      />,
    );
    expect(screen.getByText("خطر").closest("a")).toBeNull();
    expect(screen.getByRole("link", { name: "امن" })).toHaveAttribute(
      "href",
      "https://example.com",
    );
    expect(safeContentUrl("data:text/html,bad")).toBeNull();
  });

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    " java\nscript:alert(1)",
    "//evil.example/path",
    "\\\\evil.example\\path",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
  ])("rejects adversarial URL %s", (value) => {
    expect(safeContentUrl(value)).toBeNull();
  });

  it("keeps intentional local, mail, and telephone links", () => {
    expect(safeContentUrl("/contact?from=blog")).toBe("/contact?from=blog");
    expect(safeContentUrl("mailto:hello@example.com")).toBe(
      "mailto:hello@example.com",
    );
    expect(safeContentUrl("tel:+989121234567")).toBe("tel:+989121234567");
  });

  it("never creates iframe, object, embed, svg, or event attributes", () => {
    const { container } = render(
      <SafeMarkdown
        source={
          "<iframe src=x></iframe> <svg onload=alert(1)>x</svg> <img onerror=alert(1)>"
        }
      />,
    );
    for (const tag of ["iframe", "object", "embed", "svg", "img"])
      expect(container.querySelector(tag)).toBeNull();
  });

  it("keeps malformed and encoded HTML payloads inert", () => {
    const { container } = render(
      <SafeMarkdown
        source={
          "<IMG SRC=x onerror=alert(1)> &lt;script&gt;alert(1)&lt;/script&gt; [bad](JaVaScRiPt:alert(1))"
        }
      />,
    );
    expect(container.querySelector("img, script")).toBeNull();
    expect(screen.getByText("bad").closest("a")).toBeNull();
  });
});
