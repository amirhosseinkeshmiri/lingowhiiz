import "server-only";

import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";

import type { MediaStorage } from "./storage";

export async function createMediaFileResponse(input: {
  storage: MediaStorage;
  storageKey: string;
  mimeType: string;
  isPublic: boolean;
}) {
  try {
    const localPath = input.storage.resolveReadableLocalPath
      ? await input.storage.resolveReadableLocalPath(input.storageKey)
      : input.storage.resolveLocalPath?.(input.storageKey);
    if (!localPath) return null;
    const metadata = await stat(localPath);
    if (!metadata.isFile()) return null;
    const stream = Readable.toWeb(createReadStream(localPath));
    return new Response(stream as BodyInit, {
      headers: {
        "Content-Type": input.mimeType,
        "Content-Length": String(metadata.size),
        "Cache-Control": input.isPublic
          ? "public, max-age=31536000, immutable"
          : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return null;
  }
}
