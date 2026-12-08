import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import type { ShoppingProduct } from "@/lib/shopping/types";
import { resetDatabase } from "@/test/db";
import { RESULT_TOKEN_TTL_MS, SEARCH_RESULT_LIMIT, searchLimiter, searchShopping, signResult, verifyResultToken } from "./service";

const product: ShoppingProduct = {
  id: "lazada:1",
  title: "Headphones",
  price: 3495,
  priceText: "₱3,495.00",
  merchant: "Lazada",
  thumbnailUrl: "https://imgs.search.brave.com/abc",
  productUrl: "https://www.lazada.com.ph/products/headphones-i1.html",
  rating: 4.5,
  reviews: 10,
};

beforeEach(async () => {
  searchLimiter.reset();
  await resetDatabase();
});
afterEach(() => vi.unstubAllEnvs());

/** A Brave response with one Lazada listing per title. */
const brave = (titles: string[]) =>
  vi.fn(async () =>
    Response.json({
      web: {
        results: titles.map((title, i) => ({
          title: `${title} | Lazada PH`,
          url: `https://www.lazada.com.ph/products/item-i${1000 + i}.html`,
          description: "₱100.00",
          thumbnail: { src: `https://imgs.search.brave.com/${i}`, logo: false },
        })),
      },
    }),
  );
const using = (fetchMock: unknown, now?: number) => ({ fetch: fetchMock as typeof fetch, now });
/** Paid requests one uncached search makes: every marketplace at once, plus Lazada listings only. */
const CALLS = 2;

describe("result tokens", () => {
  it("round-trips the product", () => {
    const token = signResult(product);
    expect(verifyResultToken(token)).toEqual({
      title: "Headphones",
      price: 3495,
      priceText: "₱3,495.00",
      merchant: "Lazada",
      thumbnailUrl: "https://imgs.search.brave.com/abc",
      productUrl: "https://www.lazada.com.ph/products/headphones-i1.html",
    });
  });

  it("rejects tampered, forged and expired tokens", () => {
    const token = signResult(product);
    const [body, sig] = token.split(".");
    const forgedBody = Buffer.from(
      JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url").toString()), thumbnailUrl: "http://169.254.169.254/" }),
    ).toString("base64url");
    expect(verifyResultToken(`${forgedBody}.${sig}`)).toBeNull();
    expect(verifyResultToken(`${body}.AAAA`)).toBeNull();
    expect(verifyResultToken("garbage")).toBeNull();
    expect(verifyResultToken(42)).toBeNull();
    const old = signResult(product, Date.now() - RESULT_TOKEN_TTL_MS - 1000);
    expect(verifyResultToken(old)).toBeNull();
  });
});

describe("searchShopping", () => {
  it("validates the query", async () => {
    expect(await searchShopping("u", "a")).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await searchShopping("u", "x".repeat(81))).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await searchShopping("u", undefined)).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    // Nothing is left once the operators are removed.
    expect(await searchShopping("u", "site:evil.example")).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
  });

  it("returns labelled sample results with valid tokens when BRAVE_API_KEY is not set", async () => {
    const response = await searchShopping("u", "  coffee  ");
    if (!response.ok) throw new Error();
    expect(response.sample).toBe(true);
    expect(response.query).toBe("coffee");
    expect(response.results[0].title).toMatch(/coffee/i);
    expect(verifyResultToken(response.results[0].token)?.title).toBe(response.results[0].title);
  });

  it("searches Shopee and Lazada through Brave and returns signed listings", async () => {
    vi.stubEnv("BRAVE_API_KEY", "test-key");
    const fetchMock = brave(["Tumbler"]);
    const response = await searchShopping("u", "tumbler site:evil.example", using(fetchMock));
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(new URL(url).searchParams.get("q")).toBe("(site:shopee.ph OR site:lazada.com.ph) tumbler");
    if (!response.ok) throw new Error();
    expect(response).toMatchObject({ sample: false, query: "tumbler" });
    expect(response.results).toHaveLength(1);
    expect(response.results[0]).toMatchObject({
      title: "Tumbler",
      price: 100,
      priceText: "₱100.00",
      merchant: "Lazada",
      thumbnailUrl: "https://imgs.search.brave.com/0",
      productUrl: "https://www.lazada.com.ph/products/item-i1000.html",
    });
    expect(verifyResultToken(response.results[0].token)?.productUrl).toBe("https://www.lazada.com.ph/products/item-i1000.html");
  });

  it("returns at most the result limit", async () => {
    vi.stubEnv("BRAVE_API_KEY", "test-key");
    const fetchMock = brave(Array.from({ length: SEARCH_RESULT_LIMIT + 5 }, (_, i) => `Item ${i}`));
    const response = await searchShopping("u", "items", using(fetchMock));
    expect(response.ok && response.results.length).toBe(SEARCH_RESULT_LIMIT);
  });

  it("reuses cached results for the same query, however it is typed", async () => {
    vi.stubEnv("BRAVE_API_KEY", "test-key");
    const fetchMock = brave(["Mug"]);
    const first = await searchShopping("a", "Ceramic  Mug", using(fetchMock));
    const second = await searchShopping("b", " ceramic mug ", using(fetchMock));
    expect(fetchMock).toHaveBeenCalledTimes(CALLS);
    if (!first.ok || !second.ok) throw new Error();
    expect(second.sample).toBe(false);
    expect(second.results.map((r) => r.title)).toEqual(["Mug"]);
    // Cached results are signed fresh, so they can still be added.
    expect(verifyResultToken(second.results[0].token)?.title).toBe("Mug");
    await searchShopping("a", "ceramic mugs", using(fetchMock));
    expect(fetchMock).toHaveBeenCalledTimes(2 * CALLS);
  });

  it("asks again once the cached results have expired, and prunes old rows", async () => {
    vi.stubEnv("BRAVE_API_KEY", "test-key");
    const fetchMock = brave(["Mug"]);
    const ttl = env.searchCacheTtlMs;
    const start = Date.now();
    await searchShopping("a", "mug", using(fetchMock, start));
    await searchShopping("a", "mug", using(fetchMock, start + ttl - 1000));
    expect(fetchMock).toHaveBeenCalledTimes(CALLS);
    await searchShopping("a", "mug", using(fetchMock, start + ttl + 1000));
    expect(fetchMock).toHaveBeenCalledTimes(2 * CALLS);
    await searchShopping("a", "tea", using(fetchMock, start + 3 * ttl));
    expect((await db.shoppingSearchCache.findMany()).map((row) => row.query)).toEqual(["brave:tea"]);
  });

  it("takes the cache lifetime from SEARCH_CACHE_TTL_SECONDS", async () => {
    expect(env.searchCacheTtlMs).toBe(24 * 60 * 60 * 1000);
    vi.stubEnv("SEARCH_CACHE_TTL_SECONDS", "1800");
    expect(env.searchCacheTtlMs).toBe(30 * 60 * 1000);
    vi.stubEnv("SEARCH_CACHE_TTL_SECONDS", "soon");
    expect(env.searchCacheTtlMs).toBe(24 * 60 * 60 * 1000);
  });

  it("shares one upstream call between identical searches made at the same time", async () => {
    vi.stubEnv("BRAVE_API_KEY", "test-key");
    const fetchMock = brave(["Mug"]);
    const responses = await Promise.all(["a", "b", "c"].map((user) => searchShopping(user, "mug", using(fetchMock))));
    expect(fetchMock).toHaveBeenCalledTimes(CALLS);
    expect(responses.every((r) => r.ok && r.results.length === 1)).toBe(true);
  });

  it("reports upstream failures and does not cache them", async () => {
    vi.stubEnv("BRAVE_API_KEY", "test-key");
    const failing = vi.fn(async () => new Response("nope", { status: 500 }));
    expect(await searchShopping("a", "mug", using(failing))).toMatchObject({ ok: false, error: { code: "UPSTREAM" } });
    const fetchMock = brave(["Mug"]);
    expect((await searchShopping("a", "mug", using(fetchMock))).ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(CALLS);
  });

  it("reports the provider's rate limit as busy", async () => {
    vi.stubEnv("BRAVE_API_KEY", "test-key");
    const limited = vi.fn(async () => Response.json({ error: { code: "RATE_LIMITED" } }, { status: 429 }));
    expect(await searchShopping("a", "mug", using(limited))).toMatchObject({ ok: false, error: { code: "RATE_LIMITED" } });
    expect(limited).toHaveBeenCalledTimes(CALLS);
  });

  it("rate limits each user", async () => {
    for (let i = 0; i < 20; i++) expect((await searchShopping("busy", "mug")).ok).toBe(true);
    expect(await searchShopping("busy", "mug")).toMatchObject({ ok: false, error: { code: "RATE_LIMITED" } });
    expect((await searchShopping("other", "mug")).ok).toBe(true);
  });
});
