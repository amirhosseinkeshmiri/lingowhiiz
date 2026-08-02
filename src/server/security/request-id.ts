import { randomUUID } from "node:crypto";

const requestIdPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;

export function isValidRequestId(value: string): boolean {
  return requestIdPattern.test(value);
}

export function resolveRequestId(
  upstreamValue: string | null | undefined,
): string {
  const candidate = upstreamValue?.trim();
  return candidate !== undefined && isValidRequestId(candidate)
    ? candidate
    : randomUUID();
}
