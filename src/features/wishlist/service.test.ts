import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { getObject } from "@/lib/s3";
import type { ShoppingProduct } from "@/lib/serper";
import { createUser } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { signResult } from "@/features/shopping/service";
import { MANUAL_ITEM_FIELDS, WISHLIST_MAX_ITEMS } from "./contract";
import {
  addManualWishlistItem,
  addWishlistItemFromSearch,
  getMyWishlist,
  removeWishlistItem,
  reorderWishlist,
  updateWishlistItem,
} from "./service";

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const product = (overrides: Partial<ShoppingProduct> = {}): ShoppingProduct => ({
  title: "Tumbler",
  price: 2790.5,
  priceText: "₱2,790.50",
  merchant: "Shopee",
  thumbnailUrl: "https://encrypted-tbn0.gstatic.com/shopping?q=tbn:abc",
  productUrl: "https://www.google.com/shopping/product/2",
  rating: 4.8,
  reviews: 960,
  ...overrides,
});

const pngBytes = () => sharp({ create: { width: 300, height: 200, channels: 3, background: "#123456" } }).png().toBuffer();

function imageFetch(body: Buffer | string, init: ResponseInit = { headers: { "content-type": "image/png" } }) {
  return vi.fn(async () => new Response(typeof body === "string" ? body : new Uint8Array(body), init)) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

function manual(fields: Record<string, string | File>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

describe("addWishlistItemFromSearch", () => {
  it("stores the signed product and copies its thumbnail into storage", async () => {
    const me = await createUser();
    const fetchMock = imageFetch(await pngBytes());
    const result = await addWishlistItemFromSearch(me.id, { resultToken: signResult(product()), note: "Pink" }, { fetch: fetchMock });
    if (!result.ok) throw new Error(result.error.message);
    expect(result.data).toMatchObject({
      title: "Tumbler",
      price: 2790.5,
      merchant: "Shopee",
      url: "https://www.google.com/shopping/product/2",
      note: "Pink",
      source: "SHOPPING",
      imageUrl: expect.stringMatching(/^\/api\/images\/wishlist\/[a-f0-9]{32}\.webp$/),
    });
    expect(fetchMock).toHaveBeenCalledWith("https://encrypted-tbn0.gstatic.com/shopping?q=tbn:abc", expect.objectContaining({ redirect: "error" }));
    const stored = await getObject(result.data.imageUrl!.replace("/api/images/", ""));
    expect(stored).not.toBeNull();
  });

  it("saves the store's own page as the link when a web search finds it", async () => {
    vi.stubEnv("SERPER_API_KEY", "test-key");
    const me = await createUser();
    const png = await pngBytes();
    const fetchMock = vi.fn(async (url: string) =>
      url === "https://google.serper.dev/search"
        ? Response.json({ organic: [{ link: "https://shopee.ph/search?keyword=tumbler" }, { link: "https://shopee.ph/Tumbler-i.1.2" }] })
        : new Response(new Uint8Array(png), { headers: { "content-type": "image/png" } }),
    ) as unknown as typeof fetch;
    const result = await addWishlistItemFromSearch(me.id, { resultToken: signResult(product()) }, { fetch: fetchMock });
    if (!result.ok) throw new Error(result.error.message);
    expect(result.data.url).toBe("https://shopee.ph/Tumbler-i.1.2");
    expect(result.data.imageUrl).toMatch(/^\/api\/images\/wishlist\//);
  });

  it("never fetches thumbnails from hosts outside the allowlist", async () => {
    const me = await createUser();
    for (const thumbnailUrl of ["http://encrypted-tbn0.gstatic.com/x", "https://evil.example.com/x.png", "https://169.254.169.254/latest", "https://gstatic.com.evil.io/x"]) {
      const fetchMock = imageFetch(await pngBytes());
      const result = await addWishlistItemFromSearch(me.id, { resultToken: signResult(product({ thumbnailUrl })) }, { fetch: fetchMock });
      expect(result).toMatchObject({ ok: true, data: { imageUrl: null } });
      expect(fetchMock).not.toHaveBeenCalled();
    }
  });

  it("saves the item without an image when the copy fails", async () => {
    const me = await createUser();
    const cases = [
      imageFetch("not found", { status: 404 }),
      imageFetch("<html>", { headers: { "content-type": "text/html" } }),
      imageFetch("garbage", { headers: { "content-type": "image/png" } }),
      imageFetch(Buffer.alloc(10), { headers: { "content-type": "image/png", "content-length": String(50 * 1024 * 1024) } }),
      vi.fn(async () => {
        throw new TypeError("redirect");
      }) as unknown as typeof fetch,
    ];
    for (const fetchMock of cases) {
      const result = await addWishlistItemFromSearch(me.id, { resultToken: signResult(product()) }, { fetch: fetchMock });
      expect(result).toMatchObject({ ok: true, data: { imageUrl: null, title: "Tumbler" } });
    }
  });

  it("rejects forged tokens", async () => {
    const me = await createUser();
    const [body, sig] = signResult(product()).split(".");
    const forged = Buffer.from(JSON.stringify({ title: "Free car", price: 0, iat: Date.now() })).toString("base64url");
    expect(await addWishlistItemFromSearch(me.id, { resultToken: `${forged}.${sig}` })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    expect(await addWishlistItemFromSearch(me.id, { resultToken: `${body}x.${sig}` })).toMatchObject({ ok: false });
    expect(await db.wishlistItem.count()).toBe(0);
  });

  it("stops at the maximum number of items", async () => {
    const me = await createUser();
    await db.wishlistItem.createMany({
      data: Array.from({ length: WISHLIST_MAX_ITEMS }, (_, i) => ({ userId: me.id, title: `i${i}`, source: "MANUAL" as const, position: i })),
    });
    const result = await addWishlistItemFromSearch(me.id, { resultToken: signResult(product({ thumbnailUrl: null })) });
    expect(result).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
    expect(await addManualWishlistItem(me.id, manual({ title: "one more" }))).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
  });
});

describe("addManualWishlistItem", () => {
  it("adds items at the end with parsed fields", async () => {
    const me = await createUser();
    const a = await addManualWishlistItem(me.id, manual({ [MANUAL_ITEM_FIELDS.title]: " Coffee beans " }));
    const b = await addManualWishlistItem(
      me.id,
      manual({ title: "Book", url: "https://example.com/book", price: "₱1,299.50", note: "Hardcover" }),
    );
    expect(a).toMatchObject({ ok: true, data: { title: "Coffee beans", url: null, price: null, note: null, source: "MANUAL", imageUrl: null } });
    expect(b).toMatchObject({ ok: true, data: { title: "Book", url: "https://example.com/book", price: 1299.5, note: "Hardcover" } });
    expect((await getMyWishlist(me.id)).map((i) => i.title)).toEqual(["Coffee beans", "Book"]);
  });

  it("stores an optional photo", async () => {
    const me = await createUser();
    const photo = new File([await pngBytes()], "p.png", { type: "image/png" });
    const result = await addManualWishlistItem(me.id, manual({ title: "Plant", image: photo }));
    expect(result).toMatchObject({ ok: true, data: { imageUrl: expect.stringMatching(/^\/api\/images\/wishlist\//) } });
  });

  it("validates fields", async () => {
    const me = await createUser();
    expect(await addManualWishlistItem(me.id, manual({ title: "" }))).toMatchObject({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { title: expect.any(String) } },
    });
    expect(await addManualWishlistItem(me.id, manual({ title: "x", url: "javascript:alert(1)" }))).toMatchObject({
      ok: false,
      error: { fieldErrors: { url: expect.any(String) } },
    });
    expect(await addManualWishlistItem(me.id, manual({ title: "x", price: "-1" }))).toMatchObject({
      ok: false,
      error: { fieldErrors: { price: expect.any(String) } },
    });
    expect(await addManualWishlistItem(me.id, manual({ title: "x", price: "abc" }))).toMatchObject({ ok: false });
    expect(
      await addManualWishlistItem(me.id, manual({ title: "x", image: new File(["x"], "x.gif", { type: "image/gif" }) })),
    ).toMatchObject({ ok: false, error: { fieldErrors: { image: expect.any(String) } } });
    expect(await db.wishlistItem.count()).toBe(0);
  });
});

describe("update / remove / reorder", () => {
  async function three(userId: string) {
    for (const title of ["A", "B", "C"]) await addManualWishlistItem(userId, manual({ title }));
    return (await getMyWishlist(userId)).map((i) => i.id);
  }

  it("updates manual items fully and search items' note only", async () => {
    const me = await createUser();
    const [a] = await three(me.id);
    expect(await updateWishlistItem(me.id, { id: a, title: "A2", price: 100, url: null, note: "n" })).toMatchObject({
      ok: true,
      data: { title: "A2", price: 100, note: "n" },
    });
    const fromSearch = await addWishlistItemFromSearch(me.id, { resultToken: signResult(product({ thumbnailUrl: null })) });
    if (!fromSearch.ok) throw new Error();
    expect(await updateWishlistItem(me.id, { id: fromSearch.data.id, note: "Blue" })).toMatchObject({ ok: true, data: { note: "Blue" } });
    expect(await updateWishlistItem(me.id, { id: fromSearch.data.id, title: "Cheaper" })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
  });

  it("never touches someone else's items", async () => {
    const me = await createUser();
    const other = await createUser();
    const [theirs] = await three(other.id);
    expect(await updateWishlistItem(me.id, { id: theirs, note: "x" })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await removeWishlistItem(me.id, { id: theirs })).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await db.wishlistItem.count({ where: { userId: other.id } })).toBe(3);
  });

  it("keeps positions dense after removal", async () => {
    const me = await createUser();
    const [a, b, c] = await three(me.id);
    expect((await removeWishlistItem(me.id, { id: b })).ok).toBe(true);
    const rows = await db.wishlistItem.findMany({ where: { userId: me.id }, orderBy: { position: "asc" } });
    expect(rows.map((r) => [r.id, r.position])).toEqual([
      [a, 0],
      [c, 1],
    ]);
  });

  it("reorders and rejects foreign, missing or duplicate ids", async () => {
    const me = await createUser();
    const other = await createUser();
    const [a, b, c] = await three(me.id);
    const [theirs] = await three(other.id);
    expect(await reorderWishlist(me.id, { orderedIds: [c, a, b] })).toEqual({ ok: true, data: undefined });
    expect((await getMyWishlist(me.id)).map((i) => i.id)).toEqual([c, a, b]);
    const rows = await db.wishlistItem.findMany({ where: { userId: me.id }, orderBy: { position: "asc" } });
    expect(rows.map((r) => r.position)).toEqual([0, 1, 2]);

    for (const orderedIds of [[c, a, theirs], [c, a], [c, a, b, b], [c, a, b, theirs]]) {
      expect(await reorderWishlist(me.id, { orderedIds })).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    }
    expect((await getMyWishlist(me.id)).map((i) => i.id)).toEqual([c, a, b]);
    expect((await getMyWishlist(other.id))[0].id).toBe(theirs);
  });

  it("keeps positions unique under concurrent adds", async () => {
    const me = await createUser();
    await Promise.all(Array.from({ length: 8 }, (_, i) => addManualWishlistItem(me.id, manual({ title: `t${i}` }))));
    const rows = await db.wishlistItem.findMany({ where: { userId: me.id }, orderBy: { position: "asc" } });
    expect(rows.map((r) => r.position)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
});
