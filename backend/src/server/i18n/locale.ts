/** Languages the app speaks. English is the source text everywhere. */
export const LOCALES = ["en", "bn", "ja", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

/** Cookie the frontend sets from the language menu (shared with next-intl). */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Picks the best supported language from an Accept-Language header. */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { base: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter((entry) => entry.base && entry.q > 0)
    .sort((a, b) => b.q - a.q);
  return ranked.map((entry) => entry.base).find(isLocale) ?? null;
}

/**
 * The language of the current request: the language-menu cookie, then the
 * browser's Accept-Language, then English. Outside a request (tests, scripts)
 * it is always English.
 */
export async function requestLocale(): Promise<Locale> {
  try {
    const { cookies, headers } = await import("next/headers");
    const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
    if (isLocale(fromCookie)) return fromCookie;
    return localeFromAcceptLanguage((await headers()).get("accept-language")) ?? "en";
  } catch {
    return "en";
  }
}
