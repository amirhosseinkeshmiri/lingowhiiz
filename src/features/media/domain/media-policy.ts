import { z } from "zod";

import { formatMediaMegabytes } from "@/config/media-upload";
import { ValidationError } from "@/server/errors/app-error";

export const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export type AllowedImageType = (typeof allowedImageTypes)[number];

export type ValidatedImage = {
  bytes: Uint8Array;
  mimeType: AllowedImageType;
  fileName: string;
  extension: "jpg" | "png" | "webp";
  width: number;
  height: number;
};

export function sanitizeMediaFileName(value: string) {
  const normalized = (
    value.normalize("NFKC").replace(/\\/g, "/").split("/").at(-1) ?? ""
  )
    .replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[.\s-]+|[.\s-]+$/g, "")
    .slice(0, 240);
  return normalized || "image";
}

function jpegDimensions(bytes: Uint8Array) {
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1];
    const length = (bytes[offset + 2]! << 8) + bytes[offset + 3]!;
    if (marker && marker >= 0xc0 && marker <= 0xc3)
      return {
        height: (bytes[offset + 5]! << 8) + bytes[offset + 6]!,
        width: (bytes[offset + 7]! << 8) + bytes[offset + 8]!,
      };
    if (length < 2) return null;
    offset += length + 2;
  }
  return null;
}

function inspectImage(bytes: Uint8Array) {
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  )
    return {
      mimeType: "image/png" as const,
      extension: "png" as const,
      width:
        (bytes[16]! << 24) |
        (bytes[17]! << 16) |
        (bytes[18]! << 8) |
        bytes[19]!,
      height:
        (bytes[20]! << 24) |
        (bytes[21]! << 16) |
        (bytes[22]! << 8) |
        bytes[23]!,
    };
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    const dimensions = jpegDimensions(bytes);
    if (dimensions)
      return {
        mimeType: "image/jpeg" as const,
        extension: "jpg" as const,
        ...dimensions,
      };
  }
  if (
    bytes.length >= 30 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    const type = String.fromCharCode(...bytes.slice(12, 16));
    if (type === "VP8X")
      return {
        mimeType: "image/webp" as const,
        extension: "webp" as const,
        width: 1 + bytes[24]! + (bytes[25]! << 8) + (bytes[26]! << 16),
        height: 1 + bytes[27]! + (bytes[28]! << 8) + (bytes[29]! << 16),
      };
  }
  return null;
}

export async function validateImageFile(file: File, maxBytes: number) {
  if (file.size <= 0) throw new ValidationError("فایل تصویر خالی است.");
  if (file.size > maxBytes)
    throw new ValidationError(
      `حجم تصویر بیش از سقف ${formatMediaMegabytes(maxBytes)} مگابایت است.`,
    );
  if (!allowedImageTypes.includes(file.type as AllowedImageType))
    throw new ValidationError("نوع تصویر مجاز نیست.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const inspected = inspectImage(bytes);
  if (!inspected || inspected.mimeType !== file.type)
    throw new ValidationError(
      "محتوای واقعی فایل با نوع اعلام‌شده سازگار نیست.",
    );
  const fileName = sanitizeMediaFileName(file.name);
  const declaredExtension = fileName.split(".").at(-1)?.toLowerCase();
  const matchingExtensions =
    inspected.extension === "jpg" ? ["jpg", "jpeg"] : [inspected.extension];
  if (!declaredExtension || !matchingExtensions.includes(declaredExtension))
    throw new ValidationError("پسوند فایل با محتوای واقعی تصویر سازگار نیست.");
  if (
    inspected.width < 32 ||
    inspected.height < 32 ||
    inspected.width > 8000 ||
    inspected.height > 8000
  )
    throw new ValidationError("ابعاد تصویر خارج از محدوده مجاز است.");
  return {
    bytes,
    fileName,
    ...inspected,
  } satisfies ValidatedImage;
}

export const mediaMetadataSchema = z
  .object({
    altText: z.string().trim().max(320),
    caption: z.string().trim().max(500),
    isDecorative: z.boolean(),
  })
  .superRefine((value, context) => {
    if (!value.isDecorative && value.altText.length === 0)
      context.addIssue({
        code: "custom",
        path: ["altText"],
        message: "برای تصویر معنادار متن جایگزین لازم است.",
      });
  });

export const mediaEditMetadataSchema = mediaMetadataSchema.and(
  z.object({
    fileName: z
      .string()
      .trim()
      .min(1, "نام فایل لازم است.")
      .max(240)
      .transform(sanitizeMediaFileName)
      .refine((value) => value.length > 0, "نام فایل معتبر نیست."),
  }),
);
