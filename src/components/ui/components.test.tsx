import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Alert, Button, Checkbox, Input, RadioGroup, Textarea } from "./index";

describe("Button", () => {
  it("supports variants and activation", () => {
    const onClick = vi.fn();
    render(
      <Button variant="secondary" onClick={onClick}>
        نمونه
      </Button>,
    );
    const button = screen.getByRole("button", { name: "نمونه" });
    expect(button).toHaveClass("ui-button--secondary");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("prevents activation when disabled", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        غیرفعال
      </Button>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("exposes an accessible loading state and retains its label", () => {
    render(<Button loading>ذخیره</Button>);
    const button = screen.getByRole("button", { name: /ذخیره/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("در حال پردازش");
  });
});

describe("form controls", () => {
  it("associates the visible label, description, and error with an input", () => {
    render(<Input label="ایمیل" description="توضیح" error="نامعتبر است" />);
    const input = screen.getByRole("textbox", { name: "ایمیل" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    const ids = input.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(ids).toHaveLength(2);
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual([
      "توضیح",
      "نامعتبر است",
    ]);
  });

  it("uses native checked behavior for checkbox and radio controls", () => {
    render(
      <>
        <Checkbox label="انتخاب" />
        <RadioGroup
          legend="تراکم"
          name="density"
          options={[
            { value: "a", label: "راحت" },
            { value: "b", label: "فشرده" },
          ]}
        />
      </>,
    );
    const checkbox = screen.getByRole("checkbox", { name: "انتخاب" });
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    const radio = screen.getByRole("radio", { name: "فشرده" });
    fireEvent.click(radio);
    expect(radio).toBeChecked();
  });

  it("preserves edited textarea content across parent rerenders", () => {
    const { rerender } = render(
      <Textarea label="دستاوردها" defaultValue="مقدار قدیمی" />,
    );
    const textarea = screen.getByRole("textbox", { name: "دستاوردها" });
    fireEvent.change(textarea, { target: { value: "مقدار جدید" } });
    rerender(<Textarea label="دستاوردها" defaultValue="مقدار قدیمی" />);
    expect(textarea).toHaveValue("مقدار جدید");
  });

  it("adopts content restored directly into the form DOM", () => {
    render(
      <form aria-label="فرم دوره">
        <Textarea label="توضیحات کامل" defaultValue="" />
      </form>,
    );
    const textarea = screen.getByRole("textbox", {
      name: "توضیحات کامل",
    }) as HTMLTextAreaElement;
    textarea.value = "نسخه بازیابی‌شده از مرورگر";
    screen
      .getByRole("form", { name: "فرم دوره" })
      .dispatchEvent(new Event("input", { bubbles: true }));
    expect(textarea).toHaveValue("نسخه بازیابی‌شده از مرورگر");
  });
});

describe("Alert", () => {
  it("uses assertive semantics only for errors", () => {
    const { rerender } = render(<Alert title="اطلاعات" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    rerender(<Alert status="error" title="خطا" />);
    expect(screen.getByRole("alert")).toHaveTextContent("خطا");
  });
});
