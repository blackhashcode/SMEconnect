/** Languages the interface is translated into. English is the source and the fallback. */
export const locales = ["en", "bn", "ja", "fr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Cookie that remembers the chosen language (read by the web app and the API). */
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Each language's own name, shown in the language menu. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  bn: "বাংলা",
  ja: "日本語",
  fr: "Français",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Picks the best supported language from an Accept-Language header. */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return null;
}
