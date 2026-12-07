import { z } from "zod";
import { WISHLIST_NOTE_MAX, WISHLIST_TITLE_MAX } from "./contract";

const id = z.string().trim().min(1).max(64);

export const title = z
  .string({ error: "Give the item a name." })
  .trim()
  .min(1, "Give the item a name.")
  .max(WISHLIST_TITLE_MAX, `Keep it under ${WISHLIST_TITLE_MAX} characters.`);

const emptyToNull = (value: unknown) => (typeof value === "string" && value.trim() === "" ? null : value);

export const note = z.preprocess(
  emptyToNull,
  z.string().trim().max(WISHLIST_NOTE_MAX, `Keep the note under ${WISHLIST_NOTE_MAX} characters.`).nullable(),
);

export const url = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(2000, "That link is too long.")
    .refine((value) => {
      try {
        const u = new URL(value);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    }, "Enter a full link starting with https://")
    .nullable(),
);

export const price = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "string") {
      const cleaned = value.replace(/[₱,\s]/g, "");
      return cleaned === "" ? null : Number(cleaned);
    }
    return value;
  },
  z
    .number({ error: "Enter a price in pesos." })
    .finite("Enter a price in pesos.")
    .min(0, "The price can't be negative.")
    .max(10_000_000, "That price is too high.")
    .refine((n) => Math.round(n * 100) === n * 100 || Math.abs(Math.round(n * 100) - n * 100) < 1e-6, "Use at most two decimals.")
    .nullable(),
);

export const addFromSearchSchema = z.object({
  resultToken: z.string().min(1, "That search result has expired. Search again.").max(8192),
  note: note.optional(),
});

export const manualItemSchema = z.object({ title, url, price, note });

export const updateItemSchema = z.object({
  id,
  note: note.optional(),
  title: title.optional(),
  url: url.optional(),
  price: price.optional(),
});

export const itemRefSchema = z.object({ id });

export const reorderSchema = z.object({ orderedIds: z.array(id).max(500) });
