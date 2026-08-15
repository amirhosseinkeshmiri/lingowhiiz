import type {
  ContactStatus,
  PlacementAttemptStatus,
  PlacementReviewStatus,
} from "@prisma/client";

export const placementStatusLabels: Record<PlacementAttemptStatus, string> = {
  STARTED: "آغاز شده",
  IN_PROGRESS: "در حال انجام",
  SUBMITTED: "ارسال شده",
  REVIEW_PENDING: "در انتظار بررسی",
  COMPLETED: "تکمیل شده",
  EXPIRED: "منقضی شده",
  ABANDONED: "ناتمام",
};

export const placementReviewLabels: Partial<
  Record<PlacementReviewStatus, string>
> = {
  PENDING: "در صف بررسی تکمیلی",
  IN_REVIEW: "در حال بررسی تکمیلی",
  REVIEWED: "بررسی تکمیلی انجام شده",
  FOLLOW_UP_REQUIRED: "نیازمند پیگیری تکمیلی",
};

export const learnerContactStatusLabels: Record<ContactStatus, string> = {
  NEW: "دریافت شده",
  OPEN: "در حال بررسی",
  IN_PROGRESS: "در حال پیگیری",
  WAITING_FOR_USER: "منتظر اطلاعات تکمیلی",
  RESOLVED: "رسیدگی شده",
  SPAM: "بسته شده",
  ARCHIVED: "بسته شده",
};

export const learnerContactStatusDescriptions: Record<ContactStatus, string> = {
  NEW: "درخواست شما ثبت شده و در صف بررسی است.",
  OPEN: "درخواست شما توسط تیم پشتیبانی در حال بررسی است.",
  IN_PROGRESS: "پیگیری درخواست شما آغاز شده است.",
  WAITING_FOR_USER:
    "برای ادامه رسیدگی ممکن است تیم پشتیبانی با شما تماس بگیرد.",
  RESOLVED: "رسیدگی به این درخواست پایان یافته است.",
  SPAM: "این درخواست بسته شده است.",
  ARCHIVED: "این درخواست بسته و بایگانی شده است.",
};

export const contactMethodLabels = {
  PHONE: "تماس تلفنی",
  SMS: "پیامک",
  EMAIL: "ایمیل",
  NO_PREFERENCE: "بدون ترجیح",
} as const;

export function boundedPage(value: string | undefined, maximum = 1_000) {
  const parsed = Number(value ?? 1);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : 1;
}

export function formatAccountDate(value: Date) {
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(value);
}

export function formatAccountDateTime(value: Date) {
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

export function isResumableAttempt(
  input: {
    status: PlacementAttemptStatus;
    expiresAt: Date | null;
  },
  now = new Date(),
) {
  return (
    (input.status === "STARTED" || input.status === "IN_PROGRESS") &&
    (input.expiresAt === null || input.expiresAt > now)
  );
}
