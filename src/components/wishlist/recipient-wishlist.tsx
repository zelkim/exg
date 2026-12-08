"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Illustration } from "@/components/illustration";
import { formatPesos, storeLinkLabel } from "@/components/format";
import { wishlistItemDetails } from "@/components/wishlist/item-details";
import { ItemLightbox } from "@/components/wishlist/item-lightbox";
import { ItemThumb } from "@/components/wishlist/item-thumb";
import type { WishlistItemDTO } from "@/features/wishlist/contract";

/**
 * Someone else's wishlist, read-only, in their order. Tap an item for its
 * picture and details. `emptyAction` sits under the empty state (the
 * anonymous reminder).
 */
export function RecipientWishlist({
  name,
  items,
  emptyAction,
}: {
  name: string;
  items: WishlistItemDTO[];
  emptyAction?: ReactNode;
}) {
  const [viewing, setViewing] = useState<number | null>(null);
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-8 text-center shadow-[var(--shadow-card)]">
        <Illustration name="empty-wishlist" className="size-28 text-ink-3" />
        <h3 className="font-display text-title text-ink">Nothing on {name}’s list yet</h3>
        <p className="max-w-[34ch] text-subhead text-ink-2">
          Their wishlist shows up here the moment they add to it. Until then, think about what they’d never buy
          for themselves.
        </p>
        {emptyAction ? <div className="mt-1 w-full">{emptyAction}</div> : null}
      </div>
    );
  }
  return (
    <>
      <ol className="flex flex-col overflow-hidden rounded-card bg-surface shadow-[var(--shadow-card)] [&>li+li]:border-t [&>li+li]:border-separator">
        {items.map((item, index) => (
          <li key={item.id} className="flex flex-col px-4 py-3.5">
            <button
              type="button"
              onClick={() => setViewing(index)}
              aria-label={`Number ${index + 1}: ${item.title}. View picture and details`}
              className="pressable -m-1.5 flex gap-3 rounded-xl p-1.5 text-left hover:bg-fill/50"
            >
              <ItemThumb src={item.imageUrl} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-body break-words text-ink">{item.title}</span>
                <span className="text-subhead text-ink-2">
                  {[item.price != null ? formatPesos(item.price) : null, item.merchant].filter(Boolean).join(" · ") ||
                    "No price given"}
                </span>
                {item.note ? <span className="mt-1 text-subhead text-ink italic">“{item.note}”</span> : null}
              </span>
            </button>
            <div className="flex flex-col pl-[68px]">
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start rounded-control px-1 text-subhead font-semibold text-accent hover:underline"
                >
                  {storeLinkLabel(item.url, item.merchant)}
                  <Icon name="arrow-up-right" className="size-4" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      <ItemLightbox
        content={
          viewing !== null && items[viewing]
            ? wishlistItemDetails(items[viewing], { owner: name, position: viewing + 1, total: items.length })
            : null
        }
        onClose={() => setViewing(null)}
      />
    </>
  );
}
