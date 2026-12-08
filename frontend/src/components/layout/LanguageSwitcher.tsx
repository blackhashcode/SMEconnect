"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { Check, ChevronDown, Globe, LoaderCircle } from "lucide-react";
import { LOCALE_COOKIE, localeNames, locales, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

/** Short badge text for each language, shown in its own script. */
const BADGE: Record<Locale, string> = { en: "EN", bn: "বা", ja: "日", fr: "FR" };

/**
 * Language menu, styled like the account menu. The choice is kept in a cookie
 * for a year, so it applies on every page and to the API's messages; for
 * signed-in members it is also saved to the account so emails arrive in the
 * same language. While the page re-renders in the new language the content
 * softly fades, then fades back in.
 */
export function LanguageSwitcher({
  signedIn = false,
  className,
  compact = false,
  placement = "down",
  inline = false,
}: {
  signedIn?: boolean;
  className?: string;
  /** Smaller trigger for footers and mobile menus. */
  compact?: boolean;
  /** Open above the trigger (use near the bottom of the page). */
  placement?: "down" | "up";
  /** Open in the page flow instead of floating, for containers that clip (the mobile menu). */
  inline?: boolean;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("language");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(() => Math.max(0, locales.indexOf(locale)));
  const [choosing, setChoosing] = useState<Locale | null>(null);
  // Which side of the trigger the panel lines up with, so it never runs off-screen.
  const [alignStart, setAlignStart] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();

  // Each language's name in the language the page is currently shown in.
  const displayNames = useMemo(() => {
    try {
      return new Intl.DisplayNames([locale], { type: "language" });
    } catch {
      return null;
    }
  }, [locale]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    if (open) optionRefs.current[active]?.focus();
  }, [open, active]);

  // Fade the page while it re-renders in the new language, then bring it back.
  useEffect(() => {
    const root = document.documentElement;
    if (pending) root.dataset.localeSwitching = "true";
    else {
      delete root.dataset.localeSwitching;
      if (choosing) {
        setChoosing(null);
        setOpen(false);
      }
    }
  }, [pending, choosing]);

  function openMenu() {
    setActive(Math.max(0, locales.indexOf(locale)));
    const rect = buttonRef.current?.getBoundingClientRect();
    // The panel is 15rem wide; open it rightwards when there is no room to the left.
    setAlignStart(rect ? rect.right < 15 * 16 + 8 : false);
    setOpen(true);
  }

  function choose(next: Locale) {
    if (next === locale) {
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    setChoosing(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    if (signedIn) {
      // Best effort: the cookie already switches the interface.
      void fetch("/api/v1/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale: next }) }).catch(() => undefined);
    }
    startTransition(() => router.refresh());
  }

  function onListKey(event: KeyboardEvent) {
    const last = locales.length - 1;
    const moves: Record<string, number> = { ArrowDown: active === last ? 0 : active + 1, ArrowUp: active === 0 ? last : active - 1, Home: 0, End: last };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      setOpen(false);
      if (event.key === "Escape") buttonRef.current?.focus();
    }
  }

  const busy = pending || choosing !== null;

  return (
    <div ref={ref} className={cn(inline ? "flex flex-col items-start" : "relative inline-flex", className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openMenu();
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${t("label")}: ${localeNames[locale]}`}
        className={cn(
          "group inline-flex items-center gap-1.5 rounded-full font-semibold text-on-surface-variant transition-all duration-200 ease-out-expo",
          "hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          open && "bg-surface-container-high text-on-surface",
          compact ? "border border-surface-container-high px-2.5 py-1 text-label-sm" : "px-2.5 py-1.5 text-label-md",
        )}
      >
        {busy ? (
          <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden />
        ) : (
          <Globe className="h-4 w-4 shrink-0 transition-transform duration-500 ease-out-expo group-hover:rotate-[20deg]" aria-hidden />
        )}
        <span lang={locale}>{localeNames[locale]}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-outline transition-transform duration-200", open && "rotate-180")} aria-hidden />
      </button>

      {open && (
        <div
          className={cn(
            "w-60 overflow-hidden rounded-2xl border border-surface-container-high bg-surface-container-lowest",
            inline
              ? "mt-2 max-w-full origin-top-left animate-tray-in shadow-card"
              : cn("absolute z-50 shadow-card-hover", alignStart ? "left-0" : "right-0"),
            inline
              ? null
              : placement === "up"
              ? cn("bottom-full mb-2 animate-scale-in", alignStart ? "origin-bottom-left" : "origin-bottom-right")
              : cn("top-full mt-2 animate-tray-in", alignStart ? "origin-top-left" : "origin-top-right"),
          )}
        >
          <p className="border-b border-surface-container-high px-space-md py-2.5 text-label-sm font-bold uppercase tracking-wider text-outline">{t("label")}</p>
          <div id={listId} role="listbox" aria-label={t("label")} onKeyDown={onListKey} className="p-1.5">
            {locales.map((code, index) => {
              const selected = code === locale;
              const loading = choosing === code;
              const translated = displayNames?.of(code);
              return (
                <button
                  key={code}
                  id={`${listId}-${code}`}
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={index === active ? 0 : -1}
                  disabled={busy}
                  onClick={() => choose(code)}
                  onMouseEnter={() => setActive(index)}
                  style={{ animationDelay: `${index * 35}ms` }}
                  className={cn(
                    "flex w-full animate-fade-in items-center gap-space-sm rounded-xl px-space-sm py-2 text-left transition-colors duration-150",
                    "focus-visible:outline-none disabled:cursor-wait",
                    index === active ? "bg-surface-container-low" : "bg-transparent",
                    selected && "bg-primary-fixed/60",
                  )}
                >
                  <span
                    lang={code}
                    aria-hidden
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-label-sm font-bold transition-colors duration-200",
                      selected ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface-variant",
                    )}
                  >
                    {BADGE[code]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span lang={code} className={cn("block truncate text-body-sm font-semibold", selected ? "text-primary" : "text-on-surface")}>
                      {localeNames[code]}
                    </span>
                    {translated && translated !== localeNames[code] && <span className="block truncate text-label-sm text-outline">{translated}</span>}
                  </span>
                  {loading ? (
                    <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden />
                  ) : (
                    selected && <Check className="h-4 w-4 shrink-0 animate-fade-in text-primary" aria-hidden />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
