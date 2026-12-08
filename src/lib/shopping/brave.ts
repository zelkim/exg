import { MARKETPLACES, cleanTitle, isTruncated, parseListing, plainText } from "./marketplaces";
import { formatPesoPrice, parsePesoPrice } from "./price";
import { SearchError, type MarketplaceSource, type ProviderOptions, type SearchProvider, type ShoppingProduct } from "./types";

const ENDPOINT = "https://api.search.brave.com/res/v1/web/search";
/** Brave's maximum per request. */
const PAGE_SIZE = 20;
const TIMEOUT_MS = 5_000;

type FetchFn = typeof fetch;
type Raw = Record<string, unknown>;

const record = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null);
const finite = (value: unknown): number | null => {
  const n = typeof value === "string" ? Number(value.replace(/,/g, "")) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};

const OPERATOR = /(^|\s)[+-]?(?:site|intitle|inbody|inpage|inurl|filetype|ext|lang|loc):\S*/gi;

/**
 * What the caller typed, with search operators removed so a query cannot
 * escape the marketplace restriction ("site:evil.example", "-lazada", "a OR b").
 */
export function sanitiseQuery(query: string): string {
  return query
    .replace(OPERATOR, " ")
    .replace(/["()]/g, " ")
    .replace(/(^|\s)[+-]+(?=\S)/g, "$1")
    .replace(/(^|\s)(?:OR|AND|NOT)(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "(site:shopee.ph OR site:lazada.com.ph) instax mini 12", or a single site: for one source. */
export function buildBraveQuery(query: string, sources: MarketplaceSource[]): string {
  const sites = sources.map((source) => `site:${MARKETPLACES[source].domain}`);
  return `${sites.length > 1 ? `(${sites.join(" OR ")})` : sites[0]} ${query}`;
}

/**
 * The searches one query turns into, each a paid request:
 *
 * 1. Every marketplace at once. Brave ranks shop and tag pages highly here,
 *    and those carry product clusters, the only reliable source of prices.
 * 2. One per marketplace whose listings share a path ("site:lazada.com.ph/products"),
 *    which returns listings only. Without it a query can come back as three
 *    listings and seventeen category pages.
 */
export function buildBraveQueries(query: string, sources: MarketplaceSource[]): string[] {
  const scoped = sources
    .filter((source) => MARKETPLACES[source].listingPath)
    .map((source) => `site:${MARKETPLACES[source].domain}${MARKETPLACES[source].listingPath} ${query}`);
  return [buildBraveQuery(query, sources), ...scoped];
}

/**
 * A price from schema.org data Brave lifted off the page: more trustworthy than
 * snippet text. A bare number is taken as pesos, since every listing is on a
 * Philippine marketplace.
 */
function structuredPrice(product: Raw | null): number | null {
  if (!product) return null;
  const offers = Array.isArray(product.offers) ? product.offers : [];
  for (const entry of offers) {
    const offer = record(entry);
    const price = offer?.priceCurrency === "PHP" ? finite(offer.price) : null;
    if (price !== null) return parsePesoPrice([`PHP ${price}`]);
  }
  if (offers.length > 0) return null; // Priced, but not in pesos.
  const bare = finite(product.price);
  return bare !== null ? parsePesoPrice([`PHP ${bare}`]) : parsePesoPrice([product.price]);
}

function structuredRating(raw: Raw): { rating: number | null; reviews: number | null } {
  const rating = record(raw.rating) ?? record(record(raw.product)?.rating);
  const value = finite(rating?.ratingValue);
  const best = finite(rating?.bestRating) ?? 5;
  if (value === null || value <= 0 || best <= 0) return { rating: null, reviews: null };
  // Normalised to a five-point scale, which is what the app shows.
  return { rating: Math.round((value / best) * 50) / 10, reviews: finite(rating?.reviewCount) };
}

/** A real picture of the product. Brave marks site logos, which are not. */
function thumbnailOf(raw: Raw): string | null {
  const thumbnail = record(raw.thumbnail);
  if (!thumbnail || thumbnail.logo === true || typeof thumbnail.src !== "string") return null;
  return thumbnail.src.startsWith("https://") ? thumbnail.src : null;
}

/** A search snippet worth showing: plain text, whitespace tidied, at most 400 characters. */
function snippetOf(value: unknown): string | null {
  const text = plainText(value).replace(/\s+/g, " ").trim();
  if (text.length < 12) return null;
  return text.length > 400 ? `${text.slice(0, 399).trimEnd()}…` : text;
}

const priced = (price: number | null) => ({ price, priceText: price === null ? null : formatPesoPrice(price) });

/** Maps one entry of Brave's `web.results`. Null unless it is a product listing on a configured marketplace. */
export function mapBraveResult(raw: Raw, sources: readonly MarketplaceSource[]): ShoppingProduct | null {
  const listing = parseListing(raw.url);
  if (!listing || !sources.includes(listing.source)) return null;
  let title = cleanTitle(raw.title);
  // Brave cuts long titles short; Shopee spells the full name out in the URL.
  if (listing.slugTitle && (!title || isTruncated(title))) title = listing.slugTitle;
  if (!title) return null;
  const snippets = Array.isArray(raw.extra_snippets) ? raw.extra_snippets : [];
  return {
    id: listing.id,
    title: title.slice(0, 300),
    ...priced(structuredPrice(record(raw.product)) ?? parsePesoPrice([raw.title, raw.description, ...snippets].map(plainText))),
    merchant: MARKETPLACES[listing.source].label,
    thumbnailUrl: thumbnailOf(raw),
    productUrl: listing.url,
    ...structuredRating(raw),
    description: snippetOf(raw.description),
  };
}

/** The words of a query that can tell one product from another. */
const queryWords = (query: string) => query.toLowerCase().split(/\s+/).filter((word) => word.length > 1);

/**
 * Shop, brand and tag pages are not listings, but Brave attaches the products
 * it found on them as a `product_cluster`: name, listing URL, peso price and
 * picture. They are the best source of prices, so they are kept, limited to
 * the ones that match the query, since a shop page lists everything it sells:
 * every word of a one- or two-word query, and all but one of a longer one.
 */
export function mapProductCluster(raw: Raw, sources: readonly MarketplaceSource[], query: string): ShoppingProduct[] {
  const cluster = Array.isArray(raw.product_cluster) ? raw.product_cluster : [];
  const words = queryWords(query);
  const needed = words.length <= 2 ? words.length : words.length - 1;
  const products: ShoppingProduct[] = [];
  for (const entry of cluster) {
    const item = record(entry);
    const listing = parseListing(item?.url);
    if (!item || !listing || !sources.includes(listing.source)) continue;
    const title = cleanTitle(item.name);
    if (!title) continue;
    const lower = title.toLowerCase();
    if (words.filter((word) => lower.includes(word)).length < needed) continue;
    products.push({
      id: listing.id,
      title: title.slice(0, 300),
      ...priced(structuredPrice(item)),
      merchant: MARKETPLACES[listing.source].label,
      thumbnailUrl: thumbnailOf(item),
      productUrl: listing.url,
      rating: null,
      reviews: null,
      description: snippetOf(item.description),
    });
  }
  return products;
}

/**
 * Brave's order, without duplicates. When a listing turns up twice (as a
 * result and inside a cluster) the two are merged, so a price or picture from
 * either is kept. Listings with a picture come first: the ones without are
 * mostly Shopee pages Brave could not read, and are the weakest results.
 */
export function mergeProducts(products: ShoppingProduct[]): ShoppingProduct[] {
  const byId = new Map<string, ShoppingProduct>();
  for (const product of products) {
    const existing = byId.get(product.id);
    if (!existing) {
      byId.set(product.id, { ...product });
      continue;
    }
    if (existing.price === null) Object.assign(existing, priced(product.price));
    existing.thumbnailUrl ??= product.thumbnailUrl;
    existing.rating ??= product.rating;
    existing.reviews ??= product.reviews;
    existing.description ??= product.description;
  }
  const merged = [...byId.values()];
  return [...merged.filter((p) => p.thumbnailUrl), ...merged.filter((p) => !p.thumbnailUrl)];
}

type Attempt = { ok: true; results: Raw[] } | { ok: false; error: SearchError; retry: boolean; optionNotInPlan: boolean };

export function createBraveProvider(config: { apiKey: string }): SearchProvider {
  // Extra snippets widen the text a price can be read from, but not every plan
  // includes them. Turned off for the life of the process once Brave says so.
  let extraSnippets = true;

  async function attempt(query: string, fetchImpl: FetchFn): Promise<Attempt> {
    const params = new URLSearchParams({
      q: query,
      country: "PH",
      search_lang: "en",
      count: String(PAGE_SIZE),
      offset: "0",
      safesearch: "moderate",
      result_filter: "web",
      text_decorations: "false",
      // A "corrected" query could rewrite the site: restriction.
      spellcheck: "false",
    });
    if (extraSnippets) params.set("extra_snippets", "true");

    let response: Response;
    try {
      // Only our own headers: nothing from the caller's request is forwarded.
      response = await fetchImpl(`${ENDPOINT}?${params}`, {
        headers: { accept: "application/json", "x-subscription-token": config.apiKey },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      return { ok: false, error: new SearchError(`Brave request failed: ${(error as Error).name}`), retry: true, optionNotInPlan: false };
    }
    if (response.ok) {
      const json = record(await response.json().catch(() => null));
      const results = record(json?.web)?.results;
      return { ok: true, results: Array.isArray(results) ? results.map(record).filter((r): r is Raw => r !== null) : [] };
    }
    const body = record(await response.json().catch(() => null));
    const code = String(record(body?.error)?.code ?? "");
    const limited = response.status === 429 || code === "RATE_LIMITED" || code === "QUOTA_LIMITED" || code === "CREDIT_EXHAUSTED";
    return {
      ok: false,
      // The status and Brave's error code only: never the key or the request.
      error: new SearchError(`Brave responded ${response.status}${code ? ` ${code}` : ""}`, limited),
      retry: response.status >= 500,
      optionNotInPlan: code === "OPTION_NOT_IN_PLAN",
    };
  }

  /** One retry on a network error or 5xx. Rate limits are returned, not retried. */
  async function request(query: string, fetchImpl: FetchFn): Promise<Raw[]> {
    let result = await attempt(query, fetchImpl);
    if (!result.ok && result.optionNotInPlan && extraSnippets) {
      extraSnippets = false;
      result = await attempt(query, fetchImpl);
    } else if (!result.ok && result.retry) {
      result = await attempt(query, fetchImpl);
    }
    if (!result.ok) throw result.error;
    return result.results;
  }

  return {
    name: "brave",
    async search(query: string, options: ProviderOptions): Promise<ShoppingProduct[]> {
      if (options.sources.length === 0) return [];
      const fetchImpl = options.fetch ?? fetch;
      const settled = await Promise.allSettled(buildBraveQueries(query, options.sources).map((q) => request(q, fetchImpl)));
      const pages = settled.flatMap((outcome) => (outcome.status === "fulfilled" ? [outcome.value] : []));
      if (pages.length === 0) {
        // Every request failed. A rate limit is the more useful thing to report.
        const errors = settled.flatMap((outcome) => (outcome.status === "rejected" ? [outcome.reason as unknown] : []));
        throw errors.find((error) => error instanceof SearchError && error.rateLimited) ?? errors[0];
      }
      return mergeProducts(
        pages.flat().flatMap((entry) => {
          const listing = mapBraveResult(entry, options.sources);
          return listing ? [listing] : mapProductCluster(entry, options.sources, query);
        }),
      );
    },
  };
}
