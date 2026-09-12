import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ContactLocations } from "./contact-locations";

const branch = {
  id: "branch-1",
  title: "شعبه مرکزی",
  shortDescription: null,
  address: "نشانی تأییدشده",
  phone: "+982112345678",
  email: "hello@example.com",
  businessHours: null,
  mapUrl: null,
};
describe("ContactLocations", () => {
  it("renders only configured channels with native contact links", () => {
    render(<ContactLocations branches={[branch]} />);
    expect(
      screen.getAllByRole("link", { name: /تماس با شعبه مرکزی/ })[0],
    ).toHaveAttribute("href", "tel:+982112345678");
    expect(
      screen.getAllByRole("link", { name: /ایمیل شعبه مرکزی/ })[0],
    ).toHaveAttribute("href", "mailto:hello@example.com");
    expect(screen.getByText("نشانی تأییدشده")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "مسیریابی" }),
    ).not.toBeInTheDocument();
  });
  it("handles missing branch data without fabricating a channel", () => {
    render(<ContactLocations branches={[]} />);
    expect(
      screen.getByText(/راه تماس مستقیم تأییدشده هنوز منتشر نشده/),
    ).toBeVisible();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
