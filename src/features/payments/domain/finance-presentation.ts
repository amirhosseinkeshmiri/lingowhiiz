import type { PaymentAttemptStatus } from "@prisma/client";

export const attemptStatusLabels: Record<PaymentAttemptStatus, string> = {
  CREATED: "ایجاد شده",
  REDIRECT_READY: "آماده انتقال به درگاه",
  CANCELED: "لغوشده",
  FAILED: "ناموفق",
  VERIFIED: "تأییدشده",
};

export function formatFinanceDate(value: Date | string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(value));
}

export function formatRialValue(value: bigint) {
  return `${new Intl.NumberFormat("fa-IR").format(value)} ریال`;
}
