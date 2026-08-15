import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

import { AppError } from "./app-error";

export function actionErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ZodError) return "مقادیر فرم کامل یا معتبر نیستند.";
  if (error instanceof AppError) return error.expose ? error.message : fallback;
  if (
    error instanceof Prisma.PrismaClientKnownRequestError ||
    error instanceof Prisma.PrismaClientUnknownRequestError ||
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientValidationError
  )
    return fallback;
  return fallback;
}
