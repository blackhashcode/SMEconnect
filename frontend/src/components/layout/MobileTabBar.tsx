"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import { Bell, Compass, House, LayoutDashboard, MessageCircle } from "lucide-react";
import { hubFor, isActivePath } from "@/data/nav";
import { useSessionUser } from "@/components/auth/SessionProvider";
import { cn } from "@/lib/cn";

function tabsFor(unreadMessages: number, unreadNotifications: number, role: string) {
  return [
  { key: "feed", href: "/feed", icon: House },
  { key: "explore", href: "/explore", icon: Compass },
  { key: "hub", href: hubFor(role).href, icon: LayoutDashboard },
  { key: "messages", href: "/messages", icon: MessageCircle, count: unreadMessages },
  { key: "alerts", href: "/notifications", icon: Bell, count: unreadNotifications },
  ];
}

/** Bottom navigation for phones and tablets, where the header pill is hidden. */
export function MobileTabBar({ unreadMessages }: { unreadMessages: number; unreadNotifications?: number }) {
  const { unread: unreadNotifications } = useNotifications();
  const pathname = usePathname();
  const role = useSessionUser()?.role ?? "investor";
  const tabs = tabsFor(unreadMessages, unreadNotifications, role);
  const t = useTranslations("nav");

  return (
    <nav
      aria-label={t("appNavigation")}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-surface-container-high bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const active = isActivePath(pathname, tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors duration-200",
                  active ? "text-primary" : "text-on-surface-variant hover:text-on-surface",
                )}
              >
                <span
                  className={cn(
                    "relative flex h-8 w-14 items-center justify-center rounded-full transition-all duration-300",
                    active ? "bg-primary-fixed" : "bg-transparent",
                  )}
                >
                  <tab.icon className="h-5 w-5" aria-hidden />
                  {tab.count ? (
                    <span className="absolute right-2.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold leading-none text-on-secondary">
                      {tab.count}
                    </span>
                  ) : null}
                </span>
                {t(tab.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
