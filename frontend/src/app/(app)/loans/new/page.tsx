import { Building2, FileClock } from "lucide-react";
import { LoanRequestForm } from "@/components/domain/LoanRequestForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";
import { getProfile, myLoanRequests } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getLocale, getTranslations } from "next-intl/server";
import { requestStatusLabel } from "@/lib/loans";

const ACTIVE_STATUSES: string[] = ["DRAFT", "OPEN", "IN_DISCUSSION", "PAUSED", "FUNDED", "REPAYING"];

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("newRequest") };
}

export default async function NewLoanRequestPage() {
  const user = await requireUser("/loans/new");
  const [t, tl] = await Promise.all([getTranslations("gates"), getTranslations("loans")]);
  if (user.role !== "business") {
    return (
      <EmptyState
        icon={Building2}
        title={t("ownersOnly")}
        description={t("ownersOnlyText")}
        action={<LinkButton href="/explore">{t("browseOpen")}</LinkButton>}
      />
    );
  }
  if (!user.hasProfile) {
    return (
      <EmptyState
        icon={Building2}
        title={t("profileFirst")}
        description={t("profileFirstText")}
        action={<LinkButton href="/onboarding">{t("completeProfile")}</LinkButton>}
      />
    );
  }
  // One request at a time: send the owner to the one they already have.
  const existing = (await myLoanRequests()).find((request) => ACTIVE_STATUSES.includes(request.status));
  if (existing) {
    const reason = existing.status === "DRAFT"
      ? t("draftReason")
      : existing.status === "FUNDED" || existing.status === "REPAYING"
        ? t("repayingReason")
        : t("activeReason");
    return (
      <EmptyState
        icon={FileClock}
        title={t("alreadyRequest")}
        description={t("existing", { purpose: existing.purpose, status: requestStatusLabel(tl, existing.status).toLocaleLowerCase(), reason })}
        action={<LinkButton href="/business-dashboard">{t("goDashboard")}</LinkButton>}
      />
    );
  }
  const profile = await getProfile(user.id);
  return <LoanRequestForm owner={user} businessName={profile?.business?.name ?? user.name} />;
}
