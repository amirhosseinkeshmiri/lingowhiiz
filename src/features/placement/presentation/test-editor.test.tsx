import type { ComponentProps } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("../application/actions", () => ({
  savePlacementTestAction: vi.fn(),
}));

import { PlacementTestEditor } from "./test-editor";

const availableCourses = [
  { id: "course-one", title: "دوره نخست", slug: "course-one" },
  { id: "course-two", title: "دوره دوم", slug: "course-two" },
];

function existingTest({ unavailable = false } = {}) {
  const courseId = unavailable ? "course-unavailable" : "course-one";
  return {
    id: "test-one",
    title: "آزمون نمونه",
    status: "DRAFT",
    scoringMode: "NORMALIZED_CORRECT_COUNT",
    maximumScore: 100,
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    courses: [
      {
        id: "range-one",
        placementTestId: "test-one",
        courseId,
        scoreMin: 0,
        scoreMax: 100,
        sortOrder: 0,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        course: {
          id: courseId,
          title: unavailable ? "دوره منتشرنشده" : "دوره نخست",
          slug: unavailable ? "unavailable" : "course-one",
          status: unavailable ? "ARCHIVED" : "PUBLISHED",
        },
      },
    ],
    questions: [],
    _count: { questions: 0, attempts: 0 },
  } as unknown as NonNullable<
    ComponentProps<typeof PlacementTestEditor>["test"]
  >;
}

function renderEditor(
  test: ComponentProps<typeof PlacementTestEditor>["test"] = null,
  canPublish = false,
) {
  return render(
    <PlacementTestEditor
      test={test}
      courses={availableCourses}
      canPublish={canPublish}
    />,
  );
}

describe("PlacementTestEditor course ranges", () => {
  it("renders an empty draft, then safely adds and selects a course", () => {
    renderEditor();

    expect(
      screen.queryByRole("group", { name: "دوره 1" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "افزودن دوره" }));
    const selector = screen.getByRole("combobox", { name: "دوره" });
    expect(selector).toHaveValue("");

    fireEvent.change(selector, { target: { value: "course-one" } });
    expect(selector).toHaveValue("course-one");
    expect(screen.getByLabelText("از امتیاز")).toHaveValue(0);
    expect(screen.getByLabelText("تا امتیاز")).toHaveValue(0);
  });

  it("initializes persisted ranges directly from the association", () => {
    renderEditor(existingTest());

    expect(screen.getByRole("combobox", { name: "دوره" })).toHaveValue(
      "course-one",
    );
    expect(screen.getByLabelText("از امتیاز")).toHaveValue(0);
    expect(screen.getByLabelText("تا امتیاز")).toHaveValue(100);
  });

  it("keeps an unavailable associated course visible without crashing", () => {
    renderEditor(existingTest({ unavailable: true }));

    const selector = screen.getByRole("combobox", { name: "دوره" });
    expect(selector).toHaveValue("course-unavailable");
    expect(
      screen.getByRole("option", {
        name: "دوره منتشرنشده (دیگر قابل انتخاب نیست)",
      }),
    ).toBeDisabled();
  });

  it("removes and permits re-adding a course", () => {
    renderEditor(existingTest());

    fireEvent.click(screen.getByRole("button", { name: "حذف دوره" }));
    expect(
      screen.queryByRole("combobox", { name: "دوره" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "افزودن دوره" }));
    const selector = screen.getByRole("combobox", { name: "دوره" });
    fireEvent.change(selector, { target: { value: "course-one" } });
    expect(selector).toHaveValue("course-one");
  });

  it("shows an enabled publish action to an authorized administrator", () => {
    renderEditor(existingTest(), true);

    expect(
      screen.getByRole("button", { name: "ذخیره پیش‌نویس" }),
    ).toBeEnabled();
    expect(screen.getByRole("button", { name: "انتشار آزمون" })).toBeEnabled();
  });

  it("does not expose the publish action without publish permission", () => {
    renderEditor(existingTest());

    expect(
      screen.queryByRole("button", { name: "انتشار آزمون" }),
    ).not.toBeInTheDocument();
  });
});
