import type { MarketplaceSource } from "./types";

type Marketplace = {
  label: string;
  domain: string;
  /** The path every listing sits under, when there is one. Lets a search ask for listings only. */
  listingPath?: string;
  searchUrl: (query: string) => string;
};

export const MARKETPLACES: Record<MarketplaceSource, Marketplace> = {
  shopee: {
    label: "Shopee",
    domain: "shopee.ph",
    searchUrl: (query) => `https://shopee.ph/search?keyword=${encodeURIComponent(query)}`,
  },
  lazada: {
    label: "Lazada",
    domain: "lazada.com.ph",
    listingPath: "/products",
    searchUrl: (query) => `https://www.lazada.com.ph/catalog/?q=${encodeURIComponent(query)}`,
  },
};

export const ALL_SOURCES = Object.keys(MARKETPLACES) as MarketplaceSource[];

/** The marketplace a hostname belongs to: the domain itself or a subdomain of it. */
export function sourceOfHost(hostname: string): MarketplaceSource | null {
  const host = hostname.toLowerCase();
  for (const source of ALL_SOURCES) {
    const { domain } = MARKETPLACES[source];
    if (host === domain || host.endsWith(`.${domain}`)) return source;
  }
  return null;
}

/** /products/stanley-quencher-i5106569264.html and ...-i5106569264-s29384756.html -> "5106569264". */
export function parseLazadaItemId(pathname: string): string | null {
  return pathname.match(/-i(\d+)(?:-s\d+)?\.html$/i)?.[1] ?? null;
}

/** /Instax-Mini-12-i.52377417.18435112345 and /product/52377417/18435112345 -> "52377417.18435112345" (shop.item). */
export function parseShopeeItemId(pathname: string): string | null {
  const match = pathname.match(/-i\.(\d+)\.(\d+)\/?$/) ?? pathname.match(/^\/product\/(\d+)\/(\d+)\/?$/);
  return match ? `${match[1]}.${match[2]}` : null;
}

const ITEM_ID: Record<MarketplaceSource, (pathname: string) => string | null> = {
  shopee: parseShopeeItemId,
  lazada: parseLazadaItemId,
};

export type Listing = {
  source: MarketplaceSource;
  itemId: string;
  id: string;
  url: string;
  /** The product name spelled out in the URL, when the marketplace does that (Shopee). */
  slugTitle: string | null;
};

/** "/Stanley-Quencher-H2.0-Tumbler-40oz.-i.175040000.2247" -> "Stanley Quencher H2.0 Tumbler 40oz." */
function shopeeSlugTitle(pathname: string): string | null {
  const slug = pathname.match(/^\/(.+)-i\.\d+\.\d+\/?$/)?.[1];
  if (!slug) return null;
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    // Keep the raw slug: a stray % is better than no title.
  }
  const title = decoded.replace(/-+/g, " ").replace(/\s+/g, " ").trim();
  return title || null;
}

/**
 * Reads a search result URL as a product listing. Null for other sites and for
 * the marketplaces' own non-product pages (search, category, shop, campaign):
 * only a listing URL carries an item id.
 */
export function parseListing(rawUrl: unknown): Listing | null {
  if (typeof rawUrl !== "string") return null;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const source = sourceOfHost(url.hostname);
  if (!source) return null;
  const itemId = ITEM_ID[source](url.pathname);
  if (!itemId) return null;
  // Tracking parameters dropped; the path alone identifies the listing.
  return {
    source,
    itemId,
    id: `${source}:${itemId}`,
    url: `https://${url.host}${url.pathname}`,
    slugTitle: source === "shopee" ? shopeeSlugTitle(url.pathname) : null,
  };
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Search-index text as plain text: no highlight tags, entities decoded, single spaces. */
export function plainText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
      if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? whole;
      const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : whole;
    })
    .replace(/\s+/g, " ")
    .trim();
}

const SITE_SUFFIX = /\s*[|\-–—:]\s*(?:shopee|lazada)(?:\s*(?:philippines|ph)|\.com\.ph|\.ph)?\s*$/i;
const DANGLING_SEPARATOR = /\s*[|–—]\s*$/;
const SALES_SUFFIX = /\s*[|\-–—:]\s*(?:buy|shop)\b[^|]*\bonline\b[^|]*$/i;

/** A page title as a product name: "Instax Mini 12 | Shopee Philippines" -> "Instax Mini 12". */
export function cleanTitle(raw: unknown): string {
  let title = plainText(raw);
  for (let previous = ""; previous !== title; ) {
    previous = title;
    title = title.replace(SITE_SUFFIX, "").replace(SALES_SUFFIX, "").replace(DANGLING_SEPARATOR, "").trim();
  }
  return title;
}

/** True when a search index cut the title short ("Stanley Quencher H2.0 FlowState™ Insulated ..."). */
export const isTruncated = (title: string) => /(\.\.\.|…)$/.test(title);
