export const DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES = 20_000_000;
export const MIN_MEDIA_MAX_FILE_SIZE_BYTES = 1_024;
export const MAX_MEDIA_MAX_FILE_SIZE_BYTES = 50_000_000;
export const MEDIA_MULTIPART_OVERHEAD_BYTES = 64 * 1_024;

export function parseMediaMaxFileSize(value: unknown) {
  const parsed =
    value === undefined || value === ""
      ? DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES
      : Number(value);
  if (
    !Number.isInteger(parsed) ||
    parsed < MIN_MEDIA_MAX_FILE_SIZE_BYTES ||
    parsed > MAX_MEDIA_MAX_FILE_SIZE_BYTES
  )
    throw new Error(
      `MEDIA_MAX_FILE_SIZE_BYTES must be an integer between ${MIN_MEDIA_MAX_FILE_SIZE_BYTES} and ${MAX_MEDIA_MAX_FILE_SIZE_BYTES}.`,
    );
  return parsed;
}

export function mediaServerActionBodySizeLimit(value: unknown) {
  return parseMediaMaxFileSize(value) + MEDIA_MULTIPART_OVERHEAD_BYTES;
}

export function formatMediaMegabytes(bytes: number) {
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(
    bytes / 1_000_000,
  );
}
