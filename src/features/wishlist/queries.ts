import "server-only";
import { getSessionUserId } from "@/lib/session";
import type { WishlistItemDTO } from "./contract";
import * as service from "./service";

/** Your wishlist, most wanted first. Empty when signed out. */
export async function getMyWishlist(): Promise<WishlistItemDTO[]> {
  const userId = await getSessionUserId();
  return userId ? service.getMyWishlist(userId) : [];
}
