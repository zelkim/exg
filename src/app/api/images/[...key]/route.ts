import { isServableImageKey } from "@/lib/images";
import { getObject } from "@/lib/s3";

const notFound = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });

/** Streams a stored image. Keys are random and content never changes, so it caches forever. */
export async function GET(_request: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const { key: segments } = await ctx.params;
  const key = segments.join("/");
  // Only `<prefix>/<32 hex>.webp` is accepted, which rules out traversal and other buckets' keys.
  if (!isServableImageKey(key)) return notFound();

  const object = await getObject(key);
  if (!object) return notFound();

  const body = object.body.transformToWebStream();
  return new Response(body, {
    headers: {
      "content-type": "image/webp",
      ...(object.contentLength ? { "content-length": String(object.contentLength) } : {}),
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
