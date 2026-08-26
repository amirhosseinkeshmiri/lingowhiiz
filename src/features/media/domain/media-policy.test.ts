import { describe, expect, it } from "vitest";
import {
  mediaMetadataSchema,
  sanitizeMediaFileName,
  validateImageFile,
} from "./media-policy";

function pngFile(type = "image/png", size = 24) {
  const bytes = new Uint8Array(Math.max(size, 24));
  bytes.set([0x89, 0x50, 0x4e, 0x47], 0);
  bytes.set([0, 0, 0, 32, 0, 0, 0, 32], 16);
  const file = new File([bytes], "../../unsafe name.png", { type });
  Object.defineProperty(file, "arrayBuffer", {
    value: async () => bytes.buffer,
  });
  return file;
}

describe("media policy", () => {
  it("sanitizes filenames without retaining paths", () => {
    expect(sanitizeMediaFileName("../../unsafe name.png")).toBe(
      "unsafe-name.png",
    );
  });
  it("checks MIME, magic bytes, size, and dimensions", async () => {
    await expect(validateImageFile(pngFile(), 1_000)).resolves.toMatchObject({
      mimeType: "image/png",
      width: 32,
      height: 32,
    });
    await expect(
      validateImageFile(pngFile("image/svg+xml"), 1_000),
    ).rejects.toThrow();
    await expect(
      validateImageFile(pngFile("image/png", 2_000), 1_000),
    ).rejects.toThrow();
  });
  it("accepts an image above the former 5 MB ceiling when the configured safety limit allows it", async () => {
    const image = pngFile("image/png", 6_000_001);
    const validated = await validateImageFile(image, 20_000_000);
    expect(validated.mimeType).toBe("image/png");
    expect(validated.bytes.byteLength).toBe(6_000_001);
    await expect(validateImageFile(image, 6_000_000)).rejects.toThrow(
      "حجم تصویر بیش از سقف ۶ مگابایت است.",
    );
  });
  it("requires alt text unless explicitly decorative", () => {
    expect(
      mediaMetadataSchema.safeParse({
        altText: "",
        caption: "",
        isDecorative: false,
      }).success,
    ).toBe(false);
    expect(
      mediaMetadataSchema.safeParse({
        altText: "",
        caption: "",
        isDecorative: true,
      }).success,
    ).toBe(true);
  });
});
