export const PAYMENT_ATTEMPT_ACTIVE_WINDOW_MS = 15 * 60_000;

export function paymentAttemptActiveAfter(now = new Date()) {
  return new Date(now.getTime() - PAYMENT_ATTEMPT_ACTIVE_WINDOW_MS);
}
