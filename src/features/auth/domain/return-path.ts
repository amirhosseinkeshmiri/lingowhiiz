export function safeReturnPath(
  value: string | null | undefined,
  fallback = "/account",
): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value) ||
    /%(?:0[0-9a-f]|1[0-9a-f]|25|2f|5c|7f)/i.test(value)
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

export function authenticatedLoginDestination(
  returnTo: string | null | undefined,
) {
  const destination = safeReturnPath(returnTo);
  return destination === "/login" || destination.startsWith("/login?")
    ? "/account"
    : destination;
}
