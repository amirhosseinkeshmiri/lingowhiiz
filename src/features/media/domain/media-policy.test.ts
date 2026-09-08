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

function imageFile(bytes: Uint8Array, type: string, name: string) {
  const arrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  const file = new File([arrayBuffer], name, { type });
  Object.defineProperty(file, "arrayBuffer", {
    value: async () => arrayBuffer,
  });
  return file;
}

describe("media policy", () => {
  it("sanitizes filenames without retaining paths", () => {
    expect(sanitizeMediaFileName("../../نام تصویر.png")).toBe("نام تصویر.png");
    expect(sanitizeMediaFileName("..\\..\\unsafe\r\nname.png")).toBe(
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
    await expect(
      validateImageFile(
        imageFile(
          new Uint8Array([
            0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            32, 0, 0, 0, 32,
          ]),
          "image/png",
          "photo.jpg",
        ),
        1_000,
      ),
    ).rejects.toThrow("پسوند فایل");
  });
  it("accepts decodable JPEG and WebP signatures", async () => {
    const jpeg = new Uint8Array(12);
    jpeg.set([0xff, 0xd8, 0xff, 0xc0, 0, 8, 8, 0, 32, 0, 32], 0);
    await expect(
      validateImageFile(imageFile(jpeg, "image/jpeg", "photo.jpeg"), 1_000),
    ).resolves.toMatchObject({
      mimeType: "image/jpeg",
      extension: "jpg",
      width: 32,
      height: 32,
    });

    const webp = new Uint8Array(30);
    webp.set([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBPVP8X")]);
    webp.set([31, 0, 0, 31, 0, 0], 24);
    await expect(
      validateImageFile(imageFile(webp, "image/webp", "photo.webp"), 1_000),
    ).resolves.toMatchObject({
      mimeType: "image/webp",
      extension: "webp",
      width: 32,
      height: 32,
    });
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
