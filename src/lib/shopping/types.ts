/** The marketplaces search covers. Add one here and in MARKETPLACES to support it. */
export type MarketplaceSource = "shopee" | "lazada";

/** A product listing normalised from a search provider (or the built-in samples). */
export type ShoppingProduct = {
  /** Stable across searches: `${source}:${itemId}`. Used to drop duplicates. */
  id: string;
  title: string;
  /** Pesos, best effort. Providers that read a web index only see the price a page showed when it was crawled. */
  price: number | null;
  /** The price as shown to people, e.g. "₱1,299.00". */
  priceText: string | null;
  /** The marketplace's name, e.g. "Shopee". */
  merchant: string | null;
  thumbnailUrl: string | null;
  /** The listing itself. */
  productUrl: string | null;
  rating: number | null;
  reviews: number | null;
  /** The listing's search snippet, as plain text. Absent from results cached before it was added. */
  description?: string | null;
};

export type ProviderOptions = { sources: MarketplaceSource[]; fetch?: typeof fetch };

/**
 * Where listings come from. Brave's web index is the only provider today;
 * a marketplace's own API (Shopee Affiliate, Lazada Open Platform) can be added
 * as another implementation without touching the service or the route.
 */
export interface SearchProvider {
  readonly name: string;
  /** Throws SearchError on upstream failure. */
  search(query: string, options: ProviderOptions): Promise<ShoppingProduct[]>;
}

export class SearchError extends Error {
  constructor(
    message: string,
    /** True when the provider refused the request for rate or quota reasons. */
    readonly rateLimited = false,
  ) {
    super(message);
  }
}
