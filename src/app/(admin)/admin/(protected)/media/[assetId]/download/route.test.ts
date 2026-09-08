import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import {
  PermissionDeniedError,
  UnauthorizedError,
} from "@/server/errors/app-error";

const mocks = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  findUnique: vi.fn(),
  createMediaFileResponse: vi.fn(),
}));

vi.mock("@/features/authorization/application/guards", () => ({
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({ mediaAsset: { findUnique: mocks.findUnique } }),
}));
vi.mock("@/features/media/infrastructure/delivery", () => ({
  createMediaFileResponse: mocks.createMediaFileResponse,
}));
vi.mock("@/features/media/infrastructure/storage", () => ({
  getMediaStorage: () => ({}),
}));

import { GET } from "./route";

const assetId = "123e4567-e89b-42d3-a456-426614174000";
const request = () =>
  new NextRequest(`https://example.test/admin/media/${assetId}/download`, {
    headers: { "x-request-id": "download-request" },
  });
const context = { params: Promise.resolve({ assetId }) };

describe("admin media download", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns an authorized private download with an injection-safe filename", async () => {
    mocks.requirePermission.mockResolvedValue({ userId: "admin" });
    mocks.findUnique.mockResolvedValue({
      storageKey: `${assetId}.png`,
      fileName: "تصویر\r\nX-Injected: yes.png",
      mimeType: "image/png",
    });
    mocks.createMediaFileResponse.mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { "content-type": "image/png" },
      }),
    );

    const response = await GET(request(), context);

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    expect(response.headers.get("content-disposition")).toContain(
      "filename*=UTF-8''",
    );
    expect(response.headers.get("content-disposition")).not.toContain("\r");
    expect(response.headers.get("content-disposition")).not.toContain("\n");
    expect(mocks.requirePermission).toHaveBeenCalledWith("media.view");
  });

  it.each([
    [new UnauthorizedError(), 401],
    [new PermissionDeniedError(), 403],
  ])("blocks direct unauthorized downloads", async (error, status) => {
    mocks.requirePermission.mockRejectedValue(error);

    expect((await GET(request(), context)).status).toBe(status);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });
});
