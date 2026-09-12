import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "@/server/errors/app-error";

const mocks = vi.hoisted(() => ({
  getPrisma: vi.fn(),
  revalidatePath: vi.fn(),
  requirePermission: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ origin: "http://localhost:3000" })),
}));
vi.mock("@/features/authorization/application/guards", () => ({
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/server/database/prisma", () => ({ getPrisma: mocks.getPrisma }));
vi.mock("@/server/security/same-origin", () => ({
  assertSameOriginHeaders: vi.fn(),
}));

import { changeApprovedCourseAction } from "./actions";

const requestId = "11111111-1111-4111-8111-111111111111";
const courseId = "22222222-2222-4222-8222-222222222222";
const suggestedCourseId = "33333333-3333-4333-8333-333333333333";

function form() {
  const data = new FormData();
  data.set("requestId", requestId);
  data.set("approvedCourseId", courseId);
  data.set("confirmOverride", "on");
  return data;
}

function transaction(blockingAttempt: { id: string; status: string } | null) {
  const tx = {
    $executeRaw: vi.fn(),
    placementApprovalRequest: {
      findUniqueOrThrow: vi.fn(async () => ({
        id: requestId,
        userId: "user-id",
        status: "APPROVED",
        suggestedCourseId,
        approvedCourseId: "44444444-4444-4444-8444-444444444444",
        placementAttemptId: "attempt-id",
        paymentOrder: {
          id: "order-id",
          status: "PENDING",
          discountCode: null,
        },
      })),
      update: vi.fn(async () => ({})),
    },
    paymentAttempt: {
      findFirst: vi.fn(async () => blockingAttempt),
    },
    course: {
      findFirst: vi.fn(async () => ({ id: courseId, priceRial: 8_000_000n })),
    },
    paymentOrder: { update: vi.fn(async () => ({})) },
    auditLog: { create: vi.fn(async () => ({})) },
  };
  mocks.getPrisma.mockReturnValue({
    $transaction: vi.fn(async (callback) => callback(tx)),
  });
  return tx;
}

describe("changing an approved placement course", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requirePermission.mockResolvedValue({ userId: "admin-id" });
  });

  it("atomically updates the approval and order course and price", async () => {
    const tx = transaction(null);
    const state = await changeApprovedCourseAction(
      { ok: false, message: "" },
      form(),
    );

    expect(state).toEqual({
      ok: true,
      message: "دوره نهایی و مبلغ سفارش به‌روز شد.",
    });
    expect(tx.placementApprovalRequest.update).toHaveBeenCalledWith({
      where: { id: requestId },
      data: { approvedCourseId: courseId },
    });
    expect(tx.paymentOrder.update).toHaveBeenCalledWith({
      where: { id: "order-id" },
      data: {
        courseId,
        originalAmountRial: 8_000_000n,
        discountAmountRial: 0n,
        payableAmountRial: 8_000_000n,
        discountCodeId: null,
        discountCodeSnapshot: null,
      },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      `/account/course-payment/${requestId}`,
    );
    expect(tx.paymentAttempt.findFirst).toHaveBeenCalledWith({
      where: {
        orderId: "order-id",
        OR: [
          { status: "VERIFIED" },
          {
            status: { in: ["CREATED", "REDIRECT_READY"] },
            createdAt: { gt: expect.any(Date) },
          },
        ],
      },
      select: { id: true, status: true },
    });
  });

  it.each(["CREATED", "REDIRECT_READY", "VERIFIED"])(
    "returns an actionable conflict for a %s attempt",
    async (status) => {
      const tx = transaction({ id: "payment-attempt", status });
      const state = await changeApprovedCourseAction(
        { ok: false, message: "" },
        form(),
      );
      expect(state.ok).toBe(false);
      expect(state.message).toMatch(/پرداخت/);
      expect(tx.placementApprovalRequest.update).not.toHaveBeenCalled();
      expect(tx.paymentOrder.update).not.toHaveBeenCalled();
    },
  );

  it("returns an actionable conflict instead of throwing into an error boundary", async () => {
    mocks.getPrisma.mockReturnValue({
      $transaction: vi.fn(async () => {
        throw new ConflictError("سفارش پرداخت‌شده قابل تغییر نیست.");
      }),
    });
    await expect(
      changeApprovedCourseAction({ ok: false, message: "" }, form()),
    ).resolves.toEqual({
      ok: false,
      message: "سفارش پرداخت‌شده قابل تغییر نیست.",
    });
  });
});
