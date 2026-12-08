import { formatPesos, storeLinkLabel } from "@/components/format";
import type { LightboxContent, LightboxFact } from "@/components/wishlist/item-lightbox";
import type { ShoppingResultDTO } from "@/features/shopping/contract";
import type { WishlistItemDTO } from "@/features/wishlist/contract";

const ordinal = (n: number) => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
};

const rating = (value: number, reviews: number | null) =>
  `${value.toFixed(1)} out of 5${reviews ? ` · ${reviews.toLocaleString("en-PH")} reviews` : ""}`;

/** Everything a store search returns about one listing. */
export function searchResultDetails(result: ShoppingResultDTO, { sample }: { sample: boolean }): LightboxContent {
  const facts: LightboxFact[] = [];
  if (result.merchant) facts.push({ label: "Store", value: result.merchant });
  if (result.rating) facts.push({ label: "Rating", value: rating(result.rating, result.reviews) });
  return {
    title: result.title,
    image: result.thumbnailUrl,
    price: result.priceText,
    priceHint: sample
      ? "A sample result. Live store search isn’t connected yet."
      : "A guide from the search listing. Sale prices and vouchers can make it lower.",
    facts,
    passage: result.description ? { label: "From the listing", text: result.description } : undefined,
    link: result.productUrl ? { url: result.productUrl, label: storeLinkLabel(result.productUrl, result.merchant) } : undefined,
  };
}

/**
 * A saved wishlist item. `owner` is null for your own list, or the name of
 * the person whose list it is. `position` is its place in that list, 1-based.
 */
export function wishlistItemDetails(
  item: WishlistItemDTO,
  { owner, position, total }: { owner: string | null; position: number; total: number },
): LightboxContent {
  const facts: LightboxFact[] = [];
  if (item.merchant) facts.push({ label: "Store", value: item.merchant });
  facts.push({
    label: "On the list",
    value: position === 1 ? `Most wanted, of ${total}` : `${ordinal(position)} of ${total}`,
  });
  facts.push({
    label: "Added",
    value: item.source === "SHOPPING" ? "From a store search" : owner ? "In their own words" : "In your own words",
  });
  return {
    title: item.title,
    image: item.imageUrl,
    price: item.price != null ? formatPesos(item.price) : null,
    facts,
    passage: item.note ? { label: owner ? `${owner}’s note` : "Your note", text: item.note } : undefined,
    link: item.url ? { url: item.url, label: storeLinkLabel(item.url, item.merchant) } : undefined,
  };
}
