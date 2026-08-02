import { Prisma } from "@prisma/client";

import {
  AppError,
  DatabaseConflictError,
  DatabaseReferenceError,
  DatabaseUnavailableError,
  NotFoundError,
} from "../errors/app-error";

const unavailableCodes = new Set([
  "P1000",
  "P1001",
  "P1002",
  "P1008",
  "P1011",
  "P1017",
  "P2024",
]);

export function normalizeDatabaseError(error: unknown): AppError {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return new DatabaseConflictError();
    if (error.code === "P2003") return new DatabaseReferenceError();
    if (error.code === "P2025") return new NotFoundError();
    if (unavailableCodes.has(error.code)) return new DatabaseUnavailableError();
  }
  if (error instanceof Prisma.PrismaClientInitializationError)
    return new DatabaseUnavailableError();
  return new AppError(
    "A database operation failed.",
    "INTERNAL_ERROR",
    500,
    false,
  );
}
