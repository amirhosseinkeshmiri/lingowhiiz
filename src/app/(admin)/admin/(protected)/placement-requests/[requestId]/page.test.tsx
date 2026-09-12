import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  getRequest: vi.fn(),
  getCourses: vi.fn(),
  ensureOrder: vi.fn(),
}));

vi.mock("@/features/authorization/application/guards", () => ({
  requireAdminRoutePermission: mocks.requirePermission,
}));
vi.mock("@/features/placement-approval/infrastructure/queries", () => ({
  getPlacementApprovalRequest: mocks.getRequest,
  getApprovalCourseOptions: mocks.getCourses,
}));
vi.mock("@/features/payments/application/orders", () => ({
  ensurePaymentOrderForApproval: mocks.ensureOrder,
}));
vi.mock(
  "@/features/placement-approval/presentation/course-decision-form",
  () => ({ CourseDecisionForm: () => <div>فرم تصمیم نهایی</div> }),
);
vi.mock("@/features/payments/presentation/discount-form", () => ({
  DiscountApplyForm: () => null,
}));

import PlacementRequestPage from "./page";

const request = {
  id: "request-id",
  status: "APPROVED",
  score: 42,
  createdAt: new Date("2026-09-12T08:00:00Z"),
  approvedAt: null,
  approvedByUser: null,
  suggestedCourse: {
    id: "suggested-course",
    title: "دوره پیشنهادی",
    languageId: "language-id",
  },
  approvedCourse: { id: "approved-course", title: "دوره نهایی" },
  placementAttempt: { test: { title: "آزمون تعیین سطح" } },
  user: {
    phoneNumber: "+989121234567",
    profile: { firstName: "نام", lastName: "خانوادگی" },
  },
  paymentOrder: null,
};

describe("placement request read and approval boundaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getRequest.mockResolvedValue(request);
    mocks.getCourses.mockResolvedValue([]);
  });
  afterEach(cleanup);

  it("allows view-only review with full phone and performs no mutation", async () => {
    mocks.requirePermission.mockResolvedValue({
      userId: "viewer-id",
      permissions: new Set(["placement_requests.view"]),
    });
    render(
      await PlacementRequestPage({
        params: Promise.resolve({ requestId: "request-id" }),
      }),
    );

    expect(screen.getByText("09121234567")).toBeInTheDocument();
    expect(screen.queryByText("فرم تصمیم نهایی")).toBeNull();
    expect(mocks.ensureOrder).not.toHaveBeenCalled();
    expect(mocks.getCourses).not.toHaveBeenCalled();
  });

  it("reserves payment-order recovery and final decision UI for approvers", async () => {
    mocks.requirePermission.mockResolvedValue({
      userId: "approver-id",
      permissions: new Set([
        "placement_requests.view",
        "placement_requests.approve",
      ]),
    });
    mocks.getRequest.mockResolvedValueOnce(request).mockResolvedValueOnce({
      ...request,
      paymentOrder: {
        id: "order-id",
        status: "PENDING",
        discountCodeSnapshot: null,
        attempts: [],
      },
    });
    render(
      await PlacementRequestPage({
        params: Promise.resolve({ requestId: "request-id" }),
      }),
    );

    expect(mocks.ensureOrder).toHaveBeenCalledWith("request-id", "approver-id");
    expect(mocks.getCourses).toHaveBeenCalledWith(
      "language-id",
      "approved-course",
    );
    expect(screen.getByText("فرم تصمیم نهایی")).toBeInTheDocument();
  });
});
