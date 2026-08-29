export const rewardPrizeTypeLabels = {
  DISCOUNT_PERCENT: "تخفیف درصدی",
  DISCOUNT_FIXED: "تخفیف مبلغی",
  FREE_CONSULTATION: "مشاوره رایگان",
  CUSTOM: "جایزه سفارشی",
  NONE: "بدون جایزه",
} as const;

export const rewardFulfillmentLabels = {
  NOT_APPLICABLE: "نیازمند تحویل نیست",
  AWARDED: "جایزه ثبت شده",
  FULFILLED: "تحویل شده",
  CANCELLED: "لغو شده",
} as const;

export function formatRewardDate(value: Date | string) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(value));
}
