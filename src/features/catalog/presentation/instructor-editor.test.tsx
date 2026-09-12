import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { adminRecoveryKey } from "@/features/admin/domain/recovery-draft";

const mocks = vi.hoisted(() => ({ saveInstructorAction: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock("../application/actions", () => ({
  saveInstructorAction: mocks.saveInstructorAction,
}));

import { InstructorEditor } from "./instructor-editor";

const draftKey = adminRecoveryKey("instructor", "new");

function editor() {
  return render(<InstructorEditor canPublish={false} media={[]} />);
}

describe("InstructorEditor recovery drafts", () => {
  beforeEach(() => {
    sessionStorage.clear();
    mocks.saveInstructorAction.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("persists a create draft and offers it for restoration after remount", async () => {
    vi.useFakeTimers();
    const first = editor();
    fireEvent.input(screen.getByRole("textbox", { name: /نام نمایشی/ }), {
      target: { value: "مدرس آزمایشی" },
    });
    await act(() => vi.advanceTimersByTimeAsync(800));
    expect(sessionStorage.getItem(draftKey)).toContain("مدرس آزمایشی");

    first.unmount();
    editor();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(
      screen.getByText("نسخه ذخیره‌نشده‌ای از تغییرات قبلی پیدا شد."),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "بازیابی تغییرات" }));
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.getByRole("textbox", { name: /نام نمایشی/ })).toHaveValue(
      "مدرس آزمایشی",
    );
  });

  it("clears the create draft only after a successful save", async () => {
    mocks.saveInstructorAction.mockResolvedValue({
      ok: true,
      message: "پروفایل مدرس ذخیره شد.",
    });
    editor();
    fireEvent.input(screen.getByRole("textbox", { name: /نام نمایشی/ }), {
      target: { value: "مدرس ذخیره‌شده" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره پیش‌نویس" }));
    await screen.findByText("پروفایل مدرس ذخیره شد.");
    await waitFor(() => expect(sessionStorage.getItem(draftKey)).toBeNull());
  });

  it("retains the submitted draft and values after a failed save", async () => {
    mocks.saveInstructorAction.mockResolvedValue({
      ok: false,
      message: "ذخیره مدرس انجام نشد.",
    });
    editor();
    const displayName = screen.getByRole("textbox", { name: /نام نمایشی/ });
    fireEvent.input(displayName, { target: { value: "مدرس حفظ‌شده" } });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره پیش‌نویس" }));
    await screen.findByText("ذخیره مدرس انجام نشد.");
    await waitFor(() =>
      expect(sessionStorage.getItem(draftKey)).toContain("مدرس حفظ‌شده"),
    );
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: /نام نمایشی/ })).toHaveValue(
        "مدرس حفظ‌شده",
      ),
    );
  });
});
