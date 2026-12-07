import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { putObject } from "./s3";

export const IMAGE_PREFIXES = ["avatars", "wishlist"] as const;
export type ImagePrefix = (typeof IMAGE_PREFIXES)[number];

/** Random, unguessable object key such as `avatars/3f9c...e1.webp`. */
export const newImageKey = (prefix: ImagePrefix) => `${prefix}/${randomBytes(16).toString("hex")}.webp`;

/** Keys the image route will serve: one known prefix and one safe file name, nothing else. */
const KEY_PATTERN = new RegExp(`^(${IMAGE_PREFIXES.join("|")})/[a-f0-9]{32}\\.webp$`);
export const isServableImageKey = (key: string) => KEY_PATTERN.test(key);

export class ImageDecodeError extends Error {}

type Variant = { size: number; fit: "cover" | "inside" };
export const AVATAR_VARIANT: Variant = { size: 512, fit: "cover" };
export const PHOTO_VARIANT: Variant = { size: 800, fit: "inside" };

/** Decodes any supported input, strips metadata, applies EXIF rotation and re-encodes to WebP. */
export async function toWebp(input: Buffer, variant: Variant): Promise<Buffer> {
  try {
    return await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(variant.size, variant.size, { fit: variant.fit, withoutEnlargement: variant.fit === "inside" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch (error) {
    throw new ImageDecodeError(error instanceof Error ? error.message : "Unreadable image");
  }
}

/** Re-encodes and stores an image, returning its new key. */
export async function storeImage(input: Buffer, prefix: ImagePrefix, variant: Variant): Promise<string> {
  const webp = await toWebp(input, variant);
  const key = newImageKey(prefix);
  await putObject(key, webp, "image/webp");
  return key;
}
