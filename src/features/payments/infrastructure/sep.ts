import "server-only";

import {
  ExternalServiceError,
  ValidationError,
} from "@/server/errors/app-error";

export const SEP_TOKEN_ENDPOINT = "https://sep.shaparak.ir/onlinepg/onlinepg";
export const SEP_PAYMENT_ENDPOINT =
  "https://sep.shaparak.ir/OnlinePG/SendToken";
export const SEP_VERIFY_ENDPOINT =
  "https://sep.shaparak.ir/verifyTxnRandomSessionkey/ipg/VerifyTransaction";
export const SEP_CALLBACK_PATH = "/api/payments/sep/callback";

export function validateSepPaymentRedirectUrl(value: string) {
  const redirect = new URL(value);
  if (
    redirect.protocol !== "https:" ||
    redirect.origin !== new URL(SEP_PAYMENT_ENDPOINT).origin ||
    redirect.pathname !== new URL(SEP_PAYMENT_ENDPOINT).pathname ||
    !redirect.searchParams.get("token") ||
    redirect.username ||
    redirect.password ||
    redirect.hash
  )
    throw new ExternalServiceError();
  return redirect.toString();
}

export function validateSepCallbackUrl(
  value: string,
  appUrl: URL,
  production: boolean,
) {
  let callback: URL;
  try {
    callback = new URL(value);
  } catch {
    throw new ValidationError("نشانی بازگشت درگاه معتبر نیست.");
  }
  if (
    !["http:", "https:"].includes(callback.protocol) ||
    callback.username ||
    callback.password ||
    callback.search ||
    callback.hash ||
    callback.pathname !== SEP_CALLBACK_PATH
  )
    throw new ValidationError("نشانی بازگشت درگاه معتبر نیست.");
  if (
    callback.origin !== appUrl.origin ||
    (production && callback.protocol !== "https:")
  )
    throw new ValidationError(
      "نشانی بازگشت درگاه با دامنه سامانه سازگار نیست.",
    );
  return callback.toString();
}

export function getSepConfiguration() {
  const terminalId = process.env.SEP_TERMINAL_ID?.trim();
  const callbackValue = process.env.SEP_CALLBACK_URL?.trim();
  if (!terminalId || !callbackValue) throw new ExternalServiceError();
  const appUrl = new URL(process.env.APP_URL ?? "http://localhost:3000");
  return {
    terminalId,
    callbackUrl: validateSepCallbackUrl(
      callbackValue,
      appUrl,
      process.env.NODE_ENV === "production",
    ),
  };
}

async function postJson(url: string, body: object, fetcher: typeof fetch) {
  let response: Response;
  try {
    response = await fetcher(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new ExternalServiceError();
  }
  if (!response.ok) throw new ExternalServiceError();
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    throw new ExternalServiceError();
  }
}

export async function requestSepToken(
  input: { amountRial: bigint; resNum: string; phoneNumber: string },
  fetcher: typeof fetch = fetch,
) {
  const configuration = getSepConfiguration();
  if (
    input.amountRial <= 0n ||
    input.amountRial > BigInt(Number.MAX_SAFE_INTEGER)
  )
    throw new ValidationError("مبلغ قابل پرداخت معتبر نیست.");
  const payload = {
    action: "token",
    TerminalId: configuration.terminalId,
    Amount: Number(input.amountRial),
    ResNum: input.resNum,
    RedirectUrl: configuration.callbackUrl,
    CellNumber: input.phoneNumber,
  };
  const data = await postJson(SEP_TOKEN_ENDPOINT, payload, fetcher);
  const token = typeof data.token === "string" ? data.token.trim() : "";
  if (!token) throw new ExternalServiceError();
  const redirect = new URL(SEP_PAYMENT_ENDPOINT);
  redirect.searchParams.set("token", token);
  return { redirectUrl: validateSepPaymentRedirectUrl(redirect.toString()) };
}

export async function verifySepTransaction(
  refNum: string,
  fetcher: typeof fetch = fetch,
) {
  const configuration = getSepConfiguration();
  const data = await postJson(
    SEP_VERIFY_ENDPOINT,
    { RefNum: refNum, TerminalNumber: configuration.terminalId },
    fetcher,
  );
  return {
    success: Number(data.ResultCode) === 0,
    resultCode:
      typeof data.ResultCode === "number" || typeof data.ResultCode === "string"
        ? String(data.ResultCode)
        : "UNKNOWN",
  };
}
