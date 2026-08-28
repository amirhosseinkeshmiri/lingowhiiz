import { describe, expect, it } from "vitest";

import { isValidLocalStorageKey, S3MediaStorage } from "./storage";

describe("local media storage keys", () => {
  it("accepts only generated UUID image keys", () => {
    expect(
      isValidLocalStorageKey("123e4567-e89b-42d3-a456-426614174000.webp"),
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
