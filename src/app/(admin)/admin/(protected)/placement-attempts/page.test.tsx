import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  getAttempts: vi.fn(),
  getOptions: vi.fn(),
}));

vi.mock("@/features/authorization/application/guards", () => ({
  requireAdminRoutePermission: mocks.requirePermission,
}));
vi.mock("@/features/placement/infrastructure/queries", () => ({
  getPlacementAttempts: mocks.getAttempts,
  getPlacementAttemptFilterOptions: mocks.getOptions,
}));
vi.mock("@/features/catalog/presentation/pagination", () => ({
  Pagination: () => null,
}));

import PlacementAttemptsPage from "./page";

const attempt = {
  id: "attempt-id",
  status: "COMPLETED",
  reviewStatus: "REVIEWED",
  learnerName: "زبان‌آموز نمونه",
  phoneNumber: "+989121234567",
  displayPhone: "09121234567",
  score: 42,
  maximumScore: 50,
  calculatedLevelTitle: "میانی",
  startedAt: new Date("2026-09-12T08:00:00Z"),
  testVersion: { versionNumber: 1 },
  result: { suggestedCourse: { title: "دوره پیشنهادی" } },
  approvalRequest: {
    id: "request-id",
    status: "PENDING_CONFIRMATION",
    approvedCourse: null,
    paymentOrder: null,
  },
};

describe("placement attempts navigation authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAttempts.mockResolvedValue({
      items: [attempt],
      page: 1,
      pageCount: 1,
    });
    mocks.getOptions.mockResolvedValue([]);
  });
  afterEach(cleanup);

  it("lets attempt viewers open the result without exposing request review", async () => {
    mocks.requirePermission.mockResolvedValue({
      permissions: new Set(["placement_attempts.view"]),
    });
    render(await PlacementAttemptsPage({ searchParams: Promise.resolve({}) }));

    expect(screen.getByRole("link", { name: "بررسی تلاش" })).toHaveAttribute(
      "href",
      "/admin/placement-attempts/attempt-id",
    );
    expect(
      screen.queryByRole("link", { name: "بررسی و تعیین دوره" }),
    ).toBeNull();
  });

  it("shows request review only with the destination view permission", async () => {
    mocks.requirePermission.mockResolvedValue({
      permissions: new Set([
        "placement_attempts.view",
        "placement_requests.view",
      ]),
    });
    render(await PlacementAttemptsPage({ searchParams: Promise.resolve({}) }));

    expect(
      screen.getByRole("link", { name: "بررسی و تعیین دوره" }),
    ).toHaveAttribute("href", "/admin/placement-requests/request-id");
  });
});
