import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ContactForm } from "./contact-form";

const fieldOrder = [
  "fullName",
  "phoneNumber",
  "email",
  "preferredContactMethod",
  "courseId",
  "subject",
  "message",
] as const;

function renderForm() {
  return render(
    <ContactForm
      courses={[{ id: "course-1", title: "دوره انگلیسی" }]}
      defaults={{ fullName: "", phoneNumber: "" }}
      attribution={{ utmSource: "test" }}
    />,
  );
}

describe("ContactForm layout", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps the logical field order inside one row-based grid", () => {
    const { container } = renderForm();
    const grid = container.querySelector(".contact-form-grid");

    expect(grid).not.toBeNull();
    expect(
      Array.from(grid!.querySelectorAll("input, select, textarea")).map(
        (control) => control.getAttribute("name"),
      ),
    ).toEqual(fieldOrder);

    const expectedAreas = {
      fullName: "name",
      phoneNumber: "phone",
      email: "email",
      preferredContactMethod: "contact-method",
      courseId: "course",
      subject: "subject",
      message: "message",
    } as const;

    for (const [name, area] of Object.entries(expectedAreas)) {
      expect(
        grid!.querySelector(`[name="${name}"]`)?.closest(".contact-form-field"),
      ).toHaveClass(`contact-form-field--${area}`);
    }

    expect(grid).toContainElement(
      container.querySelector(".contact-privacy-note"),
    );
    expect(grid).toContainElement(
      container.querySelector(".contact-form-actions"),
    );
  });

  it("keeps helper and error content inside the paired grid items", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: {
            message: "لطفاً خطاها را اصلاح کنید.",
            fieldErrors: {
              phoneNumber: "شماره موبایل معتبر نیست.",
              email: "ایمیل معتبر نیست.",
            },
          },
        }),
      }),
    );
    const { container } = renderForm();

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => {
      expect(screen.getByText("شماره موبایل معتبر نیست.")).toBeInTheDocument();
    });

    const phoneField = container.querySelector(".contact-form-field--phone")!;
    const emailField = container.querySelector(".contact-form-field--email")!;
    expect(
      within(phoneField as HTMLElement).getByRole("textbox"),
    ).toHaveAttribute("aria-invalid", "true");
    expect(
      within(emailField as HTMLElement).getByRole("textbox"),
    ).toHaveAttribute("aria-invalid", "true");
    expect(phoneField).toContainElement(
      screen.getByText(
        "شماره موبایل ایران را با یکی از قالب‌های رایج وارد کنید.",
      ),
    );
    expect(phoneField).toContainElement(
      screen.getByText("شماره موبایل معتبر نیست."),
    );
    expect(emailField).toContainElement(screen.getByText("ایمیل معتبر نیست."));
  });
});
