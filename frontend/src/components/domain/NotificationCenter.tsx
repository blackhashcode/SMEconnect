"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Tabs } from "@/components/ui/Tabs";
import { NotificationItem, notificationGroup, type NotificationGroup } from "./NotificationItem";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import type { AppNotification } from "@/data/types";
import { useTranslations } from "next-intl";

type TabId = "all" | NotificationGroup;

export function NotificationCenter({ notifications: initial }: { notifications: AppNotification[] }) {
  const router = useRouter();
  const t = useTranslations("notifications");
  const shared = useNotifications();
  const [active, setActive] = useState<TabId>("all");
  const [notifications, setNotifications] = useState(initial);

  const unread = notifications.filter((item) => item.readAt === null).length;
  const filtered = active === "all" ? notifications : notifications.filter((item) => notificationGroup(item.type) === active);
  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "all", label: t("tabs.all"), count: unread || undefined },
    { id: "offer", label: t("tabs.offer") },
    { id: "repayment", label: t("tabs.repayment") },
    { id: "message", label: t("tabs.message") },
    { id: "network", label: t("tabs.network") },
    { id: "account", label: t("tabs.account") },
  ];

  const stamp = new Date().toISOString();
  async function markAllRead() {
    setNotifications((items) => items.map((item) => ({ ...item, readAt: item.readAt ?? stamp })));
    await shared.markAllRead();
    router.refresh();
  }

  async function markRead(id: string) {
    setNotifications((items) => items.map((item) => (item.id === id ? { ...item, readAt: item.readAt ?? stamp } : item)));
    await shared.markRead(id);
  }

  return (
    <div>
      <div className="mb-space-md">
        <p className="text-label-sm font-bold uppercase tracking-wider text-primary">{t("eyebrow")}</p>
        <h1 className="mt-1 text-headline-lg text-on-surface">{t("title")}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">{unread ? t("unreadText", { count: unread }) : t("caughtUp")}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <Tabs items={tabs} active={active} onChange={setActive} className="max-w-full flex-1" />
        <Button variant="soft" size="sm" onClick={markAllRead} disabled={unread === 0}>
          <CheckCheck className="h-4 w-4" aria-hidden /> {t("markAll")}
        </Button>
      </div>
      <div className="stagger mt-space-md space-y-space-sm">
        {filtered.length ? (
          filtered.map((notification) => <NotificationItem key={notification.id} notification={notification} onOpen={markRead} />)
        ) : (
          <EmptyState icon={Bell} title={t("emptyTitle")} description={t("emptyText")} />
        )}
      </div>
    </div>
  );
}
