import { MARKETPLACES } from "./marketplaces";
import { formatPesoPrice } from "./price";
import type { MarketplaceSource, ShoppingProduct } from "./types";

const SAMPLES: ShoppingProduct[] = (
  [
    ["Anker Soundcore Life Q30 Wireless Headphones", 3495, "lazada", 4.7, 1820],
    ["Stanley Quencher H2.0 FlowState Tumbler 40oz", 2790, "shopee", 4.8, 960],
    ["Moleskine Classic Notebook, Large, Ruled, Black", 1250, "lazada", 4.6, 412],
    ['Kindle Paperwhite (16 GB) 7" Display', 8990, "shopee", 4.8, 3054],
    ["LEGO Botanicals Bouquet of Roses 10328", 3299, "lazada", 4.9, 721],
    ["Fujifilm Instax Mini 12 Instant Camera", 4499, "lazada", 4.7, 2210],
    ["Specialty Coffee Beans, Benguet Arabica 250g", 520, "shopee", 4.8, 188],
    ["Uniqlo HEATTECH Crew Neck Long Sleeve T-Shirt", 790, "shopee", 4.5, 640],
    ["JBL Go 4 Portable Bluetooth Speaker", 2999, "lazada", 4.6, 530],
    ["Scented Soy Candle Gift Set (3 pcs)", 899, "shopee", 4.4, 97],
  ] satisfies [string, number, MarketplaceSource, number, number][]
).map(([title, price, source, rating, reviews], index) => ({
  id: `sample:${index}`,
  title,
  price,
  priceText: formatPesoPrice(price),
  merchant: MARKETPLACES[source].label,
  thumbnailUrl: null,
  // A real link that works without a real listing: the marketplace's own search.
  productUrl: MARKETPLACES[source].searchUrl(title),
  rating,
  reviews,
}));

/** Labelled sample results for when BRAVE_API_KEY is not set: matches first, then the rest. */
export function sampleShoppingResults(query: string): ShoppingProduct[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const score = (p: ShoppingProduct) => words.filter((w) => p.title.toLowerCase().includes(w)).length;
  return SAMPLES.map((p, i) => ({ p, i, s: score(p) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map(({ p }) => p);
}
