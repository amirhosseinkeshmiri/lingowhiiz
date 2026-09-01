import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CourseEditorClient } from "./course-editor-client";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("../application/actions", () => ({
  saveCourseAction: vi.fn(),
}));

const descriptionDocument = {
  version: 1 as const,
  blocks: [
    {
      id: "description",
      type: "paragraph" as const,
      text: "توضیحات دوره",
      bold: false,
      size: "normal" as const,
    },
  ],
};

const options = {
  categories: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      title: "زبان آلمانی",
      status: "PUBLISHED",
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      title: "زبان انگلیسی",
      status: "DRAFT",
    },
  ],
  media: [
    {
      id: "33333333-3333-4333-8333-333333333333",
      fileName: "book.png",
      altText: "تصویر کتاب",
      status: "READY",
    },
  ],
};

describe("simplified course editor category", () => {
  it("renders database-backed categories and no placement ranges", () => {
    render(<CourseEditorClient canPublish={false} options={options} />);
    const category = screen.getByRole("combobox", {
      name: "دسته‌بندی دوره الزامی",
    });
    expect(category).toHaveValue("");
    expect(screen.getByRole("option", { name: "زبان آلمانی" })).toHaveValue(
      options.categories[0]!.id,
    );
    expect(screen.queryByLabelText(/امتیاز/)).not.toBeInTheDocument();
  });

  it("preselects the existing course category", () => {
    render(
      <CourseEditorClient
        canPublish={false}
        options={options}
        course={{
          id: "44444444-4444-4444-8444-444444444444",
          updatedAt: new Date().toISOString(),
          status: "DRAFT",
          title: "دوره موجود",
          categoryId: options.categories[1]!.id,
          coverMediaId: options.media[0]!.id,
          descriptionDocument,
          priceRial: "12000000",
        }}
      />,
    );
    expect(
      screen.getByRole("combobox", { name: "دسته‌بندی دوره الزامی" }),
    ).toHaveValue(options.categories[1]!.id);
  });

  it("shows category management guidance when none are assignable", () => {
    render(
      <CourseEditorClient
        canPublish={false}
        options={{ ...options, categories: [] }}
      />,
    );
    expect(
      screen.getByText("ابتدا یک دسته‌بندی دوره ایجاد کنید.", {
        exact: false,
      }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "ذخیره" })).toBeDisabled();
    expect(
      screen.getByRole("link", { name: "مدیریت دسته‌بندی‌ها" }),
    ).toHaveAttribute("href", "/admin/course-categories");
  });
});
