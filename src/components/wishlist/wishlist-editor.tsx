"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Illustration } from "@/components/illustration";
import { formatPesos } from "@/components/format";
import { spring } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { InlineMessage } from "@/components/ui/message";
import { EditItemSheet } from "@/components/wishlist/edit-item-sheet";
import { wishlistItemDetails } from "@/components/wishlist/item-details";
import { ItemLightbox } from "@/components/wishlist/item-lightbox";
import { ItemThumb } from "@/components/wishlist/item-thumb";
import { ManualItemSheet } from "@/components/wishlist/manual-item-sheet";
import { SearchSheet } from "@/components/wishlist/search-sheet";
import { removeWishlistItem, reorderWishlist } from "@/features/wishlist/actions";
import { WISHLIST_MAX_ITEMS, type WishlistItemDTO } from "@/features/wishlist/contract";

const UNDO_MS = 5000;

const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

type PendingRemoval = { item: WishlistItemDTO; index: number };

/**
 * Your wishlist: drag (or keyboard) to reorder, tap a picture to see it full
 * size with its details, tap a row to edit it, add from store search or by
 * hand, remove with a five-second undo.
 */
export function WishlistEditor({ initialItems }: { initialItems: WishlistItemDTO[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [synced, setSynced] = useState(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"search" | "manual" | null>(null);
  const [editing, setEditing] = useState<WishlistItemDTO | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [removal, setRemoval] = useState<PendingRemoval | null>(null);
  const removalTimer = useRef<number | null>(null);

  // Take fresh server data after router.refresh(), keeping a pending removal hidden.
  if (initialItems !== synced) {
    setSynced(initialItems);
    setItems(removal ? initialItems.filter((i) => i.id !== removal.item.id) : initialItems);
  }

  const commitRemoval = useCallback(
    async (pending: PendingRemoval) => {
      const result = await removeWishlistItem({ id: pending.item.id });
      if (!result.ok) {
        setItems((current) => {
          const next = [...current];
          next.splice(Math.min(pending.index, next.length), 0, pending.item);
          return next;
        });
        setError(`Couldn’t remove “${pending.item.title}”. ${result.error.message}`);
        return;
      }
      router.refresh();
    },
    [router],
  );

  // Leaving the page commits a pending removal rather than dropping it.
  const removalRef = useRef(removal);
  useEffect(() => {
    removalRef.current = removal;
  });
  useEffect(
    () => () => {
      if (removalTimer.current) window.clearTimeout(removalTimer.current);
      if (removalRef.current) void removeWishlistItem({ id: removalRef.current.item.id });
    },
    [],
  );

  function remove(item: WishlistItemDTO) {
    if (removal) {
      if (removalTimer.current) window.clearTimeout(removalTimer.current);
      void commitRemoval(removal);
    }
    const index = items.findIndex((i) => i.id === item.id);
    const pending = { item, index };
    setItems((current) => current.filter((i) => i.id !== item.id));
    setRemoval(pending);
    setError(null);
    removalTimer.current = window.setTimeout(() => {
      setRemoval(null);
      void commitRemoval(pending);
    }, UNDO_MS);
  }

  function undo() {
    if (!removal) return;
    if (removalTimer.current) window.clearTimeout(removalTimer.current);
    setItems((current) => {
      const next = [...current];
      next.splice(Math.min(removal.index, next.length), 0, removal.item);
      return next;
    });
    setRemoval(null);
  }

  function added(item: WishlistItemDTO) {
    setItems((current) => [...current, item]);
    router.refresh();
  }

  function updated(item: WishlistItemDTO) {
    setItems((current) => current.map((i) => (i.id === item.id ? item : i)));
    router.refresh();
  }

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const before = items;
    const next = arrayMove(items, items.findIndex((i) => i.id === active.id), items.findIndex((i) => i.id === over.id));
    setItems(next);
    setError(null);
    const result = await reorderWishlist({ orderedIds: next.map((i) => i.id) });
    if (!result.ok) {
      setItems(before);
      setError(`Couldn’t save the new order. ${result.error.message}`);
    } else {
      router.refresh();
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const title = (id: string | number) => items.find((i) => i.id === id)?.title ?? "Item";
  const position = (id: string | number) => items.findIndex((i) => i.id === id) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Picked up ${title(active.id)}. It is number ${position(active.id)} of ${items.length}.`,
    onDragOver: ({ active, over }) =>
      over ? `${title(active.id)} moved to number ${position(over.id)} of ${items.length}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `${title(active.id)} dropped at number ${position(over.id)} of ${items.length}.` : undefined,
    onDragCancel: ({ active }) => `Reordering cancelled. ${title(active.id)} stays at number ${position(active.id)}.`,
  };

  const full = items.length >= WISHLIST_MAX_ITEMS;
  const viewingIndex = viewingId ? items.findIndex((i) => i.id === viewingId) : -1;
  const dndId = useId();

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2">
        <Button icon="search" onClick={() => setSheet("search")} disabled={full} className="px-3 whitespace-nowrap">
          Search stores
        </Button>
        <Button
          variant="secondary"
          icon="plus"
          onClick={() => setSheet("manual")}
          disabled={full}
          className="px-3 whitespace-nowrap"
        >
          Add your own
        </Button>
      </div>
      {full ? (
        <InlineMessage tone="note">
          Your list is full at {WISHLIST_MAX_ITEMS} items. Remove one to add something new.
        </InlineMessage>
      ) : null}

      <InlineMessage>{error}</InlineMessage>

      {items.length === 0 ? (
        <section className="flex flex-col items-center gap-3 px-4 pt-4 text-center">
          <Illustration name="empty-wishlist" className="size-40 text-ink-3" />
          <h2 className="font-display text-title text-ink">Your list is blank</h2>
          <p className="max-w-[34ch] text-body text-ink-2">
            Add a few things you’d genuinely like, from a store or in your own words. Your Secret Santa will thank you.
          </p>
        </section>
      ) : (
        <section aria-labelledby="list-heading" className="flex flex-col gap-2">
          <div className="flex items-end justify-between gap-3 px-1">
            <h2 id="list-heading" className="text-footnote font-semibold tracking-wide text-ink-2 uppercase">
              Most wanted first
            </h2>
            <span className="text-footnote text-ink-2">
              {items.length} of {WISHLIST_MAX_ITEMS}
            </span>
          </div>
          <DndContext
            id={dndId}
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[verticalOnly]}
            onDragEnd={onDragEnd}
            accessibility={{
              announcements,
              screenReaderInstructions: {
                draggable:
                  "To reorder, press Space or Enter on the handle, move with the up and down arrow keys, then press Space again to drop. Press Escape to cancel.",
              },
            }}
          >
            <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
              <ol className="flex flex-col rounded-card bg-surface shadow-[var(--shadow-card)]">
                {items.map((item, index) => (
                  <SortableRow
                    key={item.id}
                    item={item}
                    index={index}
                    onOpen={() => setEditing(item)}
                    onView={() => setViewingId(item.id)}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
          <p className="px-1 text-footnote text-ink-2">
            Drag the handle to reorder. Whoever draws you sees this list in this order.
          </p>
        </section>
      )}

      <SearchSheet
        open={sheet === "search"}
        onClose={() => setSheet(null)}
        onAdded={added}
        remaining={WISHLIST_MAX_ITEMS - items.length}
      />
      <ManualItemSheet open={sheet === "manual"} onClose={() => setSheet(null)} onAdded={added} />
      <ItemLightbox
        content={
          viewingIndex >= 0
            ? wishlistItemDetails(items[viewingIndex], { owner: null, position: viewingIndex + 1, total: items.length })
            : null
        }
        onClose={() => setViewingId(null)}
        action={
          viewingIndex >= 0 ? (
            <Button
              size="lg"
              icon="pencil"
              onClick={() => {
                const item = items[viewingIndex];
                setViewingId(null);
                setEditing(item);
              }}
            >
              Edit
            </Button>
          ) : null
        }
      />
      <EditItemSheet
        item={editing}
        onClose={() => setEditing(null)}
        onSaved={updated}
        onRemove={(item) => {
          setEditing(null);
          remove(item);
        }}
      />

      <AnimatePresence>
        {removal ? (
          <motion.div
            key={removal.item.id}
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={spring.snappy}
            className="fixed inset-x-0 bottom-[calc(var(--tabbar-height)+var(--safe-bottom)+12px)] z-40 mx-auto flex w-[calc(100%-40px)] max-w-[440px] items-center gap-3 rounded-control bg-ink py-1.5 pr-1.5 pl-4 text-bg shadow-[var(--shadow-sheet)]"
          >
            <span className="min-w-0 flex-1 truncate text-subhead">Removed “{removal.item.title}”</span>
            <button
              type="button"
              onClick={undo}
              className="pressable min-h-11 rounded-control px-4 text-headline text-bg underline-offset-4 hover:underline"
            >
              Undo
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function SortableRow({
  item,
  index,
  onOpen,
  onView,
}: {
  item: WishlistItemDTO;
  index: number;
  onOpen: () => void;
  onView: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const details = [item.price != null ? formatPesos(item.price) : null, item.merchant].filter(Boolean).join(" · ");

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative flex items-center bg-surface first:rounded-t-card last:rounded-b-card [&+li]:border-t [&+li]:border-separator ${
        isDragging ? "z-10 rounded-card shadow-[0_12px_32px_rgb(0_0_0/.18)] ring-1 ring-separator" : ""
      }`}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={`Reorder ${item.title}, number ${index + 1}`}
        className="flex h-full min-h-[72px] w-12 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-ink-3 focus-visible:outline-offset-[-4px] hover:text-ink-2 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <Icon name="drag-handle" className="size-5" />
      </button>
      <button
        type="button"
        onClick={onView}
        aria-label={`View ${item.title}`}
        className="pressable shrink-0 rounded-xl py-3 pr-3"
      >
        <ItemThumb src={item.imageUrl} />
      </button>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-center gap-3 self-stretch py-3 pr-3 text-left hover:bg-fill/50"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="line-clamp-2 text-body text-ink">{item.title}</span>
          {details ? <span className="text-subhead text-ink-2">{details}</span> : null}
          {item.note ? <span className="line-clamp-1 text-subhead text-ink-2 italic">“{item.note}”</span> : null}
        </span>
        <span className="sr-only">Edit</span>
        <Icon name="chevron-right" className="size-5 shrink-0 text-ink-3" />
      </button>
    </li>
  );
}
