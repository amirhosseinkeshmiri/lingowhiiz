import "server-only";

import { createHash, createHmac, randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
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

type S3Configuration = NonNullable<
  ReturnType<typeof getEnvironment>["media"]["s3"]
>;

type FetchImplementation = typeof fetch;

function sha256(value: string | Uint8Array) {
  return createHash("sha256").update(value).digest("hex");
}

function hmac(key: string | Buffer, value: string) {
  return createHmac("sha256", key).update(value).digest();
}

function encodedPath(...parts: string[]) {
  return parts
    .flatMap((part) => part.split("/"))
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
}

export class S3MediaStorage implements MediaStorage {
  constructor(
    private readonly config: S3Configuration,
    private readonly fetchImplementation: FetchImplementation = fetch,
  ) {}

  private objectUrl(storageKey: string) {
    const url = new URL(this.config.endpoint);
    url.pathname = `/${encodedPath(url.pathname, this.config.bucket, storageKey)}`;
    url.search = "";
    url.hash = "";
    return url;
  }

  private publicUrl(storageKey: string) {
    const base = this.config.publicBaseUrl.href.replace(/\/$/, "");
    return `${base}/${encodeURIComponent(storageKey)}`;
  }

  private async request(
    method: "PUT" | "DELETE",
    storageKey: string,
    bytes?: Uint8Array,
    contentType?: string,
  ) {
    const url = this.objectUrl(storageKey);
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const date = amzDate.slice(0, 8);
    const payloadHash = sha256(bytes ?? new Uint8Array());
    const canonicalHeaders = [
      `host:${url.host}`,
      `x-amz-content-sha256:${payloadHash}`,
      `x-amz-date:${amzDate}`,
      "",
    ].join("\n");
    const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
    const canonicalRequest = [
      method,
      url.pathname,
      "",
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join("\n");
    const scope = `${date}/${this.config.region}/s3/aws4_request`;
    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      scope,
      sha256(canonicalRequest),
    ].join("\n");
    const dateKey = hmac(`AWS4${this.config.secretAccessKey}`, date);
    const regionKey = hmac(dateKey, this.config.region);
    const serviceKey = hmac(regionKey, "s3");
    const signingKey = hmac(serviceKey, "aws4_request");
    const signature = createHmac("sha256", signingKey)
      .update(stringToSign)
      .digest("hex");
    const authorization =
      `AWS4-HMAC-SHA256 Credential=${this.config.accessKeyId}/${scope}, ` +
      `SignedHeaders=${signedHeaders}, Signature=${signature}`;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      try {
        const response = await this.fetchImplementation(url, {
          method,
          headers: {
            Authorization: authorization,
            "x-amz-content-sha256": payloadHash,
            "x-amz-date": amzDate,
            ...(contentType ? { "Content-Type": contentType } : {}),
          },
          ...(bytes ? { body: Buffer.from(bytes) } : {}),
          signal: controller.signal,
        });
        if (response.ok || (method === "DELETE" && response.status === 404))
          return;
        if (response.status < 500 || attempt === 1)
          throw new ExternalServiceError();
      } catch (error) {
        if (attempt === 1 || error instanceof ExternalServiceError)
          throw new ExternalServiceError();
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new ExternalServiceError();
  }

  async upload(image: ValidatedImage) {
    const storageKey = `${randomUUID()}.${image.extension}`;
    await this.request("PUT", storageKey, image.bytes, image.mimeType);
    return { storageKey, publicUrl: this.publicUrl(storageKey) };
  }

  async delete(storageKey: string) {
    if (!isValidLocalStorageKey(storageKey)) throw new ExternalServiceError();
    await this.request("DELETE", storageKey);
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
  const media = getEnvironment().media;
  if (media.provider === "local") return new LocalMediaStorage();
  if (media.provider === "s3" && media.s3) return new S3MediaStorage(media.s3);
  return new DisabledMediaStorage();
}
