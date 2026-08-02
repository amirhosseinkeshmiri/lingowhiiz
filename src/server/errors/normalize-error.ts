import { AppError } from "./app-error";

export type PublicError = {
  error: {
    code: string;
    message: string;
    requestId?: string;
  };
};

export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  return new AppError(
    "An internal error occurred.",
    "INTERNAL_ERROR",
    500,
    false,
  );
}

export function toPublicError(error: unknown, requestId?: string): PublicError {
  const normalized = normalizeError(error);

  return {
    error: {
      code: normalized.code,
      message: normalized.expose
        ? normalized.message
        : "An internal error occurred.",
      ...(requestId === undefined ? {} : { requestId }),
    },
  };
}
