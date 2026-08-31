import { describe, expect, it, vi } from "vitest";

import type { MediaStorage } from "../infrastructure/storage";
import { uploadMediaWithCompensation } from "./upload";

const image = {
  bytes: new Uint8Array([1, 2, 3]),
  mimeType: "image/png" as const,
  fileName: "image.png",
  extension: "png" as const,
  width: 32,
  height: 32,
};

describe("media upload consistency", () => {
  it("removes the new file when database persistence fails", async () => {
    const deleteStored = vi.fn(async () => undefined);
    const storage: MediaStorage = {
      available: async () => true,
      upload: async () => ({
        storageKey: "images/2026/08/123e4567-e89b-42d3-a456-426614174000.png",
        publicUrl:
          "/media/images/2026/08/123e4567-e89b-42d3-a456-426614174000.png",
      }),
      delete: deleteStored,
    };
    await expect(
      uploadMediaWithCompensation({
        storage,
        image,
        persist: async () => {
          throw new Error("database unavailable");
        },
      }),
    ).rejects.toThrow("database unavailable");
    expect(deleteStored).toHaveBeenCalledOnce();
  });
});
