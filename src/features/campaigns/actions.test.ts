import { beforeEach, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { PermissionDeniedError } from "@/server/errors/app-error";
import { archiveCampaign, saveCampaign } from "./actions";
import { contentKeys } from "./domain";

const mocks = vi.hoisted(() => {
  const tx = {
    campaign: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    mediaAsset: { count: vi.fn() },
    auditLog: { create: vi.fn(), createMany: vi.fn() },
  };
  return { tx, guard: vi.fn(), transaction: vi.fn(async (run) => run(tx)) };
});
vi.mock("@/features/authorization/application/guards", () => ({
  requireAllPermissions: mocks.guard,
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({ $transaction: mocks.transaction }),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/security/same-origin", () => ({
  assertSameOriginHeaders: vi.fn(),
}));

const id = "12345678-1234-4234-8234-123456789abc";
const state = { ok: false, message: "" };
const updatedAt = new Date("2026-01-01T04:30:00Z");
function form(publish = false) {
  const data = new FormData();
  data.set("internalName", "کمپین آزمایشی");
  data.set("slug", "test-campaign");
  data.set("version", updatedAt.toISOString());
  if (publish) {
    data.set("intent", "publish");
    data.set("startsAt", "2099-01-01T08:00");
    data.set("endsAt", "2099-01-01T10:00");
    data.set("desktopHeroMediaId", id);
    data.set("mobileHeroMediaId", id);
    for (const key of contentKeys) data.set(key, "متن");
  }
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.transaction.mockImplementation(async (run) => run(mocks.tx));
  mocks.guard.mockResolvedValue({
    userId: id,
    permissions: new Set(["media.view"]),
  });
  mocks.tx.campaign.create.mockResolvedValue({ id });
  mocks.tx.campaign.updateMany.mockResolvedValue({ count: 1 });
  mocks.tx.mediaAsset.count.mockResolvedValue(1);
});

it("saves incomplete drafts and ignores a supplied publication state", async () => {
  const data = form();
  data.set("publicationStatus", "PUBLISHED");
  expect((await saveCampaign(null, state, data)).ok).toBe(true);
  expect(mocks.tx.campaign.create.mock.calls[0]?.[0].data).not.toHaveProperty(
    "publicationStatus",
  );
});

it("requires both view and manage before any mutation", async () => {
  mocks.guard.mockRejectedValue(new PermissionDeniedError());
  expect((await saveCampaign(null, state, form())).ok).toBe(false);
  expect((await archiveCampaign(id)).ok).toBe(false);
  expect(mocks.guard).toHaveBeenCalledWith([
    "campaigns.view",
    "campaigns.manage",
  ]);
  expect(mocks.transaction).not.toHaveBeenCalled();
});

it.each([
  ["slug", "Not safe"],
  ["endsAt", "2099-02-31T12:00"],
  ["endsAt", "2099-01-01T08:00"],
  ["pageTitle", " "],
  ["mobileHeroMediaId", ""],
])("rejects invalid publication input for %s", async (key, value) => {
  const data = form(true);
  data.set(key, value);
  expect((await saveCampaign(null, state, data)).ok).toBe(false);
  expect(mocks.tx.campaign.create).not.toHaveBeenCalled();
});

it("checks asset readiness and can publish ahead of the start in Tehran time", async () => {
  mocks.tx.mediaAsset.count.mockResolvedValueOnce(0);
  expect((await saveCampaign(null, state, form(true))).ok).toBe(false);
  expect((await saveCampaign(null, state, form(true))).ok).toBe(true);
  expect(mocks.tx.mediaAsset.count).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({ status: "READY" }),
    }),
  );
  expect(mocks.tx.campaign.create).toHaveBeenCalledWith(
    expect.objectContaining({
      data: expect.objectContaining({
        publicationStatus: "PUBLISHED",
        startsAt: new Date("2099-01-01T04:30:00Z"),
      }),
    }),
  );
});

it("handles expired publication and a concurrent slug uniqueness conflict", async () => {
  const data = form(true);
  data.set("startsAt", "2020-01-01T08:00");
  data.set("endsAt", "2020-01-01T10:00");
  expect((await saveCampaign(null, state, data)).ok).toBe(false);
  mocks.tx.campaign.create.mockRejectedValueOnce(
    new Prisma.PrismaClientKnownRequestError("duplicate", {
      code: "P2002",
      clientVersion: "test",
    }),
  );
  expect((await saveCampaign(null, state, form())).message).toContain("اسلاگ");
});

it("blocks archived edits and slug changes after publication", async () => {
  mocks.tx.campaign.findUnique.mockResolvedValueOnce({
    publicationStatus: "ARCHIVED",
  });
  expect((await saveCampaign(id, state, form(true))).ok).toBe(false);
  mocks.tx.campaign.findUnique.mockResolvedValueOnce({
    publicationStatus: "PUBLISHED",
    updatedAt,
    slug: "original",
  });
  expect((await saveCampaign(id, state, form())).ok).toBe(false);
  expect(mocks.tx.campaign.updateMany).not.toHaveBeenCalled();
});

it("limits editing and archiving to the campaign and audit records", async () => {
  mocks.tx.campaign.findUnique.mockResolvedValue({
    id,
    publicationStatus: "DRAFT",
    updatedAt,
    slug: "original",
  });
  expect((await saveCampaign(id, state, form())).ok).toBe(true);
  expect((await archiveCampaign(id)).ok).toBe(true);
  expect(
    mocks.tx.campaign.updateMany.mock.calls[0]?.[0].data,
  ).not.toHaveProperty("submissions");
  expect(mocks.tx.campaign.updateMany.mock.calls[1]?.[0].data).toEqual({
    publicationStatus: "ARCHIVED",
    archivedAt: expect.any(Date),
  });
  expect(mocks.tx.auditLog.create).toHaveBeenCalledWith({
    data: expect.objectContaining({ action: "campaign.archived" }),
  });
});
