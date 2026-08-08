"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { getEnvironment } from "@/config/env";
import { requirePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { ValidationError } from "@/server/errors/app-error";
import { normalizeError } from "@/server/errors/normalize-error";
import { resolveRequestId } from "@/server/security/request-id";

import { contactActorLabel } from "../domain/privacy";
import {
  contactAssignmentInputSchema,
  contactNoteInputSchema,
  contactPriorityInputSchema,
  contactStatusInputSchema,
} from "../domain/validation";
import {
  assertContactStatusTransition,
  contactLifecycleTimestamps,
} from "../domain/workflow";

export type ContactActionState = { ok: boolean; message: string };
const initialFailure = (error: unknown): ContactActionState => ({
  ok: false,
  message: normalizeError(error).expose
    ? normalizeError(error).message
    : "انجام عملیات ممکن نشد.",
});

async function actionContext() {
  const actor = await requirePermission("contacts.update");
  const incoming = await headers();
  const origin = incoming.get("origin");
  if (origin && new URL(origin).origin !== getEnvironment().appUrl.origin)
    throw new ValidationError("مبدأ درخواست معتبر نیست.");
  const actorUser = await getPrisma().user.findUniqueOrThrow({
    where: { id: actor.userId },
    select: { phoneNumber: true, profile: { select: { displayName: true } } },
  });
  return {
    actorUserId: actor.userId,
    actorLabel:
      actorUser.profile?.displayName ??
      contactActorLabel(actorUser.phoneNumber),
    requestId: resolveRequestId(incoming.get("x-request-id")),
  };
}

export async function changeContactStatusAction(
  _previous: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  try {
    const input = contactStatusInputSchema.parse(Object.fromEntries(formData));
    const context = await actionContext();
    const now = new Date();
    await getPrisma().$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.contactId}, 0))::text AS lock`;
      const current = await tx.contactSubmission.findUniqueOrThrow({
        where: { id: input.contactId },
        select: { status: true, firstRespondedAt: true },
      });
      assertContactStatusTransition(current.status, input.status);
      await tx.contactSubmission.update({
        where: { id: input.contactId },
        data: {
          status: input.status,
          ...contactLifecycleTimestamps(
            current.status,
            input.status,
            now,
            current.firstRespondedAt,
          ),
        },
      });
      await tx.contactStatusHistory.create({
        data: {
          contactSubmissionId: input.contactId,
          previousStatus: current.status,
          newStatus: input.status,
          actorUserId: context.actorUserId,
          actorLabelSnapshot: context.actorLabel,
          createdAt: now,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: context.actorUserId,
          action: "contact.status_changed",
          entityType: "ContactSubmission",
          entityId: input.contactId,
          requestId: context.requestId,
          metadata: { from: current.status, to: input.status },
        },
      });
    });
    revalidatePath(`/admin/contacts/${input.contactId}`);
    revalidatePath("/admin/contacts");
    revalidatePath("/admin");
    return { ok: true, message: "وضعیت به‌روزرسانی شد." };
  } catch (error) {
    return initialFailure(error);
  }
}

export async function changeContactPriorityAction(
  _previous: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  try {
    const input = contactPriorityInputSchema.parse(
      Object.fromEntries(formData),
    );
    const context = await actionContext();
    await getPrisma().$transaction(async (tx) => {
      const current = await tx.contactSubmission.findUniqueOrThrow({
        where: { id: input.contactId },
        select: { priority: true },
      });
      if (current.priority === input.priority) return;
      await tx.contactSubmission.update({
        where: { id: input.contactId },
        data: { priority: input.priority },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: context.actorUserId,
          action: "contact.priority_changed",
          entityType: "ContactSubmission",
          entityId: input.contactId,
          requestId: context.requestId,
          metadata: { from: current.priority, to: input.priority },
        },
      });
    });
    revalidatePath(`/admin/contacts/${input.contactId}`);
    revalidatePath("/admin/contacts");
    return { ok: true, message: "اولویت به‌روزرسانی شد." };
  } catch (error) {
    return initialFailure(error);
  }
}

export async function assignContactAction(
  _previous: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  try {
    const input = contactAssignmentInputSchema.parse(
      Object.fromEntries(formData),
    );
    const context = await actionContext();
    const now = new Date();
    await getPrisma().$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.contactId}, 0))::text AS lock`;
      const current = await tx.contactSubmission.findUniqueOrThrow({
        where: { id: input.contactId },
        select: {
          assignedToUserId: true,
          assignedToUser: {
            select: {
              phoneNumber: true,
              profile: { select: { displayName: true } },
            },
          },
        },
      });
      if (current.assignedToUserId === input.assignedToUserId) return;
      const next = input.assignedToUserId
        ? await tx.user.findFirst({
            where: {
              id: input.assignedToUserId,
              status: "ACTIVE",
              roles: {
                some: {
                  role: {
                    permissions: {
                      some: { permission: { key: "contacts.update" } },
                    },
                  },
                },
              },
            },
            select: {
              id: true,
              phoneNumber: true,
              profile: { select: { displayName: true } },
            },
          })
        : null;
      if (input.assignedToUserId && !next)
        throw new Error("کارشناس انتخاب‌شده برای این درخواست مجاز نیست.");
      const previousLabel = current.assignedToUser
        ? (current.assignedToUser.profile?.displayName ??
          contactActorLabel(current.assignedToUser.phoneNumber))
        : null;
      const nextLabel = next
        ? (next.profile?.displayName ?? contactActorLabel(next.phoneNumber))
        : null;
      await tx.contactSubmission.update({
        where: { id: input.contactId },
        data: { assignedToUserId: next?.id ?? null },
      });
      await tx.contactAssignmentHistory.create({
        data: {
          contactSubmissionId: input.contactId,
          previousAssigneeUserId: current.assignedToUserId,
          newAssigneeUserId: next?.id ?? null,
          previousAssigneeLabelSnapshot: previousLabel,
          newAssigneeLabelSnapshot: nextLabel,
          actorUserId: context.actorUserId,
          actorLabelSnapshot: context.actorLabel,
          createdAt: now,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: context.actorUserId,
          action: "contact.assignment_changed",
          entityType: "ContactSubmission",
          entityId: input.contactId,
          requestId: context.requestId,
          metadata: {
            fromUserId: current.assignedToUserId,
            toUserId: next?.id ?? null,
          },
        },
      });
    });
    revalidatePath(`/admin/contacts/${input.contactId}`);
    revalidatePath("/admin/contacts");
    revalidatePath("/admin");
    return { ok: true, message: "مسئول درخواست به‌روزرسانی شد." };
  } catch (error) {
    return initialFailure(error);
  }
}

export async function addContactNoteAction(
  _previous: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  try {
    const input = contactNoteInputSchema.parse(Object.fromEntries(formData));
    const context = await actionContext();
    await getPrisma().$transaction(async (tx) => {
      await tx.contactSubmission.findUniqueOrThrow({
        where: { id: input.contactId },
      });
      const note = await tx.contactInternalNote.create({
        data: {
          contactSubmissionId: input.contactId,
          authorUserId: context.actorUserId,
          authorLabelSnapshot: context.actorLabel,
          content: input.content,
        },
        select: { id: true },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: context.actorUserId,
          action: "contact.note_added",
          entityType: "ContactSubmission",
          entityId: input.contactId,
          requestId: context.requestId,
          metadata: { noteId: note.id },
        },
      });
    });
    revalidatePath(`/admin/contacts/${input.contactId}`);
    return { ok: true, message: "یادداشت داخلی ثبت شد." };
  } catch (error) {
    return initialFailure(error);
  }
}
