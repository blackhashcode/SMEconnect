import { NotificationCenter } from "@/components/domain/NotificationCenter";
import { listNotifications } from "@/lib/api";
import { getLocale, getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("notifications") };
}

export default async function NotificationsPage() {
  return <NotificationCenter notifications={await listNotifications()} />;
}
