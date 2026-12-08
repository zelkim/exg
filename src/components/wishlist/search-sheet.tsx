"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet } from "@/components/ui/sheet";
import { searchResultDetails } from "@/components/wishlist/item-details";
import { ItemLightbox } from "@/components/wishlist/item-lightbox";
import { ItemThumb } from "@/components/wishlist/item-thumb";
import { searchShopping } from "@/features/shopping/client";
import {
  SHOPPING_QUERY_MAX,
  SHOPPING_QUERY_MIN,
  type ShoppingResultDTO,
} from "@/features/shopping/contract";
import { addWishlistItemFromSearch } from "@/features/wishlist/actions";
import type { WishlistItemDTO } from "@/features/wishlist/contract";

type State =
  | { kind: "idle" }
  | { kind: "loading"; query: string }
  | { kind: "results"; query: string; results: ShoppingResultDTO[]; sample: boolean }
  | { kind: "error"; query: string; message: string };

type AddStatus = { status: "idle" | "adding" | "added"; error: string | null };
const IDLE: AddStatus = { status: "idle", error: null };

/**
 * Shopee and Lazada (Philippines) search. It runs when the search is
 * submitted, not while typing: every search is a paid request, and half-typed
 * queries would each be charged. Tapping a result opens it full size with its
 * details; adding from there returns to the results.
 */
export function SearchSheet({
  open,
  onClose,
  onAdded,
  remaining,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (item: WishlistItemDTO) => void;
  remaining: number;
}) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [adds, setAdds] = useState<Record<string, AddStatus>>({});
  const [viewing, setViewing] = useState<ShoppingResultDTO | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);

  // Leaving the sheet's owner mid-search must not update state afterwards.
  useEffect(() => () => request.current?.abort(), []);

  const trimmed = query.trim();
  const canSearch = trimmed.length >= SHOPPING_QUERY_MIN;

  async function add(result: ShoppingResultDTO): Promise<boolean> {
    setAdds((current) => ({ ...current, [result.token]: { status: "adding", error: null } }));
    const response = await addWishlistItemFromSearch({ resultToken: result.token });
    if (!response.ok) {
      setAdds((current) => ({ ...current, [result.token]: { status: "idle", error: response.error.message } }));
      return false;
    }
    setAdds((current) => ({ ...current, [result.token]: { status: "added", error: null } }));
    onAdded(response.data);
    return true;
  }

  async function search(q: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState({ kind: "loading", query: q });
    try {
      const response = await searchShopping(q, controller.signal);
      if (controller.signal.aborted) return;
      if (response.ok) setState({ kind: "results", query: q, results: response.results, sample: response.sample });
      else setState({ kind: "error", query: q, message: response.error.message });
    } catch {
      // Aborted: a newer search has taken over.
    }
  }

  function reset() {
    request.current?.abort();
    setQuery("");
    setState({ kind: "idle" });
    setViewing(null);
  }

  function close() {
    onClose();
    reset();
  }

  return (
    <Sheet open={open} onClose={close} title="Search stores" size="large" initialFocus={inputRef}>
      <div className="sticky top-0 z-10 -mx-5 bg-surface px-5 pt-1 pb-3">
        <form
          role="search"
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSearch) return;
            // Hides the on-screen keyboard so the results are visible.
            inputRef.current?.blur();
            void search(trimmed);
          }}
        >
          <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control bg-fill px-3 focus-within:ring-2 focus-within:ring-accent">
            <Icon name="search" className="size-5 shrink-0 text-ink-2" />
            <span className="sr-only">Search Shopee and Lazada</span>
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={SHOPPING_QUERY_MAX}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try “Stanley tumbler” or “Kindle”"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-body text-ink outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  reset();
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-ink-2"
              >
                <Icon name="close" className="size-4" />
              </button>
            ) : null}
          </label>
          <Button type="submit" className="shrink-0" disabled={!canSearch} pending={state.kind === "loading"}>
            Search
          </Button>
        </form>
      </div>

      <div aria-live="polite" aria-busy={state.kind === "loading"}>
        {state.kind === "idle" ? (
          <p className="px-1 pt-6 text-center text-subhead text-ink-2">
            Search Shopee and Lazada. Type what you’re after, then press Search.
          </p>
        ) : null}

        {state.kind === "loading" ? (
          <div className="flex flex-col gap-4 pt-2">
            <span className="sr-only">Searching for {state.query}</span>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="size-20 rounded-xl" />
                <div className="flex flex-1 flex-col gap-2 pt-1">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {state.kind === "error" ? (
          <div role="alert" className="flex flex-col items-center gap-3 pt-6 text-center">
            <p className="text-body text-ink">{state.message}</p>
            <Button variant="secondary" onClick={() => void search(state.query)}>
              Try again
            </Button>
          </div>
        ) : null}

        {state.kind === "results" && state.results.length === 0 ? (
          <div className="flex flex-col items-center gap-1 pt-6 text-center">
            <p className="text-headline text-ink">No listings found for “{state.query}”</p>
            <p className="text-subhead text-ink-2">Try fewer or more general words, or add it as your own item.</p>
          </div>
        ) : null}

        {state.kind === "results" && state.results.length > 0 ? (
          <div className="flex flex-col gap-3">
            {state.sample ? (
              <p className="rounded-control bg-fill px-3 py-2 text-footnote text-ink-2">
                <strong className="font-semibold text-ink">Sample results.</strong> Live store search isn’t
                connected yet, so these are examples. Adding one still works.
              </p>
            ) : null}
            {state.sample ? null : (
              <p className="rounded-control bg-fill px-3 py-2 text-footnote text-ink-2">
                <strong className="font-semibold text-ink">Prices are a guide.</strong> They come from search
                listings, which can’t show sale prices or vouchers and may be out of date. The real price is often
                lower, so check the listing.
              </p>
            )}
            <p className="sr-only">
              {state.results.length} results for {state.query}
            </p>
            <ul className="flex flex-col [&>li+li]:border-t [&>li+li]:border-separator">
              {state.results.map((result) => (
                <ResultRow
                  key={result.token}
                  result={result}
                  add={adds[result.token] ?? IDLE}
                  onAdd={() => void add(result)}
                  onView={() => setViewing(result)}
                  disabled={remaining <= 0}
                />
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <ItemLightbox
        content={viewing ? searchResultDetails(viewing, { sample: state.kind === "results" && state.sample }) : null}
        onClose={() => setViewing(null)}
        action={
          viewing ? (
            <LightboxAdd
              add={adds[viewing.token] ?? IDLE}
              disabled={remaining <= 0}
              onAdd={async () => {
                // Back to the results once it is on the list.
                if (await add(viewing)) setViewing(null);
              }}
            />
          ) : null
        }
      />
    </Sheet>
  );
}

function LightboxAdd({ add, disabled, onAdd }: { add: AddStatus; disabled: boolean; onAdd: () => void }) {
  if (add.status === "added") {
    return (
      <p className="inline-flex min-h-[50px] items-center justify-center gap-1.5 text-headline text-accent">
        <Icon name="check" className="size-5" />
        On your wishlist
      </p>
    );
  }
  return (
    <>
      <Button size="lg" icon="plus" onClick={onAdd} pending={add.status === "adding"} pendingLabel="Adding…" disabled={disabled}>
        Add to wishlist
      </Button>
      {add.error ? (
        <p role="alert" className="text-center text-footnote text-danger">
          {add.error}
        </p>
      ) : disabled ? (
        <p className="text-center text-footnote text-ink-2">Your list is full. Remove something to add this.</p>
      ) : null}
    </>
  );
}

function ResultRow({
  result,
  add,
  onAdd,
  onView,
  disabled,
}: {
  result: ShoppingResultDTO;
  add: AddStatus;
  onAdd: () => void;
  onView: () => void;
  disabled: boolean;
}) {
  const facts = [result.priceText, result.merchant].filter(Boolean).join(" · ");

  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onView}
          aria-label={`${result.title}. View picture and details`}
          className="pressable -m-1 flex min-w-0 flex-1 items-start gap-3 rounded-xl p-1 text-left hover:bg-fill/50"
        >
          <ItemThumb src={result.thumbnailUrl} size="lg" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="line-clamp-2 text-body text-ink">{result.title}</span>
            {facts ? <span className="text-subhead text-ink-2">{facts}</span> : null}
            {result.rating ? (
              <span className="text-footnote text-ink-2">
                {result.rating.toFixed(1)} out of 5{result.reviews ? ` · ${result.reviews.toLocaleString()} reviews` : ""}
              </span>
            ) : null}
          </span>
        </button>
        {add.status === "added" ? (
          <span className="inline-flex min-h-11 shrink-0 items-center gap-1 px-2 text-subhead font-semibold text-accent">
            <Icon name="check" className="size-4" />
            Added
          </span>
        ) : (
          <Button
            variant="secondary"
            className="shrink-0 px-3"
            onClick={onAdd}
            pending={add.status === "adding"}
            pendingLabel="Adding…"
            disabled={disabled}
            aria-label={`Add ${result.title} to your wishlist`}
          >
            Add
          </Button>
        )}
      </div>
      {add.error ? (
        <p role="alert" className="pl-[92px] text-footnote text-danger">
          {add.error}
        </p>
      ) : null}
    </li>
  );
}
