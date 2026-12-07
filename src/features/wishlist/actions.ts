"use server";

import type { ActionResult } from "@/features/shared/result";
import { runAction } from "@/lib/session";
import type { AddFromSearchInput, UpdateWishlistItemInput, WishlistItemDTO } from "./contract";
import * as service from "./service";

/** Adds a Google Shopping result to the end of your wishlist. */
export async function addWishlistItemFromSearch(input: AddFromSearchInput): Promise<ActionResult<WishlistItemDTO>> {
  return runAction("onboarded", (userId) => service.addWishlistItemFromSearch(userId, input));
}

/** FormData fields are listed in MANUAL_ITEM_FIELDS. */
export async function addManualWishlistItem(formData: FormData): Promise<ActionResult<WishlistItemDTO>> {
  return runAction("onboarded", (userId) => service.addManualWishlistItem(userId, formData));
}

export async function updateWishlistItem(input: UpdateWishlistItemInput): Promise<ActionResult<WishlistItemDTO>> {
  return runAction("onboarded", (userId) => service.updateWishlistItem(userId, input));
}

export async function removeWishlistItem(input: { id: string }): Promise<ActionResult> {
  return runAction("onboarded", (userId) => service.removeWishlistItem(userId, input));
}

/** Every item id, in the new order. Ids that are not yours are rejected. */
export async function reorderWishlist(input: { orderedIds: string[] }): Promise<ActionResult> {
  return runAction("onboarded", (userId) => service.reorderWishlist(userId, input));
}
