import type { Person } from "@/data/types";
import { categoryKey } from "@/i18n/labels";
import { formatBDT } from "@/lib/format";

/** A translator for the whole catalog (`useTranslations()` / `getTranslations()` with no namespace). */
type RootT = (key: string, values?: Record<string, string | number | Date>) => string;

const ROLE_WORDS: Record<string, string> = {
  Investor: "common.investor",
  Member: "common.member",
  Business: "common.business",
  "Business owner": "common.businessOwner",
};

/**
 * The one-line description under a member's name, in the reader's language.
 * Mappers build it in English ("Lends ৳x–৳y", "Shop · Category"); this swaps
 * the parts that have a translation and leaves names as they are.
 */
export function localHeadline(person: Person, t: RootT, locale: string): string {
  if (person.lendRange) {
    const [min, max] = person.lendRange;
    return t("profile.lendsRange", { min: formatBDT(min, locale), max: formatBDT(max, locale) });
  }
  const headline = person.headline;
  if (ROLE_WORDS[headline]) return t(ROLE_WORDS[headline]);
  const cut = headline.lastIndexOf(" · ");
  if (cut > 0) {
    const key = categoryKey(headline.slice(cut + 3));
    if (key) return `${headline.slice(0, cut)} · ${t(`categories.${key}`)}`;
  }
  return headline;
}
