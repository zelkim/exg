import { env } from "./env";

/** A shopping result normalised from Serper (or the built-in samples). */
export type ShoppingProduct = {
  title: string;
  price: number | null;
  priceText: string | null;
  merchant: string | null;
  thumbnailUrl: string | null;
  productUrl: string | null;
  rating: number | null;
  reviews: number | null;
};

export class SerpError extends Error {}

type FetchFn = typeof fetch;

const httpUrl = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
};
const text = (value: unknown, max = 300) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** "₱1,299.50" -> 1299.5. Takes the first number, so "₱999 now" also works. */
export function parsePrice(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
  if (typeof value !== "string") return null;
  const match = value.match(/\d[\d,]*(?:\.\d+)?/);
  if (!match) return null;
  const amount = Number(match[0].replace(/,/g, ""));
  return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : null;
}

/** A Google Shopping search for the title: the link of last resort, so every result has one. */
export const googleShoppingUrl = (title: string) =>
  `https://www.google.com/search?tbm=shop&gl=ph&q=${encodeURIComponent(title)}`;

/** Maps one entry of Serper's `shopping` array. Null when it has no title. */
export function normaliseSerperResult(raw: Record<string, unknown>): ShoppingProduct | null {
  const title = text(raw.title, 300);
  if (!title) return null;
  return {
    title,
    price: parsePrice(raw.price),
    priceText: text(raw.price, 40),
    merchant: text(raw.source, 80),
    thumbnailUrl: httpUrl(raw.imageUrl),
    // Serper links to Google's page for the product, and sometimes to nothing.
    productUrl: httpUrl(raw.link) ?? googleShoppingUrl(title),
    rating: num(raw.rating),
    reviews: num(raw.ratingCount),
  };
}

/** Google Shopping, Philippines, via Serper.dev. Throws SerpError on upstream failure. */
export async function searchGoogleShopping(
  query: string,
  options: { apiKey: string; fetch?: FetchFn; limit?: number },
): Promise<ShoppingProduct[]> {
  const limit = options.limit ?? 20;
  let response: Response;
  try {
    response = await (options.fetch ?? fetch)("https://google.serper.dev/shopping", {
      method: "POST",
      headers: { "X-API-KEY": options.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ q: query, gl: "ph", hl: "en", num: limit }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new SerpError(`Serper request failed: ${(error as Error).message}`);
  }
  if (!response.ok) throw new SerpError(`Serper responded ${response.status}`);
  const json = (await response.json()) as { shopping?: Record<string, unknown>[] };
  return (json.shopping ?? [])
    .map(normaliseSerperResult)
    .filter((r): r is ShoppingProduct => r !== null)
    .slice(0, limit);
}

const squash = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const SECOND_LEVEL = new Set(["com", "co", "net", "org", "gov", "edu"]);

/**
 * True when the hostname's own name matches the merchant: "Lazada Philippines"
 * and www.lazada.com.ph, "Toy Kingdom" and toykingdom.ph, "desertcart.com.sa"
 * and www.desertcart.com.sa. Only the registrable label is compared, so a
 * merchant called "Online Store" does not match every .online domain.
 */
export function hostMatchesMerchant(hostname: string, merchant: string): boolean {
  const labels = hostname.toLowerCase().split(".");
  labels.pop();
  if (labels.length > 1 && SECOND_LEVEL.has(labels[labels.length - 1])) labels.pop();
  const site = squash(labels[labels.length - 1] ?? "");
  const name = squash(merchant);
  if (site.length < 3 || name.length < 3) return false;
  return name.includes(site) || site.includes(name);
}

const LISTING_SEGMENTS = new Set(["tag", "tags", "search", "brand", "brands", "collection", "collections", "category", "categories", "catalog", "c", "s", "shop"]);
const LOCALE_SEGMENT = /^[a-z]{2}(-[a-z]{2})?$/i;

/** Home, search, tag, brand and category pages: on the store's site, but not a product. */
export function isListingPath(pathname: string): boolean {
  const segments = pathname.toLowerCase().split("/").filter(Boolean);
  if (segments[0] && LOCALE_SEGMENT.test(segments[0])) segments.shift();
  if (segments.length === 0) return true;
  // Shopify-style /collections/<name>/products/<item> is a product page.
  if (segments.includes("products") || segments.includes("product")) return false;
  return LISTING_SEGMENTS.has(segments[0]);
}

/**
 * Finds the product's page on the merchant's own site with one web search
 * (1 Serper credit). Null when there is no merchant, nothing on the merchant's
 * domain looks like a product page, or the lookup fails: callers fall back to
 * the Google link.
 */
export async function findStorePage(
  product: { title: string; merchant: string | null },
  options: { apiKey: string; fetch?: FetchFn },
): Promise<string | null> {
  const merchant = product.merchant;
  if (!merchant) return null;
  try {
    const response = await (options.fetch ?? fetch)("https://google.serper.dev/search", {
      method: "POST",
      headers: { "X-API-KEY": options.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ q: `${product.title} ${merchant}`, gl: "ph", hl: "en", num: 10 }),
      signal: AbortSignal.timeout(4_000),
    });
    if (!response.ok) return null;
    const json = (await response.json()) as { organic?: { link?: unknown }[] };
    for (const result of json.organic ?? []) {
      const link = httpUrl(result.link);
      if (!link) continue;
      const url = new URL(link);
      if (hostMatchesMerchant(url.hostname, merchant) && !isListingPath(url.pathname)) return link;
    }
    return null;
  } catch {
    return null;
  }
}

const SAMPLES: ShoppingProduct[] = [
  { title: "Anker Soundcore Life Q30 Wireless Headphones", price: 3495, priceText: "₱3,495.00", merchant: "Lazada", rating: 4.7, reviews: 1820 },
  { title: "Stanley Quencher H2.0 FlowState Tumbler 40oz", price: 2790, priceText: "₱2,790.00", merchant: "Shopee", rating: 4.8, reviews: 960 },
  { title: "Moleskine Classic Notebook, Large, Ruled, Black", price: 1250, priceText: "₱1,250.00", merchant: "Fully Booked", rating: 4.6, reviews: 412 },
  { title: "Kindle Paperwhite (16 GB) 7\" Display", price: 8990, priceText: "₱8,990.00", merchant: "Digital Walker", rating: 4.8, reviews: 3054 },
  { title: "LEGO Botanicals Bouquet of Roses 10328", price: 3299, priceText: "₱3,299.00", merchant: "Toy Kingdom", rating: 4.9, reviews: 721 },
  { title: "Fujifilm Instax Mini 12 Instant Camera", price: 4499, priceText: "₱4,499.00", merchant: "Lazada", rating: 4.7, reviews: 2210 },
  { title: "Specialty Coffee Beans, Benguet Arabica 250g", price: 520, priceText: "₱520.00", merchant: "Shopee", rating: 4.8, reviews: 188 },
  { title: "Uniqlo HEATTECH Crew Neck Long Sleeve T-Shirt", price: 790, priceText: "₱790.00", merchant: "Uniqlo PH", rating: 4.5, reviews: 640 },
  { title: "JBL Go 4 Portable Bluetooth Speaker", price: 2999, priceText: "₱2,999.00", merchant: "Abenson", rating: 4.6, reviews: 530 },
  { title: "Scented Soy Candle Gift Set (3 pcs)", price: 899, priceText: "₱899.00", merchant: "Shopee", rating: 4.4, reviews: 97 },
].map((s) => ({
  ...s,
  thumbnailUrl: null,
  productUrl: googleShoppingUrl(s.title),
}));

/** Labelled sample results for when SERPER_API_KEY is not set: matches first, then the rest. */
export function sampleShoppingResults(query: string): ShoppingProduct[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const score = (p: ShoppingProduct) => words.filter((w) => p.title.toLowerCase().includes(w)).length;
  return SAMPLES.map((p, i) => ({ p, i, s: score(p) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map(({ p }) => p);
}

export const serperConfigured = () => Boolean(env.serperApiKey);
