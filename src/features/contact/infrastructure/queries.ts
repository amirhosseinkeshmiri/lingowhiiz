import "server-only";

import type { Prisma } from "@prisma/client";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { getPrisma } from "@/server/database/prisma";

export function getPublishedContactBranches() {
  return getPrisma().branch.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { title: "asc" },
    take: 20,
    select: {
      id: true,
      title: true,
      shortDescription: true,
      address: true,
      phone: true,
      email: true,
      businessHours: true,
      mapUrl: true,
    },
  });
}

import type { ContactFilters } from "../domain/filters";
import { maskContactPhone } from "../domain/privacy";

export const CONTACT_PAGE_SIZE = 20;
export const CONTACT_EXPORT_LIMIT = 1_000;

function dayAfter(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date;
}

export function contactWhere(
  filters: ContactFilters,
): Prisma.ContactSubmissionWhereInput {
  const idSearch = /^[0-9a-f-]{36}$/i.test(filters.q) ? filters.q : undefined;
  return {
    ...(filters.q
      ? {
          OR: [
            ...(idSearch ? [{ id: idSearch }] : []),
            { fullName: { contains: filters.q, mode: "insensitive" as const } },
            { normalizedPhoneNumber: { contains: filters.q } },
            {
              normalizedEmail: {
                contains: filters.q,
                mode: "insensitive" as const,
              },
            },
            { subject: { contains: filters.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(filters.status !== "ALL" ? { status: filters.status } : {}),
    ...(filters.priority !== "ALL" ? { priority: filters.priority } : {}),
    ...(filters.assignedTo === "UNASSIGNED"
      ? { assignedToUserId: null }
      : filters.assignedTo
        ? { assignedToUserId: filters.assignedTo }
        : {}),
    ...(filters.courseId ? { courseId: filters.courseId } : {}),
    ...(filters.method ? { preferredContactMethod: filters.method } : {}),
    ...(filters.identity === "AUTHENTICATED"
      ? { userId: { not: null } }
      : filters.identity === "GUEST"
        ? { userId: null }
        : {}),
    ...(filters.from || filters.to
      ? {
          submittedAt: {
            ...(filters.from
              ? { gte: new Date(`${filters.from}T00:00:00.000Z`) }
              : {}),
            ...(filters.to ? { lt: dayAfter(filters.to) } : {}),
          },
        }
      : {}),
  };
}

export async function getAdminContacts(filters: ContactFilters) {
  const prisma = getPrisma();
  const where = contactWhere(filters);
  const orderBy: Prisma.ContactSubmissionOrderByWithRelationInput[] =
    filters.sort === "priority"
      ? [{ priority: "desc" }, { submittedAt: "desc" }]
      : [{ submittedAt: filters.sort === "oldest" ? "asc" : "desc" }];
  const [items, total, assignees, courses] = await Promise.all([
    prisma.contactSubmission.findMany({
      where,
      orderBy,
      skip: (filters.page - 1) * CONTACT_PAGE_SIZE,
      take: CONTACT_PAGE_SIZE,
      select: {
        id: true,
        fullName: true,
        normalizedPhoneNumber: true,
        subject: true,
        status: true,
        priority: true,
        preferredContactMethod: true,
        courseTitleSnapshot: true,
        submittedAt: true,
        userId: true,
        assignedToUser: {
          select: {
            phoneNumber: true,
            profile: {
              select: { firstName: true, lastName: true, displayName: true },
            },
          },
        },
      },
    }),
    prisma.contactSubmission.count({ where }),
    getEligibleContactAssignees(),
    prisma.course.findMany({
      where: { contactSubmissions: { some: {} } },
      orderBy: { title: "asc" },
      select: { id: true, title: true, status: true },
      take: 200,
    }),
  ]);
  return {
    items: items.map((item) => ({
      ...item,
      operationalPhone: formatPhoneForAuthorizedAdmin(
        item.normalizedPhoneNumber,
      ),
      assignedToLabel:
        (item.assignedToUser
          ? getUserDisplayName(item.assignedToUser.profile, "")
          : null) ||
        (item.assignedToUser
          ? maskContactPhone(item.assignedToUser.phoneNumber)
          : null),
    })),
    total,
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(total / CONTACT_PAGE_SIZE)),
    assignees,
    courses,
  };
}

export async function getEligibleContactAssignees() {
  const users = await getPrisma().user.findMany({
    where: {
      status: "ACTIVE",
      roles: {
        some: {
          role: {
            permissions: { some: { permission: { key: "contacts.update" } } },
          },
        },
      },
    },
    orderBy: { phoneNumber: "asc" },
    select: {
      id: true,
      phoneNumber: true,
      profile: {
        select: { firstName: true, lastName: true, displayName: true },
      },
    },
    take: 200,
  });
  return users.map((user) => ({
    id: user.id,
    label:
      getUserDisplayName(user.profile, "") ||
      maskContactPhone(user.phoneNumber),
  }));
}

export async function getAdminContactDetail(id: string) {
  return getPrisma().contactSubmission.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, status: true, createdAt: true } },
      course: { select: { id: true, title: true, slug: true, status: true } },
      assignedToUser: {
        select: {
          id: true,
          phoneNumber: true,
          profile: {
            select: { firstName: true, lastName: true, displayName: true },
          },
        },
      },
      internalNotes: { orderBy: { createdAt: "asc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
      assignmentHistory: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function getPublishedContactCourses() {
  return getPrisma().course.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { title: "asc" },
    select: { id: true, title: true },
    take: 200,
  });
}

export async function getContactExportRows(filters: ContactFilters) {
  return getPrisma().contactSubmission.findMany({
    where: contactWhere(filters),
    orderBy: { submittedAt: "desc" },
    take: CONTACT_EXPORT_LIMIT,
    select: {
      id: true,
      submittedAt: true,
      fullName: true,
      normalizedPhoneNumber: true,
      normalizedEmail: true,
      subject: true,
      status: true,
      priority: true,
      preferredContactMethod: true,
      courseTitleSnapshot: true,
      assignedToUser: {
        select: {
          phoneNumber: true,
          profile: {
            select: { firstName: true, lastName: true, displayName: true },
          },
        },
      },
    },
  });
}
