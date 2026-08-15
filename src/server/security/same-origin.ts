import "server-only";

import { getEnvironment } from "@/config/env";
import { ValidationError } from "@/server/errors/app-error";

type HeaderReader = Pick<Headers, "get">;

export function assertSameOriginHeaders(incoming: HeaderReader) {
  const origin = incoming.get("origin");
  if (!origin) throw new ValidationError("مبدأ درخواست لازم است.");
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    throw new ValidationError("مبدأ درخواست معتبر نیست.");
  }
  if (parsed.origin !== getEnvironment().appUrl.origin)
    throw new ValidationError("مبدأ درخواست معتبر نیست.");
}
