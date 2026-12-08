"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { Languages } from "lucide-react";
import { LOCALE_COOKIE, localeNames, locales, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

/**
 * Language menu. The choice is kept in a cookie for a year, so it applies on
 * every page and to the API's messages; for signed-in members it is also saved
 * to the account so emails arrive in the same language.
 */
export function LanguageSwitcher({ signedIn = false, className, compact = false }: { signedIn?: boolean; className?: string; compact?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("language");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(next: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    if (signedIn) {
      // Best effort: the cookie already switches the interface.
      void fetch("/api/v1/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale: next }) }).catch(() => undefined);
    }
    startTransition(() => router.refresh());
  }

  return (
    <label className={cn("relative inline-flex items-center gap-1.5 text-label-md text-on-surface-variant", pending && "opacity-60", className)}>
      <Languages className="h-4 w-4 shrink-0" aria-hidden />
      <span className="sr-only">{t("label")}</span>
      <select
        id={compact ? "language-compact" : "language"}
        value={locale}
        onChange={(event) => change(event.target.value as Locale)}
        disabled={pending}
        className="cursor-pointer appearance-none rounded-lg bg-transparent py-1 pr-1 font-semibold text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={t("label")}
      >
        {locales.map((code) => (
          <option key={code} value={code} lang={code}>
            {localeNames[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
