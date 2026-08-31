import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createMediaFileResponse } from "./delivery";
import { FileSystemMediaStorage } from "./storage";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("filesystem media delivery", () => {
  it("streams existing media with immutable public caching", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "lingowhiiz-delivery-"));
    roots.push(root);
    const key = "images/2026/08/123e4567-e89b-42d3-a456-426614174000.webp";
    const storage = new FileSystemMediaStorage({ root });
    const filePath = storage.resolveLocalPath(key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, new Uint8Array([1, 2, 3, 4]));

    const response = await createMediaFileResponse({
      storage,
      storageKey: key,
      mimeType: "image/webp",
      isPublic: true,
    });
    expect(response?.status).toBe(200);
    expect(response?.headers.get("content-type")).toBe("image/webp");
    expect(response?.headers.get("content-length")).toBe("4");
    expect(response?.headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );
    await expect(response?.arrayBuffer()).resolves.toEqual(
      Uint8Array.from([1, 2, 3, 4]).buffer,
    );
  });

  it("returns no response for missing or unsafe media", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "lingowhiiz-delivery-"));
    roots.push(root);
    const storage = new FileSystemMediaStorage({ root });
    await expect(
      createMediaFileResponse({
        storage,
        storageKey: "images/2026/08/123e4567-e89b-42d3-a456-426614174000.png",
        mimeType: "image/png",
        isPublic: true,
      }),
    ).resolves.toBeNull();
    await expect(
      createMediaFileResponse({
        storage,
        storageKey: "../etc/passwd",
        mimeType: "image/png",
        isPublic: true,
      }),
    ).resolves.toBeNull();
  });
});
