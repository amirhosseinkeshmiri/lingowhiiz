import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CampaignEditor, CampaignList } from "./presentation";

const mocks = vi.hoisted(() => ({
  guard: vi.fn(),
  list: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock("@/features/authorization/application/guards", () => ({
  requireAdminRoutePermission: mocks.guard,
}));
vi.mock("./queries", async (original) => ({
  ...(await original<typeof import("./queries")>()),
  listCampaigns: mocks.list,
}));
vi.mock("./actions", () => ({
  archiveCampaign: vi.fn(),
  saveCampaign: vi.fn(),
  browseCampaignMedia: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
  notFound: vi.fn(),
}));

it("guards the list before reading campaign data", async () => {
  mocks.guard.mockRejectedValueOnce(new Error("denied"));
  await expect(
    CampaignList({ searchParams: Promise.resolve({}) }),
  ).rejects.toThrow("denied");
  expect(mocks.guard).toHaveBeenCalledWith("campaigns.view");
  expect(mocks.list).not.toHaveBeenCalled();
});

it("renders an empty read-only list without a create action", async () => {
  mocks.guard.mockResolvedValueOnce({
    permissions: new Set(["campaigns.view", "campaigns.export"]),
  });
  mocks.list.mockResolvedValueOnce({ items: [], page: 1, pageCount: 1 });
  render(await CampaignList({ searchParams: Promise.resolve({}) }));
  expect(screen.getByText("کمپینی یافت نشد.")).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "کمپین جدید" }),
  ).not.toBeInTheDocument();
});

it("redirects view and export users away from campaign creation", async () => {
  mocks.guard.mockResolvedValueOnce({
    permissions: new Set(["campaigns.view", "campaigns.export"]),
  });
  mocks.redirect.mockImplementationOnce(() => {
    throw new Error("redirect");
  });
  await expect(CampaignEditor({})).rejects.toThrow("redirect");
  expect(mocks.redirect).toHaveBeenCalledWith("/admin/unauthorized");
});
