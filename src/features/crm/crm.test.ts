import { beforeEach, describe, expect, it, vi } from "vitest";
import { UnauthorizedError } from "@/server/errors/app-error";
import { safeSpreadsheetText } from "@/features/account/domain/user-export";
import { formatPhoneForAuthorizedAdmin } from "@/features/auth/domain/phone-display";
import { addInteraction } from "./actions";
import { crmFilters, interactionInput, interactionRange } from "./domain";
import { contactPage, contactWhere, timelineOrder } from "./queries";

const mocks = vi.hoisted(() => {
  const tx = {
    user: { findFirst: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    crmInteraction: { create: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  return { tx, guard: vi.fn(), transaction: vi.fn(async (run) => run(tx)) };
});

vi.mock("@/features/authorization/application/guards", () => ({
  requireAllPermissions: mocks.guard,
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({ ...mocks.tx, $transaction: mocks.transaction }),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/security/same-origin", () => ({
  assertSameOriginHeaders: vi.fn(),
}));

const id = "12345678-1234-4234-8234-123456789abc";
const values = {
  occurredAt: "2025-01-03T11:00",
  type: "PHONE",
  subject: "",
  description: " تماس آزمایشی ",
  followUpAt: "",
};
const state = { ok: false, message: "" };
function form() {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  data.set("createdById", "untrusted");
  return data;
}

describe("CRM", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.guard.mockResolvedValue({ userId: "session-admin" });
    mocks.tx.user.findFirst.mockResolvedValue({ id });
    mocks.tx.crmInteraction.create.mockResolvedValue({ id: "interaction" });
  });

  it("appends history and takes the recorder from the authorized session", async () => {
    expect(await addInteraction(id, state, form())).toMatchObject({ ok: true });
    expect(mocks.guard).toHaveBeenCalledWith(["crm.view", "crm.manage"]);
    expect(mocks.tx.crmInteraction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: id,
          createdById: "session-admin",
          description: "تماس آزمایشی",
          followUpAt: null,
        }),
      }),
    );
    expect(mocks.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.not.objectContaining({ metadata: expect.anything() }),
    });
  });

  it("denies unauthenticated, invalid and out-of-scope targets", async () => {
    mocks.guard.mockRejectedValueOnce(new UnauthorizedError());
    expect((await addInteraction(id, state, form())).ok).toBe(false);
    expect((await addInteraction("bad-id", state, form())).ok).toBe(false);
    expect(mocks.transaction).not.toHaveBeenCalled();
    mocks.tx.user.findFirst.mockResolvedValueOnce(null);
    expect((await addInteraction(id, state, form())).ok).toBe(false);
    expect(mocks.tx.crmInteraction.create).not.toHaveBeenCalled();
  });

  it("validates type, description and historical Tehran dates", () => {
    expect(
      interactionInput.safeParse({ ...values, type: "EMAIL" }).success,
    ).toBe(false);
    expect(
      interactionInput.safeParse({ ...values, description: " " }).success,
    ).toBe(false);
    expect(
      interactionInput.safeParse({ ...values, occurredAt: "2025-02-31T12:00" })
        .success,
    ).toBe(false);
    const data = interactionInput.parse({
      ...values,
      followUpAt: "2025-01-04T11:00",
    });
    expect(data.occurredAt.toISOString()).toBe("2025-01-03T07:30:00.000Z");
    expect(data.followUpAt?.toISOString()).toBe("2025-01-04T07:30:00.000Z");
  });

  it("uses shared Tehran date bounds, canonical phone search and due filters", async () => {
    const filters = crmFilters(
      new URLSearchParams(
        "q=09121234567&follow=due&from=2025-01-03&to=2025-01-03",
      ),
    );
    const now = new Date();
    const where = contactWhere(filters, now);
    expect(JSON.stringify(where)).toContain("+989121234567");
    expect(where.AND).toContainEqual({
      crmInteractions: { some: { occurredAt: interactionRange(filters) } },
    });
    expect(where.AND).toContainEqual({
      crmInteractions: {
        some: { followUpAt: { lte: now } },
        none: { followUpAt: { gt: now } },
      },
    });
    mocks.tx.user.count.mockResolvedValue(60);
    mocks.tx.user.findMany.mockResolvedValue([]);
    expect(await contactPage(where, 2)).toMatchObject({
      page: 2,
      pageCount: 3,
    });
    expect(mocks.tx.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where, skip: 25, take: 25 }),
    );
    expect(timelineOrder[0]).toEqual({ occurredAt: "desc" });
  });

  it("uses formula-safe strings and local phone text for exports", () => {
    expect(safeSpreadsheetText(" =1+1")).toBe("'=1+1");
    expect(
      safeSpreadsheetText(formatPhoneForAuthorizedAdmin("+989121234567")),
    ).toBe("09121234567");
  });
});
