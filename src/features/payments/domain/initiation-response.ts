type InitiationPayload = {
  redirectUrl?: unknown;
  receiptUrl?: unknown;
  message?: unknown;
};

const statusMessages: Record<number, string> = {
  401: "نشست شما منقضی شده است. دوباره وارد شوید.",
  403: "اجازه پرداخت این سفارش را ندارید.",
  404: "سفارش پرداخت پیدا نشد.",
  429: "درخواست‌های زیادی ارسال شده است. کمی بعد دوباره تلاش کنید.",
  500: "سرویس پرداخت موقتاً در دسترس نیست. دوباره تلاش کنید.",
  502: "ارتباط با درگاه پرداخت برقرار نشد. کمی بعد دوباره تلاش کنید.",
  503: "سرویس پرداخت موقتاً در دسترس نیست. دوباره تلاش کنید.",
};

function objectPayload(value: unknown): InitiationPayload | null {
  return value !== null && typeof value === "object"
    ? (value as InitiationPayload)
    : null;
}

function invalidResponseMessage(response: Response) {
  const contentType =
    response.headers.get("content-type")?.split(";")[0]?.trim() || "نوع نامشخص";
  return `پاسخ نامعتبر از سرویس پرداخت دریافت شد (کد ${response.status}، ${contentType}). دوباره تلاش کنید.`;
}

function reportInvalidResponse(response: Response, appOrigin: string) {
  let responseOrigin = appOrigin;
  try {
    if (response.url) responseOrigin = new URL(response.url).origin;
  } catch {
    // Retain the known application origin when the browser supplies no valid URL.
  }
  console.error("payment_initiation_invalid_response", {
    route: "/api/payments/sep/initiate",
    status: response.status,
    contentType: response.headers.get("content-type") ?? "unknown",
    responseOrigin,
    requestId: response.headers.get("x-request-id") ?? "unknown",
  });
}

function validateDestination(payload: InitiationPayload, appOrigin: string) {
  if (typeof payload.redirectUrl === "string") {
    const redirect = new URL(payload.redirectUrl);
    if (
      redirect.protocol !== "https:" ||
      redirect.origin !== "https://sep.shaparak.ir" ||
      redirect.pathname !== "/OnlinePG/SendToken" ||
      !redirect.searchParams.get("token") ||
      redirect.username ||
      redirect.password ||
      redirect.hash
    )
      throw new Error("نشانی درگاه پرداخت معتبر نیست.");
    return redirect.toString();
  }
  if (typeof payload.receiptUrl === "string") {
    const receipt = new URL(payload.receiptUrl, appOrigin);
    if (
      !payload.receiptUrl.startsWith("/") ||
      payload.receiptUrl.startsWith("//") ||
      receipt.origin !== appOrigin ||
      !/^\/account\/course-payment\/[^/]+\/receipt$/.test(receipt.pathname) ||
      receipt.search ||
      receipt.hash
    )
      throw new Error("نشانی رسید پرداخت معتبر نیست.");
    return `${receipt.pathname}`;
  }
  throw new Error("پاسخ درگاه پرداخت کامل نیست.");
}

export async function parsePaymentInitiationResponse(
  response: Response,
  appOrigin: string,
) {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    reportInvalidResponse(response, appOrigin);
    throw new Error(invalidResponseMessage(response));
  }

  let payload: InitiationPayload | null = null;
  try {
    payload = objectPayload(JSON.parse(await response.text()));
  } catch {
    reportInvalidResponse(response, appOrigin);
    throw new Error(invalidResponseMessage(response));
  }
  if (!payload) {
    reportInvalidResponse(response, appOrigin);
    throw new Error(invalidResponseMessage(response));
  }
  if (!response.ok) {
    const safeServerMessage =
      typeof payload.message === "string" && payload.message.trim()
        ? payload.message
        : null;
    throw new Error(
      statusMessages[response.status] ??
        safeServerMessage ??
        "اتصال به درگاه پرداخت انجام نشد.",
    );
  }
  return validateDestination(payload, appOrigin);
}
