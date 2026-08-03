import { normalizeIranianMobile } from "../../auth/domain/phone.ts";

export type BootstrapOptions = {
  phoneNumber: string;
  confirm: boolean;
  environment: "development" | "test" | "production";
  confirmHost?: string;
};

export function parseBootstrapArguments(
  arguments_: readonly string[],
  nodeEnvironment = process.env.NODE_ENV,
): BootstrapOptions {
  const values = new Map<string, string>();
  const flags = new Set<string>();
  for (const argument of arguments_) {
    if (!argument.startsWith("--"))
      throw new Error("Only named bootstrap arguments are accepted.");
    const [name, ...rest] = argument.slice(2).split("=");
    if (!name) throw new Error("Invalid bootstrap argument.");
    if (rest.length) values.set(name, rest.join("="));
    else flags.add(name);
  }
  const phoneNumber = normalizeIranianMobile(values.get("phone") ?? "");
  if (!phoneNumber) throw new Error("A valid --phone argument is required.");
  if (!flags.has("confirm")) throw new Error("Explicit --confirm is required.");
  const environmentValue =
    values.get("environment") ?? nodeEnvironment ?? "development";
  if (
    !(["development", "test", "production"] as const).includes(
      environmentValue as BootstrapOptions["environment"],
    )
  )
    throw new Error("The bootstrap environment is invalid.");
  const confirmHost = values.get("confirm-host");
  return {
    phoneNumber,
    confirm: true,
    environment: environmentValue as BootstrapOptions["environment"],
    ...(confirmHost ? { confirmHost } : {}),
  };
}

export function assertBootstrapDatabase(
  databaseUrl: string,
  options: BootstrapOptions,
) {
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL is invalid.");
  }
  if (url.protocol !== "postgresql:")
    throw new Error("Bootstrap requires PostgreSQL.");
  const loopback = ["127.0.0.1", "localhost", "::1"].includes(url.hostname);
  if (options.environment === "production") {
    if (!options.confirmHost || options.confirmHost !== url.hostname)
      throw new Error(
        "Production bootstrap requires --confirm-host matching the database hostname.",
      );
  } else if (!loopback || !/(test|development)/i.test(url.pathname)) {
    throw new Error(
      "Non-production bootstrap is restricted to a loopback test/development database.",
    );
  }
  return { hostname: url.hostname, databaseName: url.pathname.slice(1) };
}

export function maskPhone(phoneNumber: string) {
  return `${phoneNumber.slice(0, 5)}***${phoneNumber.slice(-3)}`;
}
