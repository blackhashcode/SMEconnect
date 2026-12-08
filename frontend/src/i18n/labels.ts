/** Catalog keys for values the backend stores in English (business categories). */
const CATEGORY_KEYS: Record<string, string> = {
  Food: "food",
  Fashion: "fashion",
  Handicrafts: "handicrafts",
  Cosmetics: "cosmetics",
  Gadgets: "gadgets",
  "Home Décor": "homeDecor",
  Other: "other",
};

/** Key under `categories` for a stored category name, or null for free text. */
export function categoryKey(name: string | null | undefined): string | null {
  return name ? (CATEGORY_KEYS[name] ?? null) : null;
}

const ORDER_RANGE_KEYS: Record<string, string> = {
  "Under 50 orders/month": "r0",
  "50–100 orders/month": "r1",
  "100–300 orders/month": "r2",
  "300–1,000 orders/month": "r3",
  "1,000+ orders/month": "r4",
};

/** Key under `onboarding.orderRanges` for a stored orders range, or null. */
export function orderRangeKey(value: string | null | undefined): string | null {
  return value ? (ORDER_RANGE_KEYS[value] ?? null) : null;
}
