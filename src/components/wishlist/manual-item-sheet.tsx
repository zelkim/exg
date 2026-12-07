"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { InlineMessage } from "@/components/ui/message";
import { Sheet } from "@/components/ui/sheet";
import { PhotoField } from "@/components/wishlist/photo-field";
import { AVATAR_ACCEPT, AVATAR_MAX_BYTES } from "@/features/profile/contract";
import { addManualWishlistItem } from "@/features/wishlist/actions";
import {
  MANUAL_ITEM_FIELDS as F,
  WISHLIST_NOTE_MAX,
  WISHLIST_TITLE_MAX,
  type WishlistItemDTO,
} from "@/features/wishlist/contract";

/** Add something in your own words, with an optional link, price and photo. */
export function ManualItemSheet({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (item: WishlistItemDTO) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function close() {
    setError(null);
    setFieldErrors({});
    onClose();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!String(data.get(F.title) ?? "").trim()) {
      setFieldErrors({ [F.title]: "Say what it is." });
      return;
    }
    const image = data.get(F.image);
    if (image instanceof File && image.size === 0) data.delete(F.image);
    setPending(true);
    setError(null);
    setFieldErrors({});
    const result = await addManualWishlistItem(data);
    setPending(false);
    if (!result.ok) {
      setError(result.error.fieldErrors ? null : result.error.message);
      setFieldErrors(result.error.fieldErrors ?? {});
      return;
    }
    onAdded(result.data);
    close();
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Add your own"
      footer={
        <Button size="lg" type="submit" form="manual-item" pending={pending} pendingLabel="Adding…">
          Add to wishlist
        </Button>
      }
    >
      <form id="manual-item" ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-5 pt-2" noValidate>
        <TextField
          label="What is it?"
          name={F.title}
          required
          maxLength={WISHLIST_TITLE_MAX}
          placeholder="e.g. A really good bag of coffee beans"
          error={fieldErrors[F.title]}
        />
        <TextField
          label="Price (optional)"
          name={F.price}
          prefix="₱"
          inputMode="decimal"
          placeholder="600"
          error={fieldErrors[F.price]}
        />
        <TextField
          label="Link (optional)"
          name={F.url}
          type="url"
          inputMode="url"
          autoCapitalize="none"
          placeholder="https://"
          error={fieldErrors[F.url]}
        />
        <TextArea
          label="Note (optional)"
          name={F.note}
          maxLength={WISHLIST_NOTE_MAX}
          placeholder="Size, colour, or anything that helps"
          error={fieldErrors[F.note]}
        />
        <PhotoField
          name={F.image}
          accept={AVATAR_ACCEPT}
          maxBytes={AVATAR_MAX_BYTES}
          onError={(message) => setFieldErrors((e) => ({ ...e, [F.image]: message ?? "" }))}
        />
        {fieldErrors[F.image] ? <p className="text-footnote text-danger">{fieldErrors[F.image]}</p> : null}
        <InlineMessage>{error}</InlineMessage>
      </form>
    </Sheet>
  );
}
