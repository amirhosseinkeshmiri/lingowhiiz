export function safeReturnPath(
  value: string | null | undefined,
  fallback = "/account",
): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n]/.test(value)
  )
    return fallback;
  try {
    const parsed = new URL(value, "https://lingowhiiz.invalid");
    return parsed.origin === "https://lingowhiiz.invalid"
      ? `${parsed.pathname}${parsed.search}${parsed.hash}`
      : fallback;
  } catch {
    return fallback;
  }
}
