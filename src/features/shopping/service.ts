import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { createRateLimiter } from "@/lib/rate-limit";
import {
  SerpError,
  findStorePage,
  googleShoppingUrl,
  sampleShoppingResults,
  searchGoogleShopping,
  type ShoppingProduct,
} from "@/lib/serper";
import { signPayload, verifyPayload } from "@/lib/signing";
import type { ShoppingResultDTO, ShoppingSearchResponse } from "./contract";
import { searchQuerySchema } from "./schema";

const TOKEN_PURPOSE = "shopping-result:v1";
/** How long a search result can be added to a wishlist after it was shown. */
export const RESULT_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

/** What the token carries: exactly the product fields we will store. */
export type SignedProduct = Pick<ShoppingProduct, "title" | "price" | "priceText" | "merchant" | "thumbnailUrl" | "productUrl">;
type TokenPayload = SignedProduct & { iat: number };

/**
 * The token is the only thing addWishlistItemFromSearch accepts. It is an
 * HMAC-signed copy of the product data we got from Serper, so the client can
 * neither invent products nor point us at an arbitrary image URL to fetch.
 */
export function signResult(product: ShoppingProduct, now = Date.now()): string {
  const payload: TokenPayload = {
    title: product.title,
    price: product.price,
    priceText: product.priceText,
    merchant: product.merchant,
    thumbnailUrl: product.thumbnailUrl,
    productUrl: product.productUrl,
    iat: now,
  };
  return signPayload(TOKEN_PURPOSE, payload);
}

/** Null when the token is forged, altered or expired. */
export function verifyResultToken(token: unknown, now = Date.now()): SignedProduct | null {
  const payload = verifyPayload<TokenPayload>(TOKEN_PURPOSE, token);
  if (!payload || typeof payload.iat !== "number" || typeof payload.title !== "string") return null;
  if (now - payload.iat > RESULT_TOKEN_TTL_MS || payload.iat > now + 60_000) return null;
  const { iat, ...product } = payload;
  void iat;
  return product;
}

const toDTO = (p: ShoppingProduct): ShoppingResultDTO => ({
  token: signResult(p),
  title: p.title,
  price: p.price,
  priceText: p.priceText,
  merchant: p.merchant,
  thumbnailUrl: p.thumbnailUrl,
  productUrl: p.productUrl,
  rating: p.rating,
  reviews: p.reviews,
});

export const searchLimiter = createRateLimiter({ limit: 20, windowMs: 60_000 });

/** How long a query's results are reused before Serper is asked again. */
export const SEARCH_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/** "  Lego   Flowers " and "lego flowers" are the same search. */
export const searchCacheKey = (query: string) => query.trim().toLowerCase().replace(/\s+/g, " ");

/** Identical searches that overlap share one upstream call (per process). */
const inFlight = new Map<string, Promise<ShoppingProduct[]>>();

async function saveToCache(key: string, products: ShoppingProduct[], now: number) {
  try {
    const results = products as unknown as Prisma.InputJsonValue;
    await db.shoppingSearchCache.upsert({
      where: { query: key },
      create: { query: key, results, fetchedAt: new Date(now) },
      update: { results, fetchedAt: new Date(now) },
    });
    await db.shoppingSearchCache.deleteMany({ where: { fetchedAt: { lt: new Date(now - SEARCH_CACHE_TTL_MS) } } });
  } catch (error) {
    // The search itself worked; a cache write must not turn it into a failure.
    console.error("[shopping] could not cache results", (error as Error).message);
  }
}

/**
 * Serper charges per search, so results are kept in Postgres by normalised
 * query and reused by everyone for SEARCH_CACHE_TTL_MS. Failures are not cached.
 */
async function cachedSearch(query: string, apiKey: string, fetchImpl: typeof fetch | undefined, now: number) {
  const key = searchCacheKey(query);
  const hit = await db.shoppingSearchCache.findUnique({ where: { query: key } });
  if (hit && now - hit.fetchedAt.getTime() < SEARCH_CACHE_TTL_MS) return hit.results as unknown as ShoppingProduct[];

  let pending = inFlight.get(key);
  if (!pending) {
    pending = searchGoogleShopping(query, { apiKey, fetch: fetchImpl })
      .then(async (products) => {
        await saveToCache(key, products, now);
        return products;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
  }
  return pending;
}

/**
 * The link saved with a wishlist item. One web search (1 Serper credit) looks
 * for the product on the merchant's own site; otherwise it is Google's page
 * for the product. Never null, so every item added from search has a link.
 */
export async function resolveStoreUrl(
  product: Pick<SignedProduct, "title" | "merchant" | "productUrl">,
  options: { fetch?: typeof fetch } = {},
): Promise<string> {
  const fallback = product.productUrl ?? googleShoppingUrl(product.title);
  const apiKey = env.serperApiKey;
  if (!apiKey) return fallback;
  return (await findStorePage(product, { apiKey, fetch: options.fetch })) ?? fallback;
}

export async function searchShopping(
  userId: string,
  rawQuery: unknown,
  options: { fetch?: typeof fetch; now?: number } = {},
): Promise<ShoppingSearchResponse> {
  const parsed = searchQuerySchema.safeParse(rawQuery);
  if (!parsed.success) return { ok: false, error: { code: "VALIDATION", message: parsed.error.issues[0].message } };
  const query = parsed.data;

  if (!searchLimiter.take(userId)) {
    return { ok: false, error: { code: "RATE_LIMITED", message: "That's a lot of searching. Wait a moment and try again." } };
  }

  const apiKey = env.serperApiKey;
  if (!apiKey) return { ok: true, query, results: sampleShoppingResults(query).map(toDTO), sample: true };

  try {
    const products = await cachedSearch(query, apiKey, options.fetch, options.now ?? Date.now());
    return { ok: true, query, results: products.map(toDTO), sample: false };
  } catch (error) {
    if (!(error instanceof SerpError)) throw error;
    console.error("[shopping]", error.message);
    return { ok: false, error: { code: "UPSTREAM", message: "Search is unavailable right now. Try again." } };
  }
}
