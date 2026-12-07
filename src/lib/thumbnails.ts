import { PHOTO_VARIANT, storeImage } from "./images";

export const THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Hosts Google Shopping thumbnails are actually served from (Google's
 * encrypted-tbn*.gstatic.com and *.googleusercontent.com image CDNs). We only ever fetch a URL that came out
 * of a server-signed search token, but this list keeps the server from being
 * used to fetch arbitrary or internal addresses even if that ever changes.
 */
const ALLOWED_HOST_SUFFIXES = ["gstatic.com", "googleusercontent.com", "ggpht.com"];

export function isAllowedThumbnailUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
  const host = url.hostname.toLowerCase();
  return ALLOWED_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

async function readCapped(response: Response, max: number): Promise<Buffer | null> {
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > max) return null;
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

/**
 * Copies a remote product thumbnail into our bucket so saved items survive
 * Google's expiring URLs. Returns the new key, or null on any failure.
 */
export async function copyThumbnail(url: string | null, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  if (!url || !isAllowedThumbnailUrl(url)) return null;
  try {
    const response = await fetchImpl(url, {
      // No redirects: a redirect could point outside the allowlist.
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
      headers: { accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" },
    });
    if (!response.ok) return null;
    if (!(response.headers.get("content-type") ?? "").startsWith("image/")) return null;
    const bytes = await readCapped(response, THUMBNAIL_MAX_BYTES);
    if (!bytes) return null;
    return await storeImage(bytes, "wishlist", PHOTO_VARIANT);
  } catch (error) {
    console.warn("[thumbnails] could not copy thumbnail", (error as Error).message);
    return null;
  }
}
