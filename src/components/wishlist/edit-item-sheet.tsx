"use client";

import { useState } from "react";
import { storeLinkLabel } from "@/components/format";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { InlineMessage } from "@/components/ui/message";
import { Sheet } from "@/components/ui/sheet";
import { ItemThumb } from "@/components/wishlist/item-thumb";
import { updateWishlistItem } from "@/features/wishlist/actions";
import { WISHLIST_NOTE_MAX, WISHLIST_TITLE_MAX, type WishlistItemDTO } from "@/features/wishlist/contract";

/** Edit an item's note (and, for your own items, its name, price and link), or remove it. */
export function EditItemSheet({
  item,
  onClose,
  onSaved,
  onRemove,
}: {
  item: WishlistItemDTO | null;
  onClose: () => void;
  onSaved: (item: WishlistItemDTO) => void;
  onRemove: (item: WishlistItemDTO) => void;
}) {
  // Keep the last item while the sheet animates out.
  const [shown, setShown] = useState(item);
  if (item && item !== shown) setShown(item);

  return (
    <Sheet open={item !== null} onClose={onClose} title="Edit item">
      {shown ? (
        <EditForm key={shown.id} item={shown} onSaved={onSaved} onRemove={onRemove} onClose={onClose} />
      ) : null}
    </Sheet>
  );
}

function EditForm({
  item,
  onSaved,
  onRemove,
  onClose,
}: {
  item: WishlistItemDTO;
  onSaved: (item: WishlistItemDTO) => void;
  onRemove: (item: WishlistItemDTO) => void;
  onClose: () => void;
}) {
  const manual = item.source === "MANUAL";
  const [title, setTitle] = useState(item.title);
  const [price, setPrice] = useState(item.price != null ? String(item.price) : "");
  const [url, setUrl] = useState(item.url ?? "");
  const [note, setNote] = useState(item.note ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (manual && !title.trim()) {
      setFieldErrors({ title: "Say what it is." });
      return;
    }
    const priceValue = price.trim() ? Number(price.replace(/,/g, "")) : null;
    if (manual && priceValue !== null && (Number.isNaN(priceValue) || priceValue < 0)) {
      setFieldErrors({ price: "Enter the price as a number, like 1299." });
      return;
    }
    setPending(true);
    setError(null);
    setFieldErrors({});
    const result = await updateWishlistItem({
      id: item.id,
      note: note.trim() || null,
      ...(manual ? { title: title.trim(), url: url.trim() || null, price: priceValue } : {}),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error.fieldErrors ? null : result.error.message);
      setFieldErrors(result.error.fieldErrors ?? {});
      return;
    }
    onSaved(result.data);
    onClose();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5 pt-2" noValidate>
      {manual ? (
        <>
          <TextField
            label="What is it?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={WISHLIST_TITLE_MAX}
            error={fieldErrors.title}
          />
          <TextField
            label="Price (optional)"
            prefix="₱"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            error={fieldErrors.price}
          />
          <TextField
            label="Link (optional)"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            error={fieldErrors.url}
          />
        </>
      ) : (
        <div className="flex items-center gap-3">
          <ItemThumb src={item.imageUrl} />
          <div className="flex min-w-0 flex-col">
            <p className="line-clamp-2 text-body text-ink">{item.title}</p>
            {item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 self-start text-subhead font-semibold text-accent hover:underline"
              >
                {storeLinkLabel(item.url, item.merchant)}
                <Icon name="arrow-up-right" className="size-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : null}
          </div>
        </div>
      )}
      <TextArea
        label="Note for your Secret Santa"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={WISHLIST_NOTE_MAX}
        placeholder="Size, colour, or anything that helps"
        hint={`${note.length} of ${WISHLIST_NOTE_MAX}`}
        error={fieldErrors.note}
      />
      <InlineMessage>{error}</InlineMessage>
      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" pending={pending} pendingLabel="Saving…">
          Save changes
        </Button>
        <Button variant="destructive" size="lg" icon="trash" onClick={() => onRemove(item)}>
          Remove from wishlist
        </Button>
      </div>
    </form>
  );
}
