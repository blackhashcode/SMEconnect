import Link from "next/link";
import { BadgeCheck, CalendarClock, ChevronRight, CircleDollarSign, Handshake, Hourglass, Landmark, ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, VerifiedBadge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, SectionHeading } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { LoanCardCompact } from "@/components/domain/LoanCard";
import { OfferCard } from "@/components/domain/OfferCard";
import { investorDashboard, listOpenLoanRequests, offersSubmitted } from "@/lib/api";
import { formatBDT, formatNumber, shortDate, firstName } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { getLocale, getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("investorDashboard") };
}

const HEALTH = {
  ON_TRACK: { tone: "success" },
  DUE_SOON: { tone: "warning" },
  OVERDUE: { tone: "error" },
  COMPLETED: { tone: "neutral" },
} as const;

export default async function InvestorDashboardPage() {
  const user = await requireUser("/investor-dashboard");
  const [t, tc, locale] = await Promise.all([getTranslations("investorHub"), getTranslations("common"), getLocale()]);
  if (user.role !== "investor") {
    return (
      <EmptyState
        icon={Landmark}
        title={t("notInvestorTitle")}
        description={t("notInvestorText")}
        action={<LinkButton href={user.role === "admin" ? "/admin" : "/business-dashboard"}>{user.role === "admin" ? t("goAdmin") : t("goBusinessHub")}</LinkButton>}
      />
    );
  }

  const [dashboard, offers, openLoans] = await Promise.all([investorDashboard(), offersSubmitted(), listOpenLoanRequests({ limit: 20 })]);
  const verified = user.verification === "APPROVED";
  const loans = dashboard?.loans;
  const repayments = dashboard?.repayments;
  const portfolio = dashboard?.portfolio ?? [];
  const yourTurn = offers.filter((offer) => offer.status === "PENDING" && offer.proposedBy === "OWNER").length;
  const offeredOn = new Set(offers.filter((offer) => offer.status === "PENDING").map((offer) => offer.loanRequest.id));
  const opportunities = openLoans.filter((loan) => !offeredOn.has(loan.id)).slice(0, 5);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-space-md">
        <div className="flex items-start gap-space-md">
          <Avatar src={user.avatar} alt={user.name} name={user.name} size="xl" priority />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-headline-lg text-on-surface">{tc("welcomeBack", { name: firstName(user.name) })}</h1>
              {verified && <VerifiedBadge />}
            </div>
            <div className="mt-space-sm flex flex-wrap gap-space-md text-body-sm text-outline">
              {verified ? (
                <span className="flex items-center gap-1"><BadgeCheck className="h-4 w-4 text-success" aria-hidden /> {t("verifiedInvestor")}</span>
              ) : (
                <Link href="/onboarding" className="flex items-center gap-1 font-semibold text-primary hover:underline"><Hourglass className="h-4 w-4" aria-hidden /> {user.verification === "PENDING" ? tc("verificationInReview") : t("getVerified")}</Link>
              )}
              <span className="flex items-center gap-1"><ShieldCheck className="h-4 w-4" aria-hidden /> {tc("trustScore", { score: dashboard?.trustScore ?? 0 })}</span>
              <span className="flex items-center gap-1"><Handshake className="h-4 w-4" aria-hidden /> {t("offersMade", { count: dashboard?.offers.submitted ?? offers.length })}</span>
            </div>
          </div>
        </div>
        <LinkButton href="/explore" variant="outline">{t("exploreBusinesses")}</LinkButton>
      </div>

      <div className="mt-space-lg grid gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label={t("totalLent")} value={loans?.totalLentBdt ? formatBDT(loans.totalLentBdt, locale) : "—"} hint={t("activeCompleted", { active: loans?.active ?? 0, completed: loans?.completed ?? 0 })} />
        <StatCard icon={TrendingUp} label={t("repaid")} value={repayments?.confirmedBdt ? formatBDT(repayments.confirmedBdt, locale) : "—"} hint={repayments ? t("outstanding", { amount: formatBDT(repayments.outstandingBdt, locale) }) : undefined} tone="success" />
        <StatCard icon={Landmark} label={t("activeOffers")} value={formatNumber(dashboard?.offers.pendingSubmitted ?? 0, locale)} hint={yourTurn ? t("waitingReply", { count: yourTurn }) : t("awaitingOwners")} tone="secondary" />
        <StatCard icon={CalendarClock} label={t("nextRepayment")} value={dashboard?.nextDue ? formatBDT(dashboard.nextDue.amountBdt, locale) : "—"} hint={dashboard?.nextDue ? tc("dueOn", { date: shortDate(dashboard.nextDue.dueDate, locale) }) : tc("nothingDue")} tone="warning" />
      </div>

      <div className="mt-space-lg grid gap-space-lg xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
        <Card className="p-space-lg">
          <SectionHeading eyebrow={t("portfolio")} title={t("yourLoans")} description={t("yourLoansText")} />
          {portfolio.length === 0 ? (
            <p className="mt-space-md rounded-2xl bg-surface-container-low p-space-lg text-center text-body-md text-on-surface-variant">{t("noLoans")}</p>
          ) : (
            <ul className="mt-space-md divide-y divide-surface-container-high">
              {portfolio.map((item) => {
                const pct = item.progress.totalInstallments ? Math.round((item.progress.confirmedCount / item.progress.totalInstallments) * 100) : 0;
                return (
                  <li key={item.id}>
                    <Link href={`/loans/${item.id}`} className="flex items-center gap-space-md py-space-md transition-colors hover:bg-surface-container-low/60">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-label-md font-bold text-on-surface">{formatBDT(item.principalBdt, locale)}</p>
                          <Badge tone={HEALTH[item.health].tone}>{t(`health.${item.health}`)}</Badge>
                          {item.status === "PENDING_AGREEMENT" && <Badge tone="secondary">{t("confirmAgreement")}</Badge>}
                        </div>
                        <ProgressBar value={pct} showValue={false} tone="success" className="mt-space-sm max-w-sm" />
                        <p className="mt-1 text-body-sm text-outline">{t("instalments", { done: item.progress.confirmedCount, total: item.progress.totalInstallments })}{item.nextDue ? t("next", { date: shortDate(item.nextDue.dueDate, locale) }) : ""}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-primary" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="bg-primary-fixed p-space-lg text-on-primary-fixed">
          <CircleDollarSign className="h-6 w-6" aria-hidden />
          <p className="mt-space-sm text-label-md font-bold">{t("readyTitle")}</p>
          <p className="mt-1 text-body-sm text-on-primary-fixed/80">{t("readyText")}</p>
          <LinkButton href="/explore" variant="outline" size="sm" className="mt-space-md border-primary/20 bg-white/60">{t("browse")}</LinkButton>
        </Card>
      </div>

      <div className="mt-space-lg grid gap-space-lg lg:grid-cols-2">
        <section>
          <SectionHeading eyebrow={t("yourOffers")} title={t("recentOffers")} />
          <div className="mt-space-md space-y-space-sm">
            {offers.length === 0 && <p className="rounded-2xl bg-surface-container-low p-space-lg text-center text-body-md text-on-surface-variant">{t("noOffers")}</p>}
            {offers.slice(0, 4).map((offer) => <OfferCard key={offer.id} offer={offer} />)}
          </div>
        </section>
        <section>
          <SectionHeading eyebrow={t("opportunities")} title={t("openForYou")} action={<Link href="/explore" className="text-label-md font-semibold text-primary hover:underline">{t("exploreAll")}</Link>} />
          <div className="mt-space-md rounded-2xl bg-surface-container-lowest p-space-sm card-shadow">
            {opportunities.length === 0 && <p className="p-space-md text-body-sm text-on-surface-variant">{t("noOpen")}</p>}
            {opportunities.map((loan) => <LoanCardCompact key={loan.id} loan={loan} />)}
          </div>
        </section>
      </div>
    </>
  );
}
