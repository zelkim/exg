import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { createRateLimiter } from "@/lib/rate-limit";
import { createBraveProvider, sanitiseQuery } from "@/lib/shopping/brave";
import { ALL_SOURCES } from "@/lib/shopping/marketplaces";
import { sampleShoppingResults } from "@/lib/shopping/samples";
import { SearchError, type SearchProvider, type ShoppingProduct } from "@/lib/shopping/types";
import { signPayload, verifyPayload } from "@/lib/signing";
import { SHOPPING_QUERY_MIN, type ShoppingResultDTO, type ShoppingSearchResponse } from "./contract";
import { searchQuerySchema } from "./schema";

const TOKEN_PURPOSE = "shopping-result:v1";
/** How long a search result can be added to a wishlist after it was shown. */
export const RESULT_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

/** What the token carries: exactly the product fields we will store. */
export type SignedProduct = Pick<ShoppingProduct, "title" | "price" | "priceText" | "merchant" | "thumbnailUrl" | "productUrl">;
type TokenPayload = SignedProduct & { iat: number };

/**
 * The token is the only thing addWishlistItemFromSearch accepts. It is an
 * HMAC-signed copy of the product data we got from the search provider, so the
 * client can neither invent products nor point us at an arbitrary image URL to
 * fetch.
 */
export function signResult(product: SignedProduct, now = Date.now()): string {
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
  description: p.description ?? null,
});

export const searchLimiter = createRateLimiter({ limit: 20, windowMs: 60_000 });

/** How many results a search returns. */
export const SEARCH_RESULT_LIMIT = 20;

/** Null when no key is set, which means sample results. */
function currentProvider(): SearchProvider | null {
  const apiKey = env.braveApiKey;
  return apiKey ? createBraveProvider({ apiKey }) : null;
}

/**
 * "  Lego   Flowers " and "lego flowers" are the same search. The prefix names
 * the provider, so switching providers never reuses another one's rows.
 */
export const searchCacheKey = (provider: string, query: string) =>
  `${provider}:${query.trim().toLowerCase().replace(/\s+/g, " ")}`;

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
    await db.shoppingSearchCache.deleteMany({ where: { fetchedAt: { lt: new Date(now - env.searchCacheTtlMs) } } });
  } catch (error) {
    // The search itself worked; a cache write must not turn it into a failure.
    console.error("[shopping] could not cache results", (error as Error).message);
  }
}

/**
 * Every provider call is paid for, so results are kept in Postgres by
 * normalised query and reused by everyone until they are env.searchCacheTtlMs
 * old. Failures are not cached.
 */
async function cachedSearch(provider: SearchProvider, query: string, fetchImpl: typeof fetch | undefined, now: number) {
  const key = searchCacheKey(provider.name, query);
  const hit = await db.shoppingSearchCache.findUnique({ where: { query: key } });
  if (hit && now - hit.fetchedAt.getTime() < env.searchCacheTtlMs) return hit.results as unknown as ShoppingProduct[];

  let pending = inFlight.get(key);
  if (!pending) {
    pending = provider
      .search(query, { sources: ALL_SOURCES, fetch: fetchImpl })
      .then(async (products) => {
        await saveToCache(key, products, now);
        return products;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
  }
  return pending;
}

export async function searchShopping(
  userId: string,
  rawQuery: unknown,
  options: { fetch?: typeof fetch; now?: number } = {},
): Promise<ShoppingSearchResponse> {
  const parsed = searchQuerySchema.safeParse(rawQuery);
  if (!parsed.success) return { ok: false, error: { code: "VALIDATION", message: parsed.error.issues[0].message } };
  // Search operators are removed, so the query can only ever narrow the marketplaces.
  const query = sanitiseQuery(parsed.data);
  if (query.length < SHOPPING_QUERY_MIN) {
    return { ok: false, error: { code: "VALIDATION", message: "Type the name of a product." } };
  }

  if (!searchLimiter.take(userId)) {
    return { ok: false, error: { code: "RATE_LIMITED", message: "That's a lot of searching. Wait a moment and try again." } };
  }

  const provider = currentProvider();
  if (!provider) return { ok: true, query, results: sampleShoppingResults(query).map(toDTO), sample: true };

  try {
    const products = await cachedSearch(provider, query, options.fetch, options.now ?? Date.now());
    return { ok: true, query, results: products.slice(0, SEARCH_RESULT_LIMIT).map(toDTO), sample: false };
  } catch (error) {
    if (!(error instanceof SearchError)) throw error;
    console.error("[shopping]", error.message);
    return error.rateLimited
      ? { ok: false, error: { code: "RATE_LIMITED", message: "Search is busy right now. Try again in a minute." } }
      : { ok: false, error: { code: "UPSTREAM", message: "Search is unavailable right now. Try again." } };
  }
}
