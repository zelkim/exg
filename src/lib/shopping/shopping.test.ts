import { describe, expect, it, vi } from "vitest";
import { buildBraveQueries, buildBraveQuery, createBraveProvider, mapBraveResult, mapProductCluster, mergeProducts, sanitiseQuery } from "./brave";
import { ALL_SOURCES, cleanTitle, parseLazadaItemId, parseListing, parseShopeeItemId, sourceOfHost } from "./marketplaces";
import { formatPesoPrice, parsePesoPrice } from "./price";
import { sampleShoppingResults } from "./samples";
import { SearchError, type MarketplaceSource, type ShoppingProduct } from "./types";

describe("parsePesoPrice", () => {
  it("reads peso amounts however they are written", () => {
    expect(parsePesoPrice(["₱1,299.50"])).toBe(1299.5);
    expect(parsePesoPrice(["Buy now for ₱ 3,495 only"])).toBe(3495);
    expect(parsePesoPrice(["PHP 1299"])).toBe(1299);
    expect(parsePesoPrice(["Php2,000.00 free shipping"])).toBe(2000);
    expect(parsePesoPrice(["php 113,459.98"])).toBe(113459.98);
    expect(parsePesoPrice(["₱999"])).toBe(999);
  });

  it("takes the lower bound of a range", () => {
    expect(parsePesoPrice(["₱199 - ₱499"])).toBe(199);
    expect(parsePesoPrice(["₱1,200.00 – ₱950.00"])).toBe(950);
    expect(parsePesoPrice(["PHP 300 to 450"])).toBe(300);
  });

  it("tries the texts in order and takes the first price", () => {
    expect(parsePesoPrice(["No price here", "Now ₱250, was ₱400", "₱100"])).toBe(250);
    expect(parsePesoPrice([undefined, 42, "₱75"])).toBe(75);
  });

  it("skips amounts that cannot be a price and returns null when there is none", () => {
    expect(parsePesoPrice(["₱0 down, then ₱1,500"])).toBe(1500);
    expect(parsePesoPrice(["₱0.50 voucher"])).toBeNull();
    expect(parsePesoPrice(["₱99,999,999 sold"])).toBeNull();
    expect(parsePesoPrice(["Model P1299, 100% original, $25.00"])).toBeNull();
    expect(parsePesoPrice(["PHPStorm 2024 licence"])).toBeNull();
    expect(parsePesoPrice([])).toBeNull();
  });

  it("formats prices for display", () => {
    expect(formatPesoPrice(1299.5)).toBe("₱1,299.50");
    expect(formatPesoPrice(250)).toBe("₱250.00");
  });
});

describe("marketplace URLs", () => {
  it("reads Lazada item ids", () => {
    expect(parseLazadaItemId("/products/stanley-quencher-h20-fluted-tumbler-30oz-i5106569264.html")).toBe("5106569264");
    expect(parseLazadaItemId("/products/fujifilm-instax-mini-12-i3901458735-s20642557312.html")).toBe("3901458735");
    expect(parseLazadaItemId("/products/pdp-i4476112031.html")).toBe("4476112031");
    expect(parseLazadaItemId("/tag/stanley-quencher-tumbler-h2-0/")).toBeNull();
    expect(parseLazadaItemId("/shop/stanley-official-store/")).toBeNull();
    expect(parseLazadaItemId("/catalog/")).toBeNull();
  });

  it("reads Shopee item ids as shop.item", () => {
    expect(parseShopeeItemId("/Fujifilm-Instax-Mini-12-Instant-Camera-i.52377417.18435112345")).toBe("52377417.18435112345");
    expect(parseShopeeItemId("/product/52377417/18435112345")).toBe("52377417.18435112345");
    expect(parseShopeeItemId("/product/52377417/18435112345/")).toBe("52377417.18435112345");
    expect(parseShopeeItemId("/search")).toBeNull();
    expect(parseShopeeItemId("/stanley.official")).toBeNull();
    expect(parseShopeeItemId("/Tumblers-cat.11021036.11021040")).toBeNull();
  });

  it("matches hosts to marketplaces by domain", () => {
    expect(sourceOfHost("shopee.ph")).toBe("shopee");
    expect(sourceOfHost("www.lazada.com.ph")).toBe("lazada");
    expect(sourceOfHost("pages.lazada.com.ph")).toBe("lazada");
    expect(sourceOfHost("shopee.sg")).toBeNull();
    expect(sourceOfHost("lazada.com.ph.evil.example")).toBeNull();
    expect(sourceOfHost("notshopee.ph")).toBeNull();
  });

  it("turns listing URLs into canonical listings and rejects everything else", () => {
    expect(parseListing("https://www.lazada.com.ph/products/tumbler-i5106569264.html?spm=a2o4l.search&clickTrackInfo=x#top")).toEqual({
      source: "lazada",
      itemId: "5106569264",
      id: "lazada:5106569264",
      url: "https://www.lazada.com.ph/products/tumbler-i5106569264.html",
      slugTitle: null,
    });
    expect(parseListing("http://shopee.ph/Instax-i.1.2?sp_atk=abc")).toMatchObject({ id: "shopee:1.2", url: "https://shopee.ph/Instax-i.1.2" });
    // Shopee spells the product name out in the URL.
    expect(parseListing("https://shopee.ph/Stanley-Quencher-H2.0-FlowState%E2%84%A2-Tumbler-40oz.-i.175040000.2247")?.slugTitle).toBe(
      "Stanley Quencher H2.0 FlowState™ Tumbler 40oz.",
    );
    expect(parseListing("https://shopee.ph/-Starbucks-SS-22-tumbler-591ml-i.426882451.17830096215")?.slugTitle).toBe("Starbucks SS 22 tumbler 591ml");
    expect(parseListing("https://shopee.ph/product/1/2")?.slugTitle).toBeNull();
    for (const url of [
      "https://shopee.ph/search?keyword=tumbler",
      "https://www.lazada.com.ph/tag/tumbler/",
      "https://www.amazon.com/dp/B0C1-i123.html",
      "javascript:alert(1)",
      "not a url",
      null,
    ]) {
      expect(parseListing(url), String(url)).toBeNull();
    }
  });

  it("cleans page titles into product names", () => {
    expect(cleanTitle("Fujifilm <strong>Instax</strong> Mini 12 | Shopee Philippines")).toBe("Fujifilm Instax Mini 12");
    expect(cleanTitle("Stanley Quencher 40oz | Lazada PH")).toBe("Stanley Quencher 40oz");
    expect(cleanTitle("Tom &amp; Jerry Mug &#39;Classic&#39; - Lazada.com.ph")).toBe("Tom & Jerry Mug 'Classic'");
    expect(cleanTitle("Kindle Paperwhite 16GB: Buy sell online with cheap price | Lazada PH")).toBe("Kindle Paperwhite 16GB");
    expect(cleanTitle("Stanley Quencher 20oz. | Holiday Collection | ")).toBe("Stanley Quencher 20oz. | Holiday Collection");
    expect(cleanTitle("  Plain   title ")).toBe("Plain title");
    expect(cleanTitle(undefined)).toBe("");
  });
});

describe("Brave queries", () => {
  it("restricts the query to the chosen marketplaces", () => {
    expect(buildBraveQuery("instax mini 12", ALL_SOURCES)).toBe("(site:shopee.ph OR site:lazada.com.ph) instax mini 12");
    expect(buildBraveQuery("tumbler", ["lazada"])).toBe("site:lazada.com.ph tumbler");
    // A second, listings-only search for marketplaces whose listings share a path.
    expect(buildBraveQueries("tumbler", ALL_SOURCES)).toEqual([
      "(site:shopee.ph OR site:lazada.com.ph) tumbler",
      "site:lazada.com.ph/products tumbler",
    ]);
    expect(buildBraveQueries("tumbler", ["shopee"])).toEqual(["site:shopee.ph tumbler"]);
  });

  it("removes search operators from what the user typed", () => {
    expect(sanitiseQuery("site:evil.example tumbler")).toBe("tumbler");
    expect(sanitiseQuery('"stanley" -lazada +cup intitle:x')).toBe("stanley lazada cup");
    expect(sanitiseQuery("mug OR cup AND (plate) NOT bowl")).toBe("mug cup plate bowl");
    expect(sanitiseQuery("t-shirt 3-in-1 organic")).toBe("t-shirt 3-in-1 organic");
    expect(sanitiseQuery("  kindle   paperwhite ")).toBe("kindle paperwhite");
    expect(sanitiseQuery("SITE:shopee.sg")).toBe("");
  });
});

const lazadaResult = {
  title: "Stanley <strong>Quencher</strong> H2.0 Tumbler 40oz | Lazada PH",
  url: "https://www.lazada.com.ph/products/stanley-quencher-i5106569264.html?spm=x",
  description: "Buy Stanley Quencher online. <strong>₱2,790.50</strong> with free shipping.",
  extra_snippets: ["Was ₱3,500.00"],
  thumbnail: { src: "https://imgs.search.brave.com/abc/rs:fit:500:0/g:ce/xyz", original: "https://img.lazcdn.com/x.jpg", logo: false },
};

describe("mapBraveResult", () => {
  it("normalises a listing", () => {
    expect(mapBraveResult(lazadaResult, ALL_SOURCES)).toEqual({
      id: "lazada:5106569264",
      title: "Stanley Quencher H2.0 Tumbler 40oz",
      price: 2790.5,
      priceText: "₱2,790.50",
      merchant: "Lazada",
      thumbnailUrl: "https://imgs.search.brave.com/abc/rs:fit:500:0/g:ce/xyz",
      productUrl: "https://www.lazada.com.ph/products/stanley-quencher-i5106569264.html",
      rating: null,
      reviews: null,
      description: "Buy Stanley Quencher online. ₱2,790.50 with free shipping.",
    });
  });

  it("drops logo thumbnails, reads prices from extra snippets and prefers structured data", () => {
    const shopee = {
      title: "Instax Mini 12 | Shopee Philippines",
      url: "https://shopee.ph/Instax-Mini-12-i.52377417.18435112345",
      description: "Shop Instax Mini 12 online.",
      extra_snippets: ["Great camera", "Price: PHP 4,499"],
      thumbnail: { src: "https://imgs.search.brave.com/logo", logo: true },
    };
    expect(mapBraveResult(shopee, ALL_SOURCES)).toMatchObject({ id: "shopee:52377417.18435112345", merchant: "Shopee", price: 4499, thumbnailUrl: null });
    // A title Brave cut short is replaced by the name in the Shopee URL.
    expect(mapBraveResult({ ...shopee, title: "Instax Mini ..." }, ALL_SOURCES)?.title).toBe("Instax Mini 12");

    const structured = {
      ...lazadaResult,
      product: { offers: [{ priceCurrency: "USD", price: "49.99" }, { priceCurrency: "PHP", price: "2650" }] },
      rating: { ratingValue: 9.4, bestRating: 10, reviewCount: 320 },
    };
    expect(mapBraveResult(structured, ALL_SOURCES)).toMatchObject({ price: 2650, priceText: "₱2,650.00", rating: 4.7, reviews: 320 });
    expect(mapBraveResult({ ...lazadaResult, description: "No price", extra_snippets: undefined }, ALL_SOURCES)).toMatchObject({ price: null, priceText: null });
  });

  it("returns null for anything that is not a listing on a selected marketplace", () => {
    expect(mapBraveResult({ ...lazadaResult, url: "https://www.lazada.com.ph/tag/stanley/" }, ALL_SOURCES)).toBeNull();
    expect(mapBraveResult({ ...lazadaResult, url: "https://www.ebay.com/itm/1-i123.html" }, ALL_SOURCES)).toBeNull();
    expect(mapBraveResult(lazadaResult, ["shopee"])).toBeNull();
    expect(mapBraveResult({ ...lazadaResult, title: " | Lazada PH" }, ALL_SOURCES)).toBeNull();
  });
});

describe("product clusters", () => {
  const shopPage = {
    title: "Stanley 1913 Philippines Official Online Store | Shop Now on Lazada",
    url: "https://www.lazada.com.ph/shop/stanley-1913-philippines/?path=index.htm",
    product_cluster: [
      {
        type: "Product",
        name: "Stanley Ice Flow Flip Straw Tumbler 30 oz &amp; Handle",
        url: "https://www.lazada.com.ph/products/pdp-i15690535174-s133919430020.html?search=store&mp=3",
        price: "2600.0",
        thumbnail: { src: "https://imgs.search.brave.com/flip", original: "https://sg-test-11.slatic.net/p/x.jpg" },
        offers: [{ url: "https://www.lazada.com.ph/products/pdp-i15690535174.html", priceCurrency: "PHP", price: "2600.0" }],
      },
      { type: "Product", name: "Stanley Classic Tumbler", url: "https://www.lazada.com.ph/products/classic-i396540567.html", price: "1180.65" },
      { type: "Product", name: "Lunch box", url: "https://www.lazada.com.ph/products/lunch-box-i777.html", price: "500" },
      { type: "Product", name: "Stanley tumbler lid", url: "https://www.lazada.com.ph/shop/stanley/", price: "90" },
      { type: "Product", name: "Stanley tumbler (US)", url: "https://www.lazada.com.ph/products/us-i888.html", offers: [{ priceCurrency: "USD", price: "45" }] },
      "garbage",
    ],
  };

  it("turns a shop page's products into priced listings that match the query", () => {
    expect(mapBraveResult(shopPage, ALL_SOURCES)).toBeNull();
    expect(mapProductCluster(shopPage, ALL_SOURCES, "stanley tumbler")).toEqual([
      {
        id: "lazada:15690535174",
        title: "Stanley Ice Flow Flip Straw Tumbler 30 oz & Handle",
        price: 2600,
        priceText: "₱2,600.00",
        merchant: "Lazada",
        thumbnailUrl: "https://imgs.search.brave.com/flip",
        productUrl: "https://www.lazada.com.ph/products/pdp-i15690535174-s133919430020.html",
        rating: null,
        reviews: null,
        description: null,
      },
      // A bare price on a Philippine marketplace is pesos.
      expect.objectContaining({ id: "lazada:396540567", price: 1180.65, thumbnailUrl: null }),
      // Offers in another currency are not a peso price.
      expect.objectContaining({ id: "lazada:888", price: null, priceText: null }),
    ]);
    // A longer query may miss one word, no more; a short one must match in full.
    expect(mapProductCluster(shopPage, ALL_SOURCES, "stanley classic vacuum tumbler").map((p) => p.id)).toEqual(["lazada:396540567"]);
    expect(mapProductCluster(shopPage, ALL_SOURCES, "stanley bottle")).toEqual([]);
    expect(mapProductCluster(shopPage, ["shopee"], "stanley tumbler")).toEqual([]);
    expect(mapProductCluster({ title: "x" }, ALL_SOURCES, "stanley")).toEqual([]);
  });

  it("merges duplicates and puts listings with a picture first", () => {
    const base: ShoppingProduct = { id: "lazada:1", title: "A", price: null, priceText: null, merchant: "Lazada", thumbnailUrl: "https://imgs.search.brave.com/a", productUrl: "u", rating: null, reviews: null };
    const merged = mergeProducts([
      { ...base, id: "shopee:1.1", title: "No picture", thumbnailUrl: null },
      base,
      { ...base, price: 250, priceText: "₱250.00", thumbnailUrl: null, title: "A again" },
      { ...base, id: "lazada:2", title: "B", price: 99, priceText: "₱99.00" },
    ]);
    expect(merged.map((p) => p.id)).toEqual(["lazada:1", "lazada:2", "shopee:1.1"]);
    expect(merged[0]).toMatchObject({ title: "A", price: 250, priceText: "₱250.00", thumbnailUrl: "https://imgs.search.brave.com/a" });
  });
});

const shopeeResult = { title: "Stanley Tumbler", url: "https://shopee.ph/Stanley-Tumbler-i.1.2", description: "₱900" };

describe("Brave provider", () => {
  const web = (results: unknown[]) => Response.json({ type: "search", web: { type: "search", results } });
  const failure = (status: number, code: string) =>
    Response.json({ type: "ErrorResponse", error: { status, code, detail: "x" } }, { status });
  // Shopee alone is a single request, which keeps call counts easy to read.
  const run = (fetchMock: unknown, sources: MarketplaceSource[] = ["shopee"]) =>
    createBraveProvider({ apiKey: "test-key" }).search("stanley tumbler", { sources, fetch: fetchMock as typeof fetch });
  const queryOf = (call: unknown[]) => new URL(call[0] as string).searchParams.get("q");

  it("calls Brave web search for the Philippines with only its own headers", async () => {
    const fetchMock = vi.fn(async () => web([lazadaResult]));
    await run(fetchMock, ALL_SOURCES);
    expect(fetchMock.mock.calls.map(queryOf)).toEqual([
      "(site:shopee.ph OR site:lazada.com.ph) stanley tumbler",
      "site:lazada.com.ph/products stanley tumbler",
    ]);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe("https://api.search.brave.com/res/v1/web/search");
    expect(Object.fromEntries(parsed.searchParams)).toEqual({
      q: "(site:shopee.ph OR site:lazada.com.ph) stanley tumbler",
      country: "PH",
      search_lang: "en",
      count: "20",
      offset: "0",
      safesearch: "moderate",
      result_filter: "web",
      text_decorations: "false",
      spellcheck: "false",
      extra_snippets: "true",
    });
    expect(init.headers).toEqual({ accept: "application/json", "x-subscription-token": "test-key" });
  });

  it("keeps listings and matching cluster products, without duplicates", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      new URL(url).searchParams.get("q")!.includes("/products")
        ? web([lazadaResult, { ...lazadaResult, url: "https://www.lazada.com.ph/products/second-i222.html" }])
        : web([
            { title: "Tumblers | Lazada PH", url: "https://www.lazada.com.ph/tag/tumblers/" },
            {
              title: "Stanley store",
              url: "https://www.lazada.com.ph/shop/stanley/",
              product_cluster: [{ name: "Stanley Quencher Tumbler", url: "https://www.lazada.com.ph/products/x-i5106569264.html", price: "2400" }],
            },
            shopeeResult,
            lazadaResult,
            { title: "Elsewhere", url: "https://example.com/products/x-i1.html" },
            "garbage",
          ]),
    );
    const products = await run(fetchMock, ALL_SOURCES);
    // Pictured listings first; the one seen in both a cluster and a result keeps the cluster's price.
    expect(products.map((p) => p.id)).toEqual(["lazada:5106569264", "lazada:222", "shopee:1.2"]);
    expect(products[0]).toMatchObject({ price: 2400, thumbnailUrl: lazadaResult.thumbnail.src });
    expect(await run(vi.fn(async () => Response.json({ type: "search" })), ALL_SOURCES)).toEqual([]);
  });

  it("returns what it has when one of the searches fails, and fails only when all do", async () => {
    const half = vi.fn(async (url: string) =>
      new URL(url).searchParams.get("q")!.includes("/products") ? failure(429, "RATE_LIMITED") : web([shopeeResult]),
    );
    expect((await run(half, ALL_SOURCES)).map((p) => p.id)).toEqual(["shopee:1.2"]);

    const mixed = vi.fn(async (url: string) =>
      new URL(url).searchParams.get("q")!.includes("/products") ? failure(429, "RATE_LIMITED") : failure(422, "SUBSCRIPTION_TOKEN_INVALID"),
    );
    const error = (await run(mixed, ALL_SOURCES).catch((e: unknown) => e)) as SearchError;
    expect(error).toBeInstanceOf(SearchError);
    expect(error.rateLimited).toBe(true);
  });

  it("does not retry a rate limit and reports it as one", async () => {
    for (const response of [() => failure(429, "RATE_LIMITED"), () => failure(429, "QUOTA_LIMITED"), () => failure(402, "CREDIT_EXHAUSTED")]) {
      const fetchMock = vi.fn(async () => response());
      const error = await run(fetchMock).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(SearchError);
      expect((error as SearchError).rateLimited).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });

  it("retries once on a server or network error", async () => {
    const flaky = vi.fn().mockResolvedValueOnce(new Response("oops", { status: 503 })).mockResolvedValueOnce(web([shopeeResult]));
    expect(await run(flaky)).toHaveLength(1);
    expect(flaky).toHaveBeenCalledTimes(2);

    const network = vi.fn().mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValueOnce(web([shopeeResult]));
    expect(await run(network)).toHaveLength(1);

    const down = vi.fn(async () => new Response("oops", { status: 500 }));
    const error = await run(down).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SearchError);
    expect((error as SearchError).rateLimited).toBe(false);
    expect(down).toHaveBeenCalledTimes(2);
  });

  it("does not retry a rejected request, and never puts the key in the error", async () => {
    const fetchMock = vi.fn(async () => failure(422, "SUBSCRIPTION_TOKEN_INVALID"));
    const error = (await run(fetchMock).catch((e: unknown) => e)) as SearchError;
    expect(error.message).toBe("Brave responded 422 SUBSCRIPTION_TOKEN_INVALID");
    expect(error.message).not.toContain("test-key");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stops asking for extra snippets when the plan does not include them", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      new URL(url).searchParams.has("extra_snippets") ? failure(400, "OPTION_NOT_IN_PLAN") : web([shopeeResult]),
    );
    const provider = createBraveProvider({ apiKey: "test-key" });
    const options = { sources: ["shopee"] as MarketplaceSource[], fetch: fetchMock as unknown as typeof fetch };
    expect(await provider.search("tumbler", options)).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await provider.search("mug", options)).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("sample results", () => {
  it("puts matches first and links each to a marketplace search", () => {
    const results = sampleShoppingResults("coffee");
    expect(results[0].title).toMatch(/coffee/i);
    expect(results).toHaveLength(10);
    expect(new Set(results.map((p) => p.id)).size).toBe(10);
    expect(results.every((p) => p.merchant === "Shopee" || p.merchant === "Lazada")).toBe(true);
    expect(results.every((p) => /^https:\/\/(shopee\.ph|www\.lazada\.com\.ph)\//.test(p.productUrl!))).toBe(true);
  });
});
