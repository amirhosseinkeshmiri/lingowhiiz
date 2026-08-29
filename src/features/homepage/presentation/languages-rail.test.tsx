import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LanguagesRail } from "./languages-rail";

describe("LanguagesRail", () => {
  it("renders only the published language data it receives as keyboard links", () => {
    render(
      <LanguagesRail
        languages={[
          { name: "آلمانی", courseCount: 1 },
          { name: "انگلیسی", courseCount: 3 },
        ]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "زبان‌های ما" }),
    ).toBeInTheDocument();
    const german = screen.getByRole("link", { name: /آلمانی/ });
    expect(decodeURIComponent(german.getAttribute("href") ?? "")).toBe(
      "/courses?q=آلمانی",
    );
    german.focus();
    expect(german).toHaveFocus();
    expect(screen.getByRole("link", { name: /انگلیسی/ })).toHaveTextContent(
      "۳ دورهٔ منتشرشده",
    );
  });

  it("uses a truthful empty state instead of inventing languages", () => {
    render(<LanguagesRail languages={[]} />);
    expect(screen.queryByLabelText("زبان‌های آموزشی")).not.toBeInTheDocument();
    expect(screen.getByText(/انتشار نخستین دورهٔ فعال/)).toBeVisible();
  });
});
