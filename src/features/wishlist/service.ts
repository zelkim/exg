import { resolveStoreUrl, verifyResultToken } from "@/features/shopping/service";
import { fail, ok, okVoid, type ActionResult } from "@/features/shared/result";
import type { WishlistItem } from "@/generated/prisma/client";
import { db, type Tx } from "@/lib/db";
import { ImageDecodeError, PHOTO_VARIANT, storeImage } from "@/lib/images";
import { imageUrl } from "@/lib/people";
import { deleteObject } from "@/lib/s3";
import { copyThumbnail } from "@/lib/thumbnails";
import { validationFailure } from "@/lib/validation";
import {
  MANUAL_ITEM_FIELDS,
  WISHLIST_MAX_ITEMS,
  type AddFromSearchInput,
  type UpdateWishlistItemInput,
  type WishlistItemDTO,
} from "./contract";
import { addFromSearchSchema, itemRefSchema, manualItemSchema, reorderSchema, updateItemSchema } from "./schema";

export const PHOTO_MAX_BYTES = 8 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function toWishlistItemDTO(item: WishlistItem): WishlistItemDTO {
  return {
    id: item.id,
    title: item.title,
    url: item.url,
    price: item.price === null ? null : Number(item.price),
    imageUrl: imageUrl(item.imageKey),
    merchant: item.merchant,
    note: item.note,
    source: item.source,
  };
}

export async function getMyWishlist(userId: string): Promise<WishlistItemDTO[]> {
  const items = await db.wishlistItem.findMany({ where: { userId }, orderBy: { position: "asc" } });
  return items.map(toWishlistItemDTO);
}

const FULL = () => fail("CONFLICT", `Your wishlist is full (${WISHLIST_MAX_ITEMS} items). Remove something first.`);

/** Serialises wishlist writes per user so positions stay dense under concurrency. */
async function lockOwner(tx: Tx, userId: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
}

/** Appends an item at the end. Returns null when the list is full. */
type NewItem = {
  title: string;
  url: string | null;
  price: number | null;
  imageKey: string | null;
  source: WishlistItem["source"];
  merchant: string | null;
  note: string | null;
};

async function append(userId: string, data: NewItem) {
  return db.$transaction(async (tx) => {
    await lockOwner(tx, userId);
    const count = await tx.wishlistItem.count({ where: { userId } });
    if (count >= WISHLIST_MAX_ITEMS) return null;
    return tx.wishlistItem.create({ data: { ...data, userId, position: count } });
  });
}

/** Adds a signed Google Shopping result to the end of the wishlist. */
export async function addWishlistItemFromSearch(
  userId: string,
  input: AddFromSearchInput,
  deps: { fetch?: typeof fetch } = {},
): Promise<ActionResult<WishlistItemDTO>> {
  const parsed = addFromSearchSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  // Product data comes only from the server-signed token, never from the client.
  const product = verifyResultToken(parsed.data.resultToken);
  if (!product) return fail("VALIDATION", "That search result has expired. Search again.");

  if ((await db.wishlistItem.count({ where: { userId } })) >= WISHLIST_MAX_ITEMS) return FULL();

  // Both done before the insert so the row is written once. Neither can fail the
  // add: no image, or Google's link instead of the store's.
  const [imageKey, url] = await Promise.all([
    copyThumbnail(product.thumbnailUrl, deps.fetch),
    resolveStoreUrl(product, { fetch: deps.fetch }),
  ]);
  const item = await append(userId, {
    title: product.title.slice(0, 140),
    url,
    price: product.price,
    imageKey,
    source: "SHOPPING",
    merchant: product.merchant,
    note: parsed.data.note ?? null,
  });
  if (!item) {
    await deleteObject(imageKey);
    return FULL();
  }
  return ok(toWishlistItemDTO(item));
}

const field = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
};

/** FormData fields are listed in MANUAL_ITEM_FIELDS; the photo is optional. */
export async function addManualWishlistItem(userId: string, formData: FormData): Promise<ActionResult<WishlistItemDTO>> {
  const parsed = manualItemSchema.safeParse({
    title: field(formData, MANUAL_ITEM_FIELDS.title) ?? "",
    url: field(formData, MANUAL_ITEM_FIELDS.url) ?? null,
    price: field(formData, MANUAL_ITEM_FIELDS.price) ?? null,
    note: field(formData, MANUAL_ITEM_FIELDS.note) ?? null,
  });
  if (!parsed.success) return validationFailure(parsed.error);

  const photo = formData.get(MANUAL_ITEM_FIELDS.image);
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto) {
    if (!PHOTO_TYPES.includes(photo.type)) {
      return fail("VALIDATION", "Use a JPEG, PNG or WebP photo.", { image: "Unsupported file type" });
    }
    if (photo.size > PHOTO_MAX_BYTES) return fail("VALIDATION", "That photo is over 8 MB.", { image: "Too large" });
  }

  if ((await db.wishlistItem.count({ where: { userId } })) >= WISHLIST_MAX_ITEMS) return FULL();

  let imageKey: string | null = null;
  if (hasPhoto) {
    try {
      imageKey = await storeImage(Buffer.from(await photo.arrayBuffer()), "wishlist", PHOTO_VARIANT);
    } catch (error) {
      if (error instanceof ImageDecodeError) {
        return fail("VALIDATION", "We couldn't read that photo. Try a different one.", { image: "Unreadable image" });
      }
      console.error("[wishlist] photo upload failed", error);
      return fail("UPSTREAM", "Uploading the photo failed. Try again in a moment.");
    }
  }

  const { title, url, price, note } = parsed.data;
  const item = await append(userId, {
    title,
    url,
    price,
    imageKey,
    source: "MANUAL",
    merchant: null,
    note,
  });
  if (!item) {
    await deleteObject(imageKey);
    return FULL();
  }
  return ok(toWishlistItemDTO(item));
}

export async function updateWishlistItem(userId: string, input: UpdateWishlistItemInput): Promise<ActionResult<WishlistItemDTO>> {
  const parsed = updateItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { id, note, title, url, price } = parsed.data;

  const item = await db.wishlistItem.findFirst({ where: { id, userId } });
  if (!item) return fail("NOT_FOUND", "That item is not on your wishlist.");
  const editsProductFields = title !== undefined || url !== undefined || price !== undefined;
  if (editsProductFields && item.source !== "MANUAL") {
    return fail("VALIDATION", "Only the note can be changed on items added from search.");
  }

  const updated = await db.wishlistItem.update({
    where: { id },
    data: { note, title, url, price },
  });
  return ok(toWishlistItemDTO(updated));
}

export async function removeWishlistItem(userId: string, input: { id: string }): Promise<ActionResult> {
  const parsed = itemRefSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const removed = await db.$transaction(async (tx) => {
    await lockOwner(tx, userId);
    const item = await tx.wishlistItem.findFirst({ where: { id: parsed.data.id, userId } });
    if (!item) return null;
    await tx.wishlistItem.delete({ where: { id: item.id } });
    // Close the gap so positions stay 0..n-1.
    await tx.wishlistItem.updateMany({
      where: { userId, position: { gt: item.position } },
      data: { position: { decrement: 1 } },
    });
    return item;
  });
  if (!removed) return fail("NOT_FOUND", "That item is not on your wishlist.");
  await deleteObject(removed.imageKey);
  return okVoid();
}

/** `orderedIds` must be exactly your item ids, in the new order. */
export async function reorderWishlist(userId: string, input: { orderedIds: string[] }): Promise<ActionResult> {
  const parsed = reorderSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { orderedIds } = parsed.data;

  return db.$transaction(async (tx) => {
    await lockOwner(tx, userId);
    const mine = await tx.wishlistItem.findMany({ where: { userId }, select: { id: true } });
    const mineSet = new Set(mine.map((i) => i.id));
    const unique = new Set(orderedIds);
    const valid =
      unique.size === orderedIds.length && unique.size === mineSet.size && orderedIds.every((id) => mineSet.has(id));
    if (!valid) return fail("VALIDATION", "Your wishlist changed. Refresh and try again.");
    await Promise.all(orderedIds.map((id, position) => tx.wishlistItem.update({ where: { id }, data: { position } })));
    return okVoid();
  });
}
