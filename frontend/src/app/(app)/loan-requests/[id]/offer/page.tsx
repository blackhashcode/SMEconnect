import { FileQuestion, ShieldAlert } from "lucide-react";
import { OfferBuilder } from "@/components/domain/OfferBuilder";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";
import { getLoanRequest, offersSubmitted } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getLocale, getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("makeOffer") };
}

export default async function NewOfferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, loan] = await Promise.all([requireUser(`/loan-requests/${id}/offer`), getLoanRequest(id)]);
  const t = await getTranslations("gates");

  if (!loan) {
    return (
      <EmptyState
        icon={FileQuestion}
        title={t("notAvailable")}
        description={t("notAvailableText")}
        action={<LinkButton href="/explore">{t("browseOpen")}</LinkButton>}
      />
    );
  }

  const blocked =
    user.role !== "investor"
      ? t("onlyInvestors")
      : user.verification !== "APPROVED"
        ? t("verifyFirst")
        : null;
  if (blocked) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title={t("cantOffer")}
        description={blocked}
        action={<LinkButton href={user.role === "investor" ? "/onboarding" : `/businesses/${loan.business.id}`}>{user.role === "investor" ? t("completeVerification") : t("viewBusiness")}</LinkButton>}
      />
    );
  }

  // One pending offer per request: send the investor to the one they already made.
  const existing = (await offersSubmitted()).find((offer) => offer.loanRequest.id === loan.id && offer.status === "PENDING");
  if (existing) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title={t("alreadyOffer")}
        description={t("alreadyOfferText")}
        action={<LinkButton href={`/offers/${existing.id}`}>{t("viewOffer")}</LinkButton>}
      />
    );
  }

  return <OfferBuilder loan={loan} />;
}
