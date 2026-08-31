import type { NextRequest } from "next/server";

import { getUserDisplayName } from "@/features/account/domain/identity";
import { requirePermission } from "@/features/authorization/application/guards";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import {
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import { rowsToCsv } from "@/features/contact/domain/csv";
import { contactFilterSchema } from "@/features/contact/domain/filters";
import {
  CONTACT_EXPORT_LIMIT,
  getContactExportRows,
} from "@/features/contact/infrastructure/queries";
import {
  contactMethodLabels,
  contactPriorityLabels,
  contactStatusLabels,
} from "@/features/contact/presentation/labels";
import { getPrisma } from "@/server/database/prisma";

export async function GET(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    const actor = await requirePermission("contacts.export");
    const filters = contactFilterSchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    const rows = await getContactExportRows(filters);
    const csv = rowsToCsv([
      [
        "شناسه",
        "زمان ثبت",
        "نام",
        "موبایل",
        "ایمیل",
        "موضوع",
        "وضعیت",
        "اولویت",
        "مسئول",
        "دوره",
        "روش تماس",
      ],
      ...rows.map((item) => [
        item.id,
        item.submittedAt.toISOString(),
        item.fullName,
        formatPhoneForAuthorizedAdmin(item.normalizedPhoneNumber),
        item.normalizedEmail ?? "",
        item.subject,
        contactStatusLabels[item.status],
        contactPriorityLabels[item.priority],
        item.assignedToUser
          ? getUserDisplayName(
              item.assignedToUser.profile,
              formatPhoneForAuthorizedAdmin(item.assignedToUser.phoneNumber),
            )
          : "",
        item.courseTitleSnapshot ?? "",
        contactMethodLabels[item.preferredContactMethod],
      ]),
    ]);
    await getPrisma().auditLog.create({
      data: {
        actorUserId: actor.userId,
        action: "contact.export_requested",
        entityType: "ContactSubmission",
        requestId,
        metadata: {
          rowCount: rows.length,
          rowLimit: CONTACT_EXPORT_LIMIT,
          filters: {
            status: filters.status,
            priority: filters.priority,
            hasSearch: Boolean(filters.q),
            hasDateRange: Boolean(filters.from || filters.to),
          },
        },
      },
    });
    const headers = new Headers(privateHeaders);
    headers.set("x-request-id", requestId);
    headers.set("content-type", "text/csv; charset=utf-8");
    headers.set(
      "content-disposition",
      'attachment; filename="lingowhiiz-contact-submissions.csv"',
    );
    return new Response(csv, { headers });
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
