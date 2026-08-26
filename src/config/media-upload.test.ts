import { describe, expect, it } from "vitest";

import {
  DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES,
  MEDIA_MULTIPART_OVERHEAD_BYTES,
  mediaServerActionBodySizeLimit,
  parseMediaMaxFileSize,
} from "./media-upload";

describe("media upload configuration", () => {
  it("uses one practical finite default", () => {
    expect(parseMediaMaxFileSize(undefined)).toBe(
      DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES,
    );
    expect(mediaServerActionBodySizeLimit(undefined)).toBe(
      DEFAULT_MEDIA_MAX_FILE_SIZE_BYTES + MEDIA_MULTIPART_OVERHEAD_BYTES,
    );
  });

  it("accepts configured boundaries and rejects unsafe values", () => {
    expect(parseMediaMaxFileSize("1024")).toBe(1_024);
    expect(parseMediaMaxFileSize("50000000")).toBe(50_000_000);
    for (const value of ["1023", "50000001", "2.5", "unlimited"])
      expect(() => parseMediaMaxFileSize(value)).toThrow(
        "MEDIA_MAX_FILE_SIZE_BYTES",
      );
  });
});
