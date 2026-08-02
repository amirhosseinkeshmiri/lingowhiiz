const connectionStringPattern = /postgres(?:ql)?:\/\/[^\s"']+/gi;

export function redactConnectionStrings(value: string): string {
  return value.replace(connectionStringPattern, "[REDACTED_DATABASE_URL]");
}

export function assertDisposableTestDatabase(databaseUrl: string): URL {
  const parsed = new URL(databaseUrl);
  const databaseName = parsed.pathname.slice(1).toLowerCase();
  const host = parsed.hostname.toLowerCase();
  const localHost =
    host === "127.0.0.1" || host === "localhost" || host === "::1";
  if (!localHost || !/(^|[_-])test([_-]|$)/.test(databaseName)) {
    throw new Error(
      "Refusing database test operation: use a local database whose name contains a distinct test segment.",
    );
  }
  return parsed;
}
