import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LanguagesRail, supportedLanguages } from "./languages-rail";

describe("LanguagesRail", () => {
  it("renders the eight static languages as keyboard links to all courses", () => {
    render(<LanguagesRail />);

    expect(
      screen.getByRole("heading", { name: "زبان‌های ما" }),
    ).toBeInTheDocument();
    const languageLinks = screen.getAllByRole("link", {
      name: /مشاهده دوره‌های زبان/,
    });
    expect(languageLinks).toHaveLength(8);
    expect(supportedLanguages).toHaveLength(8);
    expect(
      languageLinks.every((link) => link.getAttribute("href") === "/courses"),
    ).toBe(true);

    const german = screen.getByRole("link", {
      name: "مشاهده دوره‌های زبان آلمانی",
    });
    german.focus();
    expect(german).toHaveFocus();
    expect(within(german).getByAltText("پرچم آلمان")).toBeInTheDocument();
    expect(document.querySelectorAll('[aria-hidden="true"] a')).toHaveLength(8);
  });
});
