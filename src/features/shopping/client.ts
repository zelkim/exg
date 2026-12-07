// Browser helper for the search sheet. Abortable, so a newer search cancels the one before it.
import type { ShoppingSearchResponse } from "./contract";

export async function searchShopping(query: string, signal?: AbortSignal): Promise<ShoppingSearchResponse> {
  try {
    const response = await fetch(`/api/shopping/search?q=${encodeURIComponent(query)}`, { signal });
    return (await response.json()) as ShoppingSearchResponse;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return { ok: false, error: { code: "UPSTREAM", message: "Search is unavailable right now. Try again." } };
  }
}
