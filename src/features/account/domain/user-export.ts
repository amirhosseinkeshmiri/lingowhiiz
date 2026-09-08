import type { PlacementApprovalStatus, UserStatus } from "@prisma/client";

import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";

import { getUserDisplayName, type UserIdentityProfile } from "./identity";

export const userExportHeaders = [
  "ردیف",
  "نام",
  "نام خانوادگی",
  "نام و نام خانوادگی",
  "نام نمایشی",
  "شماره تماس",
  "وضعیت حساب",
  "نقش‌ها",
  "تاریخ عضویت",
  "آخرین بروزرسانی پروفایل",
  "آزمون تعیین سطح داده؟",
  "تعداد تلاش‌ها",
  "نام آخرین آزمون",
  "نسخه آزمون",
  "آخرین نمره تعیین سطح",
  "حداکثر نمره",
  "نمره نمایشی",
  "زبان دوره پیشنهادی",
  "دسته‌بندی دوره پیشنهادی",
  "دوره پیشنهادی",
  "وضعیت تعیین سطح",
  "تاریخ آخرین آزمون",
] as const;

export type UserExportSource = {
  phoneNumber: string;
  status: UserStatus;
  createdAt: Date;
  profile: (UserIdentityProfile & { updatedAt: Date }) | null;
  roles: { role: { label: string } }[];
  relevantAttemptCount: number;
  latestAttempt: {
    completedAt: Date | null;
    test: { title: string };
    testVersion: { versionNumber: number };
    result: {
      totalScore: number;
      maximumScore: number;
      finalizedAt: Date;
      suggestedCourse: {
        title: string;
        courseLanguage: { title: string } | null;
        category: { title: string };
      } | null;
    };
    approvalRequest: { status: PlacementApprovalStatus } | null;
  } | null;
};

export type UserExportRow = {
  rowNumber: number;
  firstName: string;
  lastName: string;
  fullName: string;
  displayName: string;
  phoneNumber: string;
  accountStatus: string;
  roles: string;
  joinedAt: Date;
  profileUpdatedAt: Date | null;
  tookPlacementTest: "بله" | "خیر";
  attemptCount: number;
  latestTestTitle: string;
  latestTestVersion: number | null;
  latestScore: number | null;
  maximumScore: number | null;
  displayScore: string;
  suggestedCourseLanguage: string;
  suggestedCourseCategory: string;
  suggestedCourse: string;
  placementStatus: string;
  latestPlacementAt: Date | null;
};

const accountStatusLabels: Record<UserStatus, string> = {
  ACTIVE: "فعال",
  SUSPENDED: "تعلیق‌شده",
  DISABLED: "غیرفعال",
};

const approvalStatusLabels: Record<PlacementApprovalStatus, string> = {
  PENDING_CONFIRMATION: "در انتظار تأیید",
  APPROVED: "تأیید شده",
};

export function safeSpreadsheetText(value: string | null | undefined) {
  const text = value?.trim() ?? "";
  return /^[\u0000-\u0020]*[=+\-@]/u.test(text) ? `'${text}` : text;
}

export function mapUserExportRow(
  source: UserExportSource,
  rowNumber: number,
): UserExportRow {
  const latest = source.latestAttempt;
  const profile = source.profile;
  const firstName = profile?.firstName?.trim() || "ثبت نشده";
  const lastName = profile?.lastName?.trim() || "ثبت نشده";
  const course = latest?.result.suggestedCourse;
  const score = latest?.result.totalScore ?? null;
  const maximumScore = latest?.result.maximumScore ?? null;

  return {
    rowNumber,
    firstName: safeSpreadsheetText(firstName),
    lastName: safeSpreadsheetText(lastName),
    fullName: safeSpreadsheetText(getUserDisplayName(profile)),
    displayName: safeSpreadsheetText(profile?.displayName),
    phoneNumber: formatPhoneForAuthorizedAdmin(source.phoneNumber),
    accountStatus: accountStatusLabels[source.status],
    roles: safeSpreadsheetText(
      source.roles.map(({ role }) => role.label).join("، ") || "ثبت نشده",
    ),
    joinedAt: source.createdAt,
    profileUpdatedAt: profile?.updatedAt ?? null,
    tookPlacementTest: source.relevantAttemptCount > 0 ? "بله" : "خیر",
    attemptCount: source.relevantAttemptCount,
    latestTestTitle: safeSpreadsheetText(latest?.test.title),
    latestTestVersion: latest?.testVersion.versionNumber ?? null,
    latestScore: score,
    maximumScore,
    displayScore:
      score === null
        ? ""
        : maximumScore === null
          ? String(score)
          : `${score} از ${maximumScore}`,
    suggestedCourseLanguage: safeSpreadsheetText(course?.courseLanguage?.title),
    suggestedCourseCategory: safeSpreadsheetText(course?.category.title),
    suggestedCourse: safeSpreadsheetText(course?.title),
    placementStatus: latest
      ? latest.approvalRequest
        ? approvalStatusLabels[latest.approvalRequest.status]
        : "ثبت نشده"
      : "آزمون نداده",
    latestPlacementAt:
      latest?.completedAt ?? latest?.result.finalizedAt ?? null,
  };
}

export function userExportRowValues(row: UserExportRow) {
  return [
    row.rowNumber,
    row.firstName,
    row.lastName,
    row.fullName,
    row.displayName,
    row.phoneNumber,
    row.accountStatus,
    row.roles,
    row.joinedAt,
    row.profileUpdatedAt,
    row.tookPlacementTest,
    row.attemptCount,
    row.latestTestTitle,
    row.latestTestVersion,
    row.latestScore,
    row.maximumScore,
    row.displayScore,
    row.suggestedCourseLanguage,
    row.suggestedCourseCategory,
    row.suggestedCourse,
    row.placementStatus,
    row.latestPlacementAt,
  ];
}
