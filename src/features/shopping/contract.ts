import type { Pesos } from "@/features/shared/types";

/**
 * One Shopee or Lazada (Philippines) listing found by search.
 * GET /api/shopping/search?q=<query> returns ShoppingSearchResponse.
 */
export type ShoppingResultDTO = {
  /** Opaque, server-signed. Pass to addWishlistItemFromSearch. */
  token: string;
  title: string;
  price: Pesos | null;
  /** Price as displayed by the store, e.g. "₱1,299.00". */
  priceText: string | null;
  merchant: string | null;
  /** Remote thumbnail. Only for the search sheet; saved items get their own copy. */
  thumbnailUrl: string | null;
  productUrl: string | null;
  rating: number | null;
  reviews: number | null;
  /** The listing's search snippet, as plain text. Shown in the item details only. */
  description: string | null;
};

export type ShoppingSearchResponse =
  | {
      ok: true;
      query: string;
      results: ShoppingResultDTO[];
      /** True when BRAVE_API_KEY is not set and these are built-in sample results. */
      sample: boolean;
    }
  | { ok: false; error: { code: "VALIDATION" | "UNAUTHENTICATED" | "RATE_LIMITED" | "UPSTREAM"; message: string } };

export const SHOPPING_QUERY_MIN = 2;
export const SHOPPING_QUERY_MAX = 80;
