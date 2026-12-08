/**
 * Number, money and date formatting in the member's language. Every helper takes
 * the interface language ("en", "bn", "ja", "fr"); it defaults to English.
 */

/** Language code → full locale tag used for numbers and dates. */
const NUMBER_LOCALE: Record<string, string> = { en: "en-IN", bn: "bn-BD", ja: "ja-JP", fr: "fr-FR" };
const DATE_LOCALE: Record<string, string> = { en: "en-GB", bn: "bn-BD", ja: "ja-JP", fr: "fr-FR" };
const numberTag = (locale: string) => NUMBER_LOCALE[locale] ?? "en-IN";
const dateTag = (locale: string) => DATE_LOCALE[locale] ?? "en-GB";
const TIME_ZONE = "Asia/Dhaka";

/** A plain number in the member's language, e.g. 1,00,000 or ১,০০,০০০. */
export function formatNumber(value: number, locale = "en") {
  return value.toLocaleString(numberTag(locale));
}

/** Taka amount: ৳1,00,000 (English uses Bangladeshi lakh grouping). */
export function formatBDT(value: number, locale = "en") {
  return `৳${value.toLocaleString(numberTag(locale))}`;
}

/** Short amounts for tight spaces: ৳45k, ৳1.2 lakh, ৳3.5 cr in English and Bangla; compact notation elsewhere. */
export function formatBDTCompact(value: number, locale = "en") {
  const tag = numberTag(locale);
  const trim = (n: number) => (Math.round(n * 10) / 10).toLocaleString(tag);
  if (locale === "en" || locale === "bn") {
    const lakh = locale === "bn" ? "লাখ" : "lakh";
    const crore = locale === "bn" ? "কোটি" : "cr";
    const thousand = locale === "bn" ? " হাজার" : "k";
    if (value >= 10_000_000) return `৳${trim(value / 10_000_000)} ${crore}`;
    if (value >= 100_000) return `৳${trim(value / 100_000)} ${lakh}`;
    if (value >= 1_000) return `৳${trim(value / 1_000)}${thousand}`;
    return `৳${value.toLocaleString(tag)}`;
  }
  return `৳${new Intl.NumberFormat(tag, { notation: "compact", maximumFractionDigits: 1 }).format(value)}`;
}

/** Display name for buttons: the first name, skipping common prefixes like "Md." or "Mst.". */
export function firstName(name: string) {
  const parts = name.trim().split(/\s+/);
  const prefix = /^(md|mohd|mohammad|muhammad|mst|mrs?|ms|dr|engr)\.?$/i;
  return parts.find((part) => !prefix.test(part)) ?? parts[0] ?? "";
}

/** "Just now", "5 min ago", "3 hr ago", "Yesterday", a weekday, then a date, in the member's language. */
export function timeAgo(iso: string, locale = "en", now = Date.now()) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return iso; // tolerate older free-text values
  const diff = Math.max(0, now - then);
  const rtf = new Intl.RelativeTimeFormat(dateTag(locale), { numeric: "auto", style: "short" });
  const min = Math.floor(diff / 60_000);
  if (min < 1) return rtf.format(0, "second");
  if (min < 60) return rtf.format(-min, "minute");
  const hours = Math.floor(min / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  const days = Math.floor(hours / 24);
  if (days === 1) return rtf.format(-1, "day");
  if (days < 7) return new Date(then).toLocaleDateString(dateTag(locale), { weekday: "short", timeZone: TIME_ZONE });
  return new Date(then).toLocaleDateString(dateTag(locale), { day: "numeric", month: "short", timeZone: TIME_ZONE });
}

/** Clock time for chat bubbles, e.g. "10:42". */
export function clockTime(iso: string, locale = "en") {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleTimeString(dateTag(locale), { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
}

/**
 * Simple-interest estimate for previews while a member types terms. The backend
 * computes the binding schedule when an offer is accepted.
 */
export function repaymentEstimate(amount: number, ratePct: number, tenureDays: number, frequency: "WEEKLY" | "BIWEEKLY" | "MONTHLY") {
  const total = Math.round(amount * (1 + (ratePct / 100) * (tenureDays / 365)));
  const periodDays = frequency === "WEEKLY" ? 7 : frequency === "BIWEEKLY" ? 14 : 30;
  const instalments = Math.max(1, Math.ceil(tenureDays / periodDays));
  return { total, instalments, instalment: Math.round(total / instalments) };
}

/** "12 Mar 2026" */
export function shortDate(iso: string, locale = "en") {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString(dateTag(locale), { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
}

/** "12 Mar 2026, 10:42" */
export function dateTimeLabel(iso: string, locale = "en") {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString(dateTag(locale), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
}
