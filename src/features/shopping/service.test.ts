import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { findStorePage, hostMatchesMerchant, isListingPath, normaliseSerperResult, parsePrice } from "@/lib/serper";
import { resetDatabase } from "@/test/db";
import {
  RESULT_TOKEN_TTL_MS,
  SEARCH_CACHE_TTL_MS,
  resolveStoreUrl,
  searchLimiter,
  searchShopping,
  signResult,
  verifyResultToken,
} from "./service";

const product = normaliseSerperResult({
  title: "Headphones",
  price: "₱3,495.00",
  source: "Lazada",
  imageUrl: "https://encrypted-tbn0.gstatic.com/shopping?q=tbn:abc",
  link: "https://www.google.com/shopping/product/1",
  rating: 4.5,
  ratingCount: 10,
})!;

describe("parsePrice", () => {
  it("reads peso amounts as numbers", () => {
    expect(parsePrice("₱3,495.00")).toBe(3495);
    expect(parsePrice("₱113,459.98")).toBe(113459.98);
    expect(parsePrice("PHP 999 now")).toBe(999);
    expect(parsePrice(1250.555)).toBe(1250.56);
    expect(parsePrice("Free")).toBeNull();
    expect(parsePrice(undefined)).toBeNull();
  });
});

beforeEach(async () => {
  searchLimiter.reset();
  await resetDatabase();
});
afterEach(() => vi.unstubAllEnvs());

describe("result tokens", () => {
  it("round-trips the product", () => {
    const token = signResult(product);
    expect(verifyResultToken(token)).toEqual({
      title: "Headphones",
      price: 3495,
      priceText: "₱3,495.00",
      merchant: "Lazada",
      thumbnailUrl: "https://encrypted-tbn0.gstatic.com/shopping?q=tbn:abc",
      productUrl: "https://www.google.com/shopping/product/1",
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
  });

  it("returns labelled sample results with valid tokens when SERPER_API_KEY is not set", async () => {
    vi.stubEnv("SERPER_API_KEY", "");
    const response = await searchShopping("u", "  coffee  ");
    if (!response.ok) throw new Error();
    expect(response.sample).toBe(true);
    expect(response.query).toBe("coffee");
    expect(response.results[0].title).toMatch(/coffee/i);
    expect(verifyResultToken(response.results[0].token)?.title).toBe(response.results[0].title);
  });

  it("calls Serper's shopping endpoint for the Philippines and maps results", async () => {
    vi.stubEnv("SERPER_API_KEY", "test-key");
    const fetchMock = vi.fn(async () =>
      Response.json({
        shopping: [
          {
            title: "Tumbler",
            price: "₱2,790.50",
            source: "Shopee",
            imageUrl: "https://encrypted-tbn1.gstatic.com/shopping?q=tbn:xyz",
            link: "https://www.google.com/search?ibp=oshop&q=tumbler",
            rating: 4.8,
            ratingCount: 960,
          },
          { title: "", price: "₱1" },
          { title: "Weird link", link: "javascript:alert(1)", imageUrl: "data:image/png;base64,AAAA" },
        ],
        credits: 2,
      }),
    );
    const response = await searchShopping("u", "tumbler", { fetch: fetchMock as unknown as typeof fetch });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://google.serper.dev/shopping");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["X-API-KEY"]).toBe("test-key");
    expect(JSON.parse(String(init.body))).toMatchObject({ q: "tumbler", gl: "ph", hl: "en" });
    if (!response.ok) throw new Error();
    expect(response.sample).toBe(false);
    expect(response.results).toHaveLength(2);
    expect(response.results[0]).toMatchObject({
      title: "Tumbler",
      price: 2790.5,
      priceText: "₱2,790.50",
      merchant: "Shopee",
      thumbnailUrl: "https://encrypted-tbn1.gstatic.com/shopping?q=tbn:xyz",
      rating: 4.8,
      reviews: 960,
    });
    // An unusable link becomes a Google Shopping search, so there is always one.
    expect(response.results[1].productUrl).toBe("https://www.google.com/search?tbm=shop&gl=ph&q=Weird%20link");
    expect(response.results[1].thumbnailUrl).toBeNull();
  });

  it("reports upstream failures", async () => {
    vi.stubEnv("SERPER_API_KEY", "test-key");
    const failing = vi.fn(async () => new Response("nope", { status: 500 }));
    expect(await searchShopping("u", "tumbler", { fetch: failing as unknown as typeof fetch })).toMatchObject({
      ok: false,
      error: { code: "UPSTREAM" },
    });
  });

  const serper = (titles: string[]) =>
    vi.fn(async () => Response.json({ shopping: titles.map((title) => ({ title, price: "₱100.00", source: "Shopee" })) }));

  it("reuses cached results for the same query, however it is typed", async () => {
    vi.stubEnv("SERPER_API_KEY", "test-key");
    const fetchMock = serper(["Mug"]);
    const first = await searchShopping("a", "Ceramic  Mug", { fetch: fetchMock as unknown as typeof fetch });
    const second = await searchShopping("b", " ceramic mug ", { fetch: fetchMock as unknown as typeof fetch });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    if (!first.ok || !second.ok) throw new Error();
    expect(second.sample).toBe(false);
    expect(second.results.map((r) => r.title)).toEqual(["Mug"]);
    // Cached results are signed fresh, so they can still be added.
    expect(verifyResultToken(second.results[0].token)?.title).toBe("Mug");
    await searchShopping("a", "ceramic mugs", { fetch: fetchMock as unknown as typeof fetch });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks Serper again once the cached results are a day old, and prunes old rows", async () => {
    vi.stubEnv("SERPER_API_KEY", "test-key");
    const fetchMock = serper(["Mug"]);
    const start = Date.now();
    await searchShopping("a", "mug", { fetch: fetchMock as unknown as typeof fetch, now: start });
    await searchShopping("a", "mug", { fetch: fetchMock as unknown as typeof fetch, now: start + SEARCH_CACHE_TTL_MS - 1000 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await searchShopping("a", "mug", { fetch: fetchMock as unknown as typeof fetch, now: start + SEARCH_CACHE_TTL_MS + 1000 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await searchShopping("a", "tea", { fetch: fetchMock as unknown as typeof fetch, now: start + 3 * SEARCH_CACHE_TTL_MS });
    expect((await db.shoppingSearchCache.findMany()).map((row) => row.query)).toEqual(["tea"]);
  });

  it("shares one upstream call between identical searches made at the same time", async () => {
    vi.stubEnv("SERPER_API_KEY", "test-key");
    const fetchMock = serper(["Mug"]);
    const responses = await Promise.all(
      ["a", "b", "c"].map((user) => searchShopping(user, "mug", { fetch: fetchMock as unknown as typeof fetch })),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(responses.every((r) => r.ok && r.results.length === 1)).toBe(true);
  });

  it("does not cache failures", async () => {
    vi.stubEnv("SERPER_API_KEY", "test-key");
    const failing = vi.fn(async () => new Response("nope", { status: 500 }));
    await searchShopping("a", "mug", { fetch: failing as unknown as typeof fetch });
    const fetchMock = serper(["Mug"]);
    expect((await searchShopping("a", "mug", { fetch: fetchMock as unknown as typeof fetch })).ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rate limits each user", async () => {
    vi.stubEnv("SERPER_API_KEY", "");
    for (let i = 0; i < 20; i++) expect((await searchShopping("busy", "mug")).ok).toBe(true);
    expect(await searchShopping("busy", "mug")).toMatchObject({ ok: false, error: { code: "RATE_LIMITED" } });
    expect((await searchShopping("other", "mug")).ok).toBe(true);
  });
});

describe("store links", () => {
  it("matches a merchant name to its own domain only", () => {
    expect(hostMatchesMerchant("www.lazada.com.ph", "Lazada Philippines")).toBe(true);
    expect(hostMatchesMerchant("shopee.ph", "Shopee")).toBe(true);
    expect(hostMatchesMerchant("toykingdom.ph", "Toy Kingdom")).toBe(true);
    expect(hostMatchesMerchant("www.desertcart.com.sa", "desertcart.com.sa")).toBe(true);
    expect(hostMatchesMerchant("www.uniqlo.com", "Uniqlo PH")).toBe(true);
    expect(hostMatchesMerchant("www.google.com", "Lazada Philippines")).toBe(false);
    expect(hostMatchesMerchant("lazada.evil.example", "Lazada")).toBe(false);
    expect(hostMatchesMerchant("cheap.online", "Beauty Online")).toBe(false);
    expect(hostMatchesMerchant("ab.com", "AB")).toBe(false);
  });

  it("tells product pages from listing pages", () => {
    for (const path of ["/", "/en-gb/", "/tag/stanley-quencher/", "/brands/stanley", "/search", "/collections/tumblers", "/ph/category/drinkware"]) {
      expect(isListingPath(path), path).toBe(true);
    }
    for (const path of ["/products/stanley-quencher-i5106569264.html", "/en-gb/stanley-luxe-quencher", "/collections/tumblers/products/quencher", "/Stanley-Quencher-i.1.2"]) {
      expect(isListingPath(path), path).toBe(false);
    }
  });

  const organic = (links: unknown[]) => vi.fn(async () => Response.json({ organic: links.map((link) => ({ link })) }));
  const item = { title: "Stanley Quencher H2.0 Tumbler", merchant: "Lazada Philippines", productUrl: "https://www.google.com/search?ibp=oshop&q=x" };

  it("picks the first product page on the merchant's site", async () => {
    const fetchMock = organic([
      "https://www.google.com/goto?url=abc",
      "https://www.lazada.com.ph/tag/stanley-quencher-tumbler-h2-0/",
      "https://shopee.ph/Stanley-Quencher-i.1.2",
      "javascript:alert(1)",
      "https://www.lazada.com.ph/products/stanley-quencher-i5106569264.html",
    ]);
    const url = await findStorePage(item, { apiKey: "test-key", fetch: fetchMock as unknown as typeof fetch });
    expect(url).toBe("https://www.lazada.com.ph/products/stanley-quencher-i5106569264.html");
    const [endpoint, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(endpoint).toBe("https://google.serper.dev/search");
    expect(JSON.parse(String(init.body))).toMatchObject({ q: "Stanley Quencher H2.0 Tumbler Lazada Philippines", gl: "ph" });
  });

  it("falls back to the Google link when the store page cannot be found", async () => {
    vi.stubEnv("SERPER_API_KEY", "test-key");
    const cases = [
      organic(["https://www.lazada.com.ph/tag/stanley/", "https://shopee.ph/Stanley-Quencher-i.1.2"]),
      vi.fn(async () => new Response("nope", { status: 500 })),
      vi.fn(async () => {
        throw new Error("network down");
      }),
    ];
    for (const fetchMock of cases) {
      expect(await resolveStoreUrl(item, { fetch: fetchMock as unknown as typeof fetch })).toBe(item.productUrl);
    }
    const noLink = await resolveStoreUrl({ ...item, productUrl: null }, { fetch: cases[1] as unknown as typeof fetch });
    expect(noLink).toBe("https://www.google.com/search?tbm=shop&gl=ph&q=Stanley%20Quencher%20H2.0%20Tumbler");
  });

  it("spends no credit without a key or a merchant", async () => {
    const fetchMock = organic(["https://www.lazada.com.ph/products/x.html"]);
    expect(await resolveStoreUrl(item, { fetch: fetchMock as unknown as typeof fetch })).toBe(item.productUrl);
    vi.stubEnv("SERPER_API_KEY", "test-key");
    expect(await resolveStoreUrl({ ...item, merchant: null }, { fetch: fetchMock as unknown as typeof fetch })).toBe(item.productUrl);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
