import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import en from "../../messages/en.json";
import { defaultLocale, isLocale, LOCALE_COOKIE, localeFromAcceptLanguage, type Locale } from "./config";

type Messages = Record<string, unknown>;

/** Missing keys in a translation fall back to English instead of showing the key. */
function withFallback(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const fallback = base[key];
    out[key] =
      value && typeof value === "object" && fallback && typeof fallback === "object"
        ? withFallback(fallback as Messages, value as Messages)
        : value;
  }
  return out;
}

async function loadMessages(locale: Locale): Promise<Messages> {
  if (locale === "en") return en;
  const translated = (await import(`../../messages/${locale}.json`)).default as Messages;
  return withFallback(en, translated);
}

/** The language comes from the member's choice (cookie), else the browser's language. */
export async function resolveLocale(): Promise<Locale> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const chosen = cookieStore.get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  return localeFromAcceptLanguage(headerStore.get("accept-language")) ?? defaultLocale;
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  return {
    locale,
    messages: await loadMessages(locale),
    timeZone: "Asia/Dhaka",
  };
});
