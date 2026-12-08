/**
 * Judges how well the search provider covers each marketplace.
 * Runs ten sample searches straight against the provider (no cache, so ten paid
 * requests) and prints, per marketplace, the listings returned and how many
 * had a picture and a price.
 *
 *   pnpm search:coverage
 */
import { createBraveProvider } from "../src/lib/shopping/brave";
import { ALL_SOURCES, MARKETPLACES } from "../src/lib/shopping/marketplaces";
import type { ShoppingProduct } from "../src/lib/shopping/types";

const QUERIES = [
  "airpods pro",
  "stanley tumbler",
  "instax mini 12",
  "kindle paperwhite",
  "lego flowers",
  "moleskine notebook",
  "nike running shoes",
  "mechanical keyboard",
  "scented candle gift set",
  "board game",
];

const pct = (part: number, whole: number) => (whole === 0 ? "  -" : `${Math.round((part / whole) * 100)}%`.padStart(4));

async function main() {
  const apiKey = process.env.BRAVE_API_KEY?.trim();
  if (!apiKey) {
    console.error("BRAVE_API_KEY is not set in .env");
    process.exit(1);
  }
  const provider = createBraveProvider({ apiKey });
  const totals = new Map(ALL_SOURCES.map((source) => [MARKETPLACES[source].label, { n: 0, thumb: 0, price: 0 }]));

  console.log(`${"query".padEnd(26)}${ALL_SOURCES.map((s) => `${MARKETPLACES[s].label} n/pic/price`.padEnd(24)).join("")}`);
  for (const query of QUERIES) {
    let products: ShoppingProduct[];
    try {
      products = await provider.search(query, { sources: ALL_SOURCES });
    } catch (error) {
      console.log(`${query.padEnd(26)}failed: ${(error as Error).message}`);
      continue;
    }
    const cells = ALL_SOURCES.map((source) => {
      const label = MARKETPLACES[source].label;
      const mine = products.filter((p) => p.merchant === label);
      const thumb = mine.filter((p) => p.thumbnailUrl).length;
      const price = mine.filter((p) => p.price !== null).length;
      const total = totals.get(label)!;
      total.n += mine.length;
      total.thumb += thumb;
      total.price += price;
      return `${String(mine.length).padStart(2)} ${pct(thumb, mine.length)} ${pct(price, mine.length)}`.padEnd(24);
    });
    console.log(`${query.padEnd(26)}${cells.join("")}`);
    // Brave's Search plan allows bursts, but there is no hurry.
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  console.log(
    `${"TOTAL".padEnd(26)}${[...totals.values()].map((t) => `${String(t.n).padStart(2)} ${pct(t.thumb, t.n)} ${pct(t.price, t.n)}`.padEnd(24)).join("")}`,
  );
}

void main();
