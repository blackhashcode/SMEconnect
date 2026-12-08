import { MessagesWorkspace } from "@/components/domain/MessagesWorkspace";
import { listConversations } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getLocale, getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("messages") };
}

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ conversation?: string }> }) {
  const [{ conversation }, , conversations] = await Promise.all([searchParams, requireUser("/messages"), listConversations()]);
  const initial = conversations.find((item) => item.id === conversation)?.id ?? conversations[0]?.id ?? null;
  return <MessagesWorkspace conversations={conversations} initialId={initial} />;
}
