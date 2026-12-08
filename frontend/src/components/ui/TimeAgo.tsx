"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { clockTime, dateTimeLabel, timeAgo } from "@/lib/format";

/**
 * Relative time ("5 min ago") that keeps itself current. The server and the
 * browser may disagree by a few seconds, so hydration warnings are suppressed.
 */
export function TimeAgo({ iso, mode = "relative", className }: { iso: string; mode?: "relative" | "clock"; className?: string }) {
  const [, tick] = useState(0);
  const locale = useLocale();
  useEffect(() => {
    if (mode !== "relative") return;
    const id = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, [mode]);

  const date = new Date(iso);
  return (
    <time dateTime={Number.isNaN(date.getTime()) ? undefined : date.toISOString()} title={Number.isNaN(date.getTime()) ? undefined : dateTimeLabel(iso, locale)} className={className} suppressHydrationWarning>
      {mode === "clock" ? clockTime(iso, locale) : timeAgo(iso, locale)}
    </time>
  );
}
