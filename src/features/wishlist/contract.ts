import type { Pesos } from "@/features/shared/types";

/**
 * One wishlist per person, shared across every group they are in.
 * Items are returned in the owner's preferred order (most wanted first).
 */
export type WishlistItemDTO = {
  id: string;
  title: string;
  /** Link to the product page, when there is one. */
  url: string | null;
  /** May include centavos, e.g. 1299.5. */
  price: Pesos | null;
  /** App-relative URL (`/api/images/...`). */
  imageUrl: string | null;
  merchant: string | null;
  note: string | null;
  source: "SHOPPING" | "MANUAL";
};

export const WISHLIST_MAX_ITEMS = 50;
export const WISHLIST_TITLE_MAX = 140;
export const WISHLIST_NOTE_MAX = 280;

export type AddFromSearchInput = {
  /** `token` from a ShoppingResultDTO. Opaque and signed by the server. */
  resultToken: string;
  note?: string;
};

/**
 * Manual items are sent as FormData so a photo can ride along.
 * Fields: title (required), url, price, note, image (File, optional, <= 8 MB).
 */
export const MANUAL_ITEM_FIELDS = {
  title: "title",
  url: "url",
  price: "price",
  note: "note",
  image: "image",
} as const;

export type UpdateWishlistItemInput = {
  id: string;
  note?: string | null;
  /** title, url and price can only be changed on MANUAL items. */
  title?: string;
  url?: string | null;
  price?: Pesos | null;
};
