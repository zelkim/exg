import { Icon } from "@/components/icon";
import { Illustration } from "@/components/illustration";
import { formatPesos, storeLinkLabel } from "@/components/format";
import { ItemThumb } from "@/components/wishlist/item-thumb";
import type { WishlistItemDTO } from "@/features/wishlist/contract";

/** Someone else's wishlist, read-only, in their order. */
export function RecipientWishlist({ name, items }: { name: string; items: WishlistItemDTO[] }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-8 text-center shadow-[var(--shadow-card)]">
        <Illustration name="empty-wishlist" className="size-28 text-ink-3" />
        <h3 className="font-display text-title text-ink">Nothing on {name}’s list yet</h3>
        <p className="max-w-[34ch] text-subhead text-ink-2">
          Their wishlist shows up here the moment they add to it. Until then, think about what they’d never buy
          for themselves.
        </p>
      </div>
    );
  }
  return (
    <ol className="flex flex-col overflow-hidden rounded-card bg-surface shadow-[var(--shadow-card)] [&>li+li]:border-t [&>li+li]:border-separator">
      {items.map((item, index) => (
        <li key={item.id} className="flex gap-3 px-4 py-3.5">
          <ItemThumb src={item.imageUrl} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-body break-words text-ink">
              <span className="sr-only">Number {index + 1}: </span>
              {item.title}
            </p>
            <p className="text-subhead text-ink-2">
              {[item.price != null ? formatPesos(item.price) : null, item.merchant].filter(Boolean).join(" · ") ||
                "No price given"}
            </p>
            {item.note ? <p className="mt-1 text-subhead text-ink italic">“{item.note}”</p> : null}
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
  );
}
