export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "PERMISSION_DENIED"
  | "INVALID_BOOTSTRAP_REQUEST"
  | "BOOTSTRAP_USER_NOT_FOUND"
  | "BOOTSTRAP_ROLE_NOT_FOUND"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "EXTERNAL_SERVICE_ERROR"
  | "DATABASE_CONFLICT"
  | "DATABASE_REFERENCE_ERROR"
  | "DATABASE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly expose: boolean;

  constructor(
    message: string,
    code: ErrorCode,
    statusCode: number,
    expose = true,
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.statusCode = statusCode;
    this.expose = expose;
  }
}

export class ValidationError extends AppError {
  constructor(message = "The request is invalid.") {
    super(message, "VALIDATION_ERROR", 400);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication is required.") {
    super(message, "UNAUTHORIZED", 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Access is forbidden.") {
    super(message, "FORBIDDEN", 403);
  }
}

export class PermissionDeniedError extends AppError {
  constructor() {
    super("شما اجازه انجام این عملیات را ندارید.", "PERMISSION_DENIED", 403);
  }
}

export class BootstrapError extends AppError {
  constructor(
    message: string,
    code:
      | "INVALID_BOOTSTRAP_REQUEST"
      | "BOOTSTRAP_USER_NOT_FOUND"
      | "BOOTSTRAP_ROLE_NOT_FOUND",
  ) {
    super(message, code, 400);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "The requested resource was not found.") {
    super(message, "NOT_FOUND", 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = "The request conflicts with current state.") {
    super(message, "CONFLICT", 409);
  }
}

export class RateLimitError extends AppError {
  readonly retryAfterSeconds: number | undefined;
  constructor(message = "Too many requests.", retryAfterSeconds?: number) {
    super(message, "RATE_LIMITED", 429);
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class ExternalServiceError extends AppError {
  constructor() {
    super("An external service failed.", "EXTERNAL_SERVICE_ERROR", 502, false);
  }
}

export class DatabaseConflictError extends AppError {
  constructor() {
    super(
      "The database operation conflicts with existing data.",
      "DATABASE_CONFLICT",
      409,
    );
  }
}

export class DatabaseReferenceError extends AppError {
  constructor() {
    super(
      "The database operation violates a required reference.",
      "DATABASE_REFERENCE_ERROR",
      409,
    );
  }
}

export class DatabaseUnavailableError extends AppError {
  constructor() {
    super(
      "The database is temporarily unavailable.",
      "DATABASE_UNAVAILABLE",
      503,
      false,
    );
  }
}
