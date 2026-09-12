import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ExternalServiceError,
  ForbiddenError,
  UnauthorizedError,
} from "@/server/errors/app-error";

const mocks = vi.hoisted(() => ({
  requireApiUser: vi.fn(),
  consume: vi.fn(),
  getOwnedPaymentOrder: vi.fn(),
  finalizeFreeOrder: vi.fn(),
  requestSepToken: vi.fn(),
  getPrisma: vi.fn(),
  log: vi.fn(),
}));

vi.mock("@/features/auth/application/session", () => ({
  requireApiUser: mocks.requireApiUser,
}));
vi.mock("@/features/auth/infrastructure/rate-limit", () => ({
  rateLimiter: { consume: mocks.consume },
}));
vi.mock("@/features/payments/application/orders", () => ({
  getOwnedPaymentOrder: mocks.getOwnedPaymentOrder,
  finalizeFreeOrder: mocks.finalizeFreeOrder,
}));
vi.mock("@/features/payments/infrastructure/sep", () => ({
  requestSepToken: mocks.requestSepToken,
}));
vi.mock("@/server/database/prisma", () => ({ getPrisma: mocks.getPrisma }));
vi.mock("@/server/logging/logger", () => ({
  createLogger: () => ({
    debug: mocks.log,
    info: mocks.log,
    warn: mocks.log,
    error: mocks.log,
  }),
}));

import { POST } from "./route";

const orderId = "11111111-1111-4111-8111-111111111111";
const approvalId = "22222222-2222-4222-8222-222222222222";

function request() {
  return new NextRequest("http://localhost:3000/api/payments/sep/initiate", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    body: JSON.stringify({ orderId }),
  });
}

function expectJson(response: Response) {
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(response.headers.get("cache-control")).toBe("no-store, private");
}

function successfulDatabase() {
  const attempt = {
    id: "33333333-3333-4333-8333-333333333333",
    resNum: "33333333-3333-4333-8333-333333333333",
    payableAmountRial: 5_000_000n,
  };
  const tx = {
    $executeRaw: vi.fn(),
    paymentOrder: {
      findUniqueOrThrow: vi.fn(async () => ({
        id: orderId,
        status: "PENDING",
        originalAmountRial: 5_000_000n,
        discountAmountRial: 0n,
        payableAmountRial: 5_000_000n,
        discountCodeId: null,
        discountCodeSnapshot: null,
      })),
    },
    paymentAttempt: {
      findFirst: vi.fn(async () => null),
      create: vi.fn(async () => attempt),
    },
    auditLog: { create: vi.fn(async () => ({})) },
  };
  const prisma = {
    $transaction: vi.fn(async (callback) => callback(tx)),
    paymentAttempt: { update: vi.fn(async () => ({})) },
    auditLog: { create: vi.fn(async () => ({})) },
  };
  mocks.getPrisma.mockReturnValue(prisma);
  return prisma;
}

describe("POST /api/payments/sep/initiate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("APP_URL", "http://localhost:3000");
    mocks.requireApiUser.mockResolvedValue({ user: { id: "user-id" } });
    mocks.consume.mockResolvedValue({ remaining: 4, retryAfterSeconds: 60 });
    mocks.getOwnedPaymentOrder.mockResolvedValue({
      id: orderId,
      userId: "user-id",
      status: "PENDING",
      payableAmountRial: 5_000_000n,
      placementApprovalRequestId: approvalId,
      placementApprovalRequest: { status: "APPROVED" },
      course: { status: "PUBLISHED" },
      user: { phoneNumber: "+989121234567" },
    });
  });
  afterEach(() => vi.unstubAllEnvs());

  it("returns JSON for an unauthenticated request", async () => {
    mocks.requireApiUser.mockRejectedValue(new UnauthorizedError());
    const response = await POST(request());
    expect(response.status).toBe(401);
    expectJson(response);
    expect(await response.json()).toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("returns JSON when the authenticated learner does not own the order", async () => {
    mocks.getOwnedPaymentOrder.mockRejectedValue(
      new ForbiddenError("دسترسی به این سفارش مجاز نیست."),
    );
    const response = await POST(request());
    expect(response.status).toBe(403);
    expectJson(response);
    expect(await response.json()).toMatchObject({ code: "FORBIDDEN" });
  });

  it("returns controlled JSON and marks the attempt failed on provider errors", async () => {
    const prisma = successfulDatabase();
    mocks.requestSepToken.mockRejectedValue(new ExternalServiceError());
    const response = await POST(request());
    expect(response.status).toBe(502);
    expectJson(response);
    expect(await response.json()).toMatchObject({
      code: "EXTERNAL_SERVICE_ERROR",
    });
    expect(prisma.paymentAttempt.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "FAILED" }),
      }),
    );
  });

  it("returns a JSON redirect contract on success", async () => {
    successfulDatabase();
    const redirectUrl =
      "https://sep.shaparak.ir/OnlinePG/SendToken?token=safe-token";
    mocks.requestSepToken.mockResolvedValue({ redirectUrl });
    const response = await POST(request());
    expect(response.status).toBe(200);
    expectJson(response);
    expect(await response.json()).toEqual({ redirectUrl });
  });
});
