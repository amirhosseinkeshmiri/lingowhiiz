import "server-only";

import { createHash, createHmac, randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import { constants } from "node:fs";
import {
  access,
  link,
  lstat,
  mkdir,
  readdir,
  realpath,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

import { getEnvironment } from "@/config/env";
import {
  ExternalServiceError,
  ValidationError,
} from "@/server/errors/app-error";

import type { ValidatedImage } from "../domain/media-policy";

export type StoredMedia = { storageKey: string; publicUrl: string };
export interface MediaStorage {
  upload(image: ValidatedImage): Promise<StoredMedia>;
  delete(storageKey: string): Promise<void>;
  available(): Promise<boolean>;
  resolveLocalPath?(storageKey: string): string;
  resolveReadableLocalPath?(storageKey: string): Promise<string>;
  exists?(storageKey: string): Promise<boolean>;
  listKeys?(): Promise<string[]>;
}

export type MediaStorageFailure = "not_configured" | "unavailable" | "capacity";

export class MediaStorageError extends ValidationError {
  constructor(readonly reason: MediaStorageFailure) {
    super(
      reason === "capacity"
        ? "فضای ذخیره‌سازی رسانه کافی نیست."
        : "ذخیره‌سازی رسانه در سرور پیکربندی نشده است. لطفاً تنظیمات فضای ذخیره‌سازی را بررسی کنید.",
    );
  }
}

const uuidImagePattern =
  "[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\\.(?:jpg|png|webp)";
const mediaStorageKeyPattern = new RegExp(
  `^(?:${uuidImagePattern}|images/[0-9]{4}/(?:0[1-9]|1[0-2])/${uuidImagePattern})$`,
);

export function isValidMediaStorageKey(storageKey: string) {
  return mediaStorageKeyPattern.test(storageKey);
}

/** Backward-compatible validator for legacy development media records. */
export const isValidLocalStorageKey = isValidMediaStorageKey;

export function resolveMediaStoragePath(root: string, storageKey: string) {
  if (!isValidMediaStorageKey(storageKey))
    throw new MediaStorageError("unavailable");
  const resolvedRoot = path.resolve(root);
  const resolvedFile = path.resolve(resolvedRoot, ...storageKey.split("/"));
  if (!resolvedFile.startsWith(`${resolvedRoot}${path.sep}`))
    throw new MediaStorageError("unavailable");
  return resolvedFile;
}

export function mediaStorageErrorFrom(error: unknown) {
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
  return new MediaStorageError(code === "ENOSPC" ? "capacity" : "unavailable");
}

type FileSystemMediaStorageOptions = {
  root: string;
  publicBasePath?: string;
  createRoot?: boolean;
  now?: () => Date;
  createId?: () => string;
};

export class FileSystemMediaStorage implements MediaStorage {
  private readonly root: string;
  private readonly publicBasePath: string;
  private readonly createRoot: boolean;
  private readonly now: () => Date;
  private readonly createId: () => string;

  constructor(options: FileSystemMediaStorageOptions) {
    this.root = path.resolve(options.root);
    this.publicBasePath = (options.publicBasePath ?? "/media").replace(
      /\/$/,
      "",
    );
    this.createRoot = options.createRoot ?? false;
    this.now = options.now ?? (() => new Date());
    this.createId = options.createId ?? randomUUID;
  }

  private async ensureRoot() {
    if (this.createRoot)
      await mkdir(this.root, { recursive: true, mode: 0o700 });
    const rootStat = await stat(this.root);
    if (!rootStat.isDirectory()) throw new MediaStorageError("unavailable");
    await access(this.root, constants.R_OK | constants.W_OK);
  }

  private async ensureRealPathInsideRoot(candidate: string) {
    const [realRoot, realCandidate] = await Promise.all([
      realpath(this.root),
      realpath(candidate),
    ]);
    if (
      realCandidate !== realRoot &&
      !realCandidate.startsWith(`${realRoot}${path.sep}`)
    )
      throw new MediaStorageError("unavailable");
    return realCandidate;
  }

  async available() {
    try {
      await this.ensureRoot();
      return true;
    } catch {
      return false;
    }
  }

  async upload(image: ValidatedImage) {
    const now = this.now();
    const storageKey = `images/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${this.createId()}.${image.extension}`;
    const finalPath = this.resolveLocalPath(storageKey);
    const directory = path.dirname(finalPath);
    const temporaryPath = path.join(directory, `.${this.createId()}.tmp`);
    try {
      await this.ensureRoot();
      await mkdir(directory, { recursive: true, mode: 0o700 });
      await this.ensureRealPathInsideRoot(directory);
      await writeFile(temporaryPath, image.bytes, {
        flag: "wx",
        mode: 0o600,
      });
      await link(temporaryPath, finalPath);
      await unlink(temporaryPath).catch(() => undefined);
      return {
        storageKey,
        publicUrl: `${this.publicBasePath}/${storageKey
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`,
      };
    } catch (error) {
      await unlink(temporaryPath).catch(() => undefined);
      if (error instanceof MediaStorageError) throw error;
      throw mediaStorageErrorFrom(error);
    }
  }

  async delete(storageKey: string) {
    try {
      await unlink(await this.resolveReadableLocalPath(storageKey));
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ENOENT"
      )
        return;
      if (error instanceof MediaStorageError) throw error;
      throw mediaStorageErrorFrom(error);
    }
  }

  resolveLocalPath(storageKey: string) {
    return resolveMediaStoragePath(this.root, storageKey);
  }

  async resolveReadableLocalPath(storageKey: string) {
    await this.ensureRoot();
    const candidate = this.resolveLocalPath(storageKey);
    const metadata = await lstat(candidate);
    if (metadata.isSymbolicLink() || !metadata.isFile())
      throw new MediaStorageError("unavailable");
    return this.ensureRealPathInsideRoot(candidate);
  }

  async exists(storageKey: string) {
    try {
      await this.resolveReadableLocalPath(storageKey);
      return true;
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ENOENT"
      )
        return false;
      if (error instanceof MediaStorageError) return false;
      throw mediaStorageErrorFrom(error);
    }
  }

  async listKeys() {
    await this.ensureRoot();
    const keys: string[] = [];
    const visit = async (directory: string) => {
      await this.ensureRealPathInsideRoot(directory);
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        if (entry.name.startsWith(".") || entry.isSymbolicLink()) continue;
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
          await visit(entryPath);
          continue;
        }
        if (!entry.isFile()) continue;
        const key = path
          .relative(this.root, entryPath)
          .split(path.sep)
          .join("/");
        if (isValidMediaStorageKey(key)) keys.push(key);
      }
    };
    await visit(this.root);
    return keys.sort();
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

  async available() {
    return true;
  }
}

class DisabledMediaStorage implements MediaStorage {
  async upload(): Promise<never> {
    throw new MediaStorageError("not_configured");
  }
  async delete(): Promise<never> {
    throw new MediaStorageError("not_configured");
  }
  async available() {
    return false;
  }
}

export function getMediaStorage(): MediaStorage {
  const media = getEnvironment().media;
  if (
    (media.provider === "filesystem" || media.provider === "local") &&
    media.storageRoot
  )
    return new FileSystemMediaStorage({
      root: media.storageRoot,
      publicBasePath: media.publicBasePath,
      createRoot:
        media.provider === "local" || getEnvironment().nodeEnv !== "production",
    });
  if (media.provider === "s3" && media.s3) return new S3MediaStorage(media.s3);
  return new DisabledMediaStorage();
}
