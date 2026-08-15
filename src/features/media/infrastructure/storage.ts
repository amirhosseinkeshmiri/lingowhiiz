import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { getEnvironment } from "@/config/env";
import { ExternalServiceError } from "@/server/errors/app-error";

import type { ValidatedImage } from "../domain/media-policy";

export type StoredMedia = { storageKey: string; publicUrl: string };
export interface MediaStorage {
  upload(image: ValidatedImage): Promise<StoredMedia>;
  delete(storageKey: string): Promise<void>;
  resolveLocalPath?(storageKey: string): string;
}

function storageDirectory() {
  return path.join(
    /*turbopackIgnore: true*/ process.cwd(),
    getEnvironment().media.localDirectory,
  );
}

export function isValidLocalStorageKey(storageKey: string) {
  return /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(?:jpg|png|webp)$/.test(
    storageKey,
  );
}

function safeLocalPath(storageKey: string) {
  if (!isValidLocalStorageKey(storageKey)) throw new ExternalServiceError();
  return path.join(storageDirectory(), storageKey);
}

class LocalMediaStorage implements MediaStorage {
  async upload(image: ValidatedImage) {
    const storageKey = `${randomUUID()}.${image.extension}`;
    try {
      await mkdir(storageDirectory(), { recursive: true, mode: 0o700 });
      await writeFile(safeLocalPath(storageKey), image.bytes, {
        flag: "wx",
        mode: 0o600,
      });
      return {
        storageKey,
        publicUrl: `/api/media/assets/${storageKey}`,
      };
    } catch {
      throw new ExternalServiceError();
    }
  }
  async delete(storageKey: string) {
    try {
      await unlink(safeLocalPath(storageKey));
    } catch {
      throw new ExternalServiceError();
    }
  }
  resolveLocalPath(storageKey: string) {
    return safeLocalPath(storageKey);
  }
}

class DisabledMediaStorage implements MediaStorage {
  async upload(): Promise<never> {
    throw new ExternalServiceError();
  }
  async delete(): Promise<never> {
    throw new ExternalServiceError();
  }
}

export function getMediaStorage(): MediaStorage {
  return getEnvironment().media.provider === "local"
    ? new LocalMediaStorage()
    : new DisabledMediaStorage();
}
