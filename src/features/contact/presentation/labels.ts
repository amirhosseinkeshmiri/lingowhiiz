export const contactStatusLabels = {
  NEW: "جدید",
  OPEN: "باز",
  IN_PROGRESS: "در حال پیگیری",
  WAITING_FOR_USER: "منتظر کاربر",
  RESOLVED: "حل‌شده",
  SPAM: "هرزنامه",
  ARCHIVED: "آرشیو",
} as const;

export const contactPriorityLabels = {
  LOW: "کم",
  NORMAL: "عادی",
  HIGH: "زیاد",
  URGENT: "فوری",
} as const;

export const contactMethodLabels = {
  PHONE: "تماس تلفنی",
  SMS: "پیامک",
  EMAIL: "ایمیل",
  NO_PREFERENCE: "بدون ترجیح",
} as const;
