const NUMBER = String.raw`(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?![\d,]*\d)`;
const CURRENCY = String.raw`(?:₱|\bPHP|\bPhp|\bphp)`;
const PESO = new RegExp(`${CURRENCY}\\s?${NUMBER}`, "g");
/** The rest of a range: " - ₱499", " to 499.00". */
const RANGE_END = new RegExp(`^\\s*(?:-|–|—|to)\\s*${CURRENCY}?\\s?${NUMBER}`);

export const PRICE_MIN = 1;
export const PRICE_MAX = 10_000_000;

const toNumber = (whole: string, cents: string | undefined) => Number(`${whole.replace(/,/g, "")}.${cents ?? "0"}`);
const sane = (value: number) => Number.isFinite(value) && value >= PRICE_MIN && value <= PRICE_MAX;

/**
 * The first peso amount in the given texts, tried in order: "₱1,299.50",
 * "PHP 1299", "Php2,000". A range ("₱199 - ₱499") gives its lower bound.
 * Amounts outside PRICE_MIN..PRICE_MAX are skipped as noise. Null when no text
 * has a price.
 */
export function parsePesoPrice(texts: readonly unknown[]): number | null {
  for (const text of texts) {
    if (typeof text !== "string") continue;
    for (const match of text.matchAll(PESO)) {
      const first = toNumber(match[1], match[2]);
      const rest = text.slice(match.index + match[0].length).match(RANGE_END);
      const second = rest ? toNumber(rest[1], rest[2]) : NaN;
      const candidates = [first, second].filter(sane);
      if (candidates.length > 0) return Math.min(...candidates);
    }
  }
  return null;
}

/** 1299.5 -> "₱1,299.50". */
export function formatPesoPrice(price: number): string {
  return `₱${price.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
