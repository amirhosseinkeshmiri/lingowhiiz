import { describe, expect, it } from "vitest";

import { ValidationError } from "./app-error";
import { normalizeError, toPublicError } from "./normalize-error";

describe("error normalization", () => {
  it("preserves safe application errors", () => {
    expect(
      toPublicError(new ValidationError("Invalid field."), "request-123"),
    ).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid field.",
        requestId: "request-123",
      },
    });
  });

  it("hides unexpected error details", () => {
    const normalized = normalizeError(new Error("database password leaked"));
    const publicError = toPublicError(normalized);

    expect(publicError.error).toEqual({
      code: "INTERNAL_ERROR",
      message: "An internal error occurred.",
    });
  });
});
