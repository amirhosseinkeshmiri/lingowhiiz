import { describe, expect, it } from "vitest";
import { z } from "zod";

import { ExternalServiceError, ValidationError } from "./app-error";
import { actionErrorMessage } from "./action-error";

describe("actionErrorMessage", () => {
  it("returns intentional exposed application errors", () => {
    expect(
      actionErrorMessage(new ValidationError("ورودی معتبر نیست."), "fallback"),
    ).toBe("ورودی معتبر نیست.");
  });

  it("hides unexpected and non-exposed details", () => {
    expect(
      actionErrorMessage(
        new Error("relation users does not exist at /internal/path"),
        "عملیات انجام نشد.",
      ),
    ).toBe("عملیات انجام نشد.");
    expect(
      actionErrorMessage(new ExternalServiceError(), "سرویس در دسترس نیست."),
    ).toBe("سرویس در دسترس نیست.");
  });

  it("returns a bounded validation message without echoing input", () => {
    const result = z.string().max(2).safeParse("private-long-input");
    if (result.success) throw new Error("Expected validation failure.");
    const message = actionErrorMessage(result.error, "fallback");
    expect(message).toBe("مقادیر فرم کامل یا معتبر نیستند.");
    expect(message).not.toContain("private-long-input");
  });
});
