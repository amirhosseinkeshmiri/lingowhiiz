import type { PublicationStatus } from "@prisma/client";

export const publicationStatusLabels: Record<PublicationStatus, string> = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشرشده",
  ARCHIVED: "آرشیو",
};

export function formatContentDate(value: Date) {
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(value);
}
