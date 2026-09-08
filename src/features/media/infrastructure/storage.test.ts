import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import {
  FileSystemMediaStorage,
  isValidLocalStorageKey,
  mediaStorageErrorFrom,
  resolveMediaStoragePath,
  S3MediaStorage,
} from "./storage";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots
      .splice(0)
      .map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("local media storage keys", () => {
  it("accepts only generated UUID image keys", () => {
    expect(
      isValidLocalStorageKey("123e4567-e89b-42d3-a456-426614174000.webp"),
    ).toBe(true);
    expect(
      isValidLocalStorageKey(
        "images/2026/08/123e4567-e89b-42d3-a456-426614174000.webp",
      ),
    ).toBe(true);
  });

  it.each([
    "../secret.jpg",
    "%2e%2e%2fsecret.jpg",
    "%252e%252e%252fsecret.jpg",
    "/absolute.jpg",
    "..\\secret.jpg",
    "123e4567-e89b-42d3-a456-426614174000.jpg\u0000.png",
    "not-a-uuid.jpg",
    "123e4567-e89b-42d3-a456-426614174000.svg",
  ])("rejects traversal or unsupported key %s", (key) => {
    expect(isValidLocalStorageKey(key)).toBe(false);
  });

  it("resolves nested keys strictly below the configured root", () => {
    const root = "/data/lingowhiiz-media";
    expect(
      resolveMediaStoragePath(
        root,
        "images/2026/08/123e4567-e89b-42d3-a456-426614174000.png",
      ),
    ).toBe(
      "/data/lingowhiiz-media/images/2026/08/123e4567-e89b-42d3-a456-426614174000.png",
    );
    for (const unsafe of [
      "../secret.png",
      "%2e%2e%2fsecret.png",
      "/etc/passwd",
    ])
      expect(() => resolveMediaStoragePath(root, unsafe)).toThrow();
  });

  it("writes an opaque dated key atomically without trusting the original name", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "lingowhiiz-media-"));
    temporaryRoots.push(root);
    const ids = [
      "123e4567-e89b-42d3-a456-426614174000",
      "323e4567-e89b-42d3-a456-426614174000",
      "223e4567-e89b-42d3-a456-426614174000",
      "423e4567-e89b-42d3-a456-426614174000",
    ];
    const storage = new FileSystemMediaStorage({
      root,
      now: () => new Date("2026-08-31T12:00:00Z"),
      createId: () => ids.shift()!,
    });
    const bytes = new Uint8Array([1, 2, 3]);
    const stored = await storage.upload({
      bytes,
      mimeType: "image/png",
      fileName: "../../application.ts.jpg",
      extension: "png",
      width: 32,
      height: 32,
    });
    expect(stored).toEqual({
      storageKey: "images/2026/08/123e4567-e89b-42d3-a456-426614174000.png",
      publicUrl:
        "/media/images/2026/08/123e4567-e89b-42d3-a456-426614174000.png",
    });
    await expect(
      readFile(storage.resolveLocalPath(stored.storageKey)),
    ).resolves.toEqual(Buffer.from(bytes));
    const duplicateName = await storage.upload({
      bytes,
      mimeType: "image/png",
      fileName: "../../application.ts.jpg",
      extension: "png",
      width: 32,
      height: 32,
    });
    expect(duplicateName.storageKey).toBe(
      "images/2026/08/223e4567-e89b-42d3-a456-426614174000.png",
    );
    expect(duplicateName.storageKey).not.toBe(stored.storageKey);
  });

  it("fails safely for an invalid root and maps a full disk", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "lingowhiiz-media-"));
    temporaryRoots.push(root);
    const fileRoot = path.join(root, "not-a-directory");
    await writeFile(fileRoot, "x");
    const storage = new FileSystemMediaStorage({ root: fileRoot });
    await expect(storage.available()).resolves.toBe(false);
    const failedUpload = storage.upload({
      bytes: new Uint8Array([1, 2, 3]),
      mimeType: "image/png",
      fileName: "image.png",
      extension: "png",
      width: 32,
      height: 32,
    });
    await expect(failedUpload).rejects.toMatchObject({
      reason: "unavailable",
      message:
        "ذخیره‌سازی رسانه در سرور پیکربندی نشده است. لطفاً تنظیمات فضای ذخیره‌سازی را بررسی کنید.",
    });
    await expect(failedUpload).rejects.not.toThrow(fileRoot);
    expect(mediaStorageErrorFrom({ code: "ENOSPC" })).toMatchObject({
      reason: "capacity",
      message: "فضای ذخیره‌سازی رسانه کافی نیست.",
    });
  });

  it("rejects symlink escapes and never treats public source files as media keys", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "lingowhiiz-media-"));
    const outside = await mkdtemp(path.join(tmpdir(), "lingowhiiz-outside-"));
    temporaryRoots.push(root, outside);
    await mkdir(path.join(root, "images", "2026"), { recursive: true });
    await symlink(outside, path.join(root, "images", "2026", "08"));
    const key = "images/2026/08/123e4567-e89b-42d3-a456-426614174000.png";
    await writeFile(
      path.join(outside, "123e4567-e89b-42d3-a456-426614174000.png"),
      "x",
    );
    const storage = new FileSystemMediaStorage({ root });

    await expect(storage.resolveReadableLocalPath(key)).rejects.toThrow();
    await expect(storage.delete(key)).rejects.toThrow();
    expect(isValidLocalStorageKey("public/images/logo.png")).toBe(false);
  });

  it("reports only valid stored media keys and ignores temp artifacts", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "lingowhiiz-media-"));
    temporaryRoots.push(root);
    const directory = path.join(root, "images", "2026", "08");
    await mkdir(directory, { recursive: true });
    const key = "images/2026/08/123e4567-e89b-42d3-a456-426614174000.webp";
    await writeFile(path.join(root, key), "image");
    await writeFile(path.join(directory, ".upload.tmp"), "partial");
    await writeFile(path.join(directory, "notes.txt"), "not media");

    await expect(
      new FileSystemMediaStorage({ root }).listKeys(),
    ).resolves.toEqual([key]);
  });
});

describe("S3MediaStorage", () => {
  const configuration = {
    endpoint: new URL("https://objects.example/storage"),
    region: "auto",
    bucket: "lingowhiiz-media",
    accessKeyId: "test-access-key",
    secretAccessKey: "never-log-this-secret",
    publicBaseUrl: new URL("https://media.example/assets/"),
  };

  it("uploads opaque keys with signed MIME-aware requests and deletes them", async () => {
    const requests: Array<{ url: string; init: RequestInit | undefined }> = [];
    const fetchImplementation = (async (
      input: URL | RequestInfo,
      init?: RequestInit,
    ) => {
      requests.push({ url: String(input), init });
      return new Response(null, { status: 200 });
    }) as typeof fetch;
    const storage = new S3MediaStorage(configuration, fetchImplementation);
    const stored = await storage.upload({
      bytes: new Uint8Array([1, 2, 3]),
      mimeType: "image/png",
      fileName: "course.png",
      extension: "png",
      width: 32,
      height: 32,
    });
    expect(stored.storageKey).toMatch(/^[a-f0-9-]{36}\.png$/);
    expect(stored.publicUrl).toBe(
      `https://media.example/assets/${stored.storageKey}`,
    );
    expect(requests[0]?.url).toBe(
      `https://objects.example/storage/lingowhiiz-media/${stored.storageKey}`,
    );
    expect(requests[0]?.init?.method).toBe("PUT");
    expect(new Headers(requests[0]?.init?.headers).get("content-type")).toBe(
      "image/png",
    );
    expect(
      new Headers(requests[0]?.init?.headers).get("authorization"),
    ).toMatch(/^AWS4-HMAC-SHA256 Credential=test-access-key\//);

    await storage.delete(stored.storageKey);
    expect(requests[1]?.init?.method).toBe("DELETE");
  });

  it("retries a safe server failure once without exposing credentials", async () => {
    let calls = 0;
    const fetchImplementation = (async () => {
      calls += 1;
      return new Response(null, { status: calls === 1 ? 503 : 200 });
    }) as typeof fetch;
    const storage = new S3MediaStorage(configuration, fetchImplementation);
    await expect(
      storage.upload({
        bytes: new Uint8Array([1]),
        mimeType: "image/webp",
        fileName: "course.webp",
        extension: "webp",
        width: 32,
        height: 32,
      }),
    ).resolves.toMatchObject({
      publicUrl: expect.stringContaining("media.example"),
    });
    expect(calls).toBe(2);
  });
});
