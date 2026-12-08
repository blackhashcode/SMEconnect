import Link from "next/link";
import { ArrowUpRight, BadgeCheck, CalendarDays, CheckCircle2, Clock3, FilePlus2, Handshake, Hourglass, Inbox, Landmark, ShieldCheck, Wallet } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, VerifiedBadge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, SectionHeading } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { OfferCard } from "@/components/domain/OfferCard";
import { OwnRequestActions } from "@/components/domain/OwnRequestActions";
import { myLoanRequests, offersReceived, ownerDashboard } from "@/lib/api";
import { formatBDT, formatNumber, shortDate, firstName } from "@/lib/format";
import { LOAN_REQUEST_STATUS, frequencyLabel, requestStatusLabel, tenureLabel } from "@/lib/loans";
import { requireUser } from "@/lib/session";
import { getLocale, getTranslations } from "next-intl/server";
import { categoryKey } from "@/i18n/labels";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("businessDashboard") };
}

export default async function BusinessDashboardPage() {
  const user = await requireUser("/business-dashboard");
  const [t, tl, tc, tCat, locale] = await Promise.all([getTranslations("businessHub"), getTranslations("loans"), getTranslations("common"), getTranslations("categories"), getLocale()]);
  if (user.role !== "business") {
    return (
      <EmptyState
        icon={Landmark}
        title={t("notOwnerTitle")}
        description={t("notOwnerText")}
        action={<LinkButton href="/investor-dashboard">{t("goInvestorHub")}</LinkButton>}
      />
    );
  }

  const [dashboard, requests, offers] = await Promise.all([ownerDashboard(), myLoanRequests(), offersReceived()]);
  const profile = dashboard?.profile;
  const loan = dashboard?.loan ?? null;
  const verified = user.verification === "APPROVED";
  const current = requests.find((r) => ["OPEN", "IN_DISCUSSION", "PAUSED", "DRAFT"].includes(r.status)) ?? requests[0] ?? null;
  const liveOffers = offers.filter((offer) => offer.status === "PENDING");
  const yourTurn = liveOffers.filter((offer) => offer.proposedBy === "INVESTOR").length;
  const loanPct = loan && loan.progress.totalInstallments ? Math.round((loan.progress.confirmedCount / loan.progress.totalInstallments) * 100) : 0;

  const milestones = [
    { label: t("m1"), done: user.hasProfile, href: "/onboarding" },
    { label: t("m2"), done: verified, href: "/onboarding" },
    { label: t("m3"), done: requests.some((r) => r.status !== "DRAFT"), href: "/loans/new" },
    { label: t("m4"), done: offers.length > 0 },
    { label: t("m5"), done: loan !== null && loan.status !== "PENDING_AGREEMENT" },
  ];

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
            <p className="mt-1 text-body-md text-on-surface-variant">{profile?.shopName ? `${profile.shopName} · ${categoryKey(profile.category) ? tCat(categoryKey(profile.category)!) : profile.category} · ${[profile.district, profile.city].filter(Boolean).join(", ")}` : t("completeProfile")}</p>
            <div className="mt-space-sm flex flex-wrap gap-space-md text-body-sm text-outline">
              {verified ? (
                <span className="flex items-center gap-1"><BadgeCheck className="h-4 w-4 text-success" aria-hidden /> {tc("verified")}</span>
              ) : (
                <span className="flex items-center gap-1"><Hourglass className="h-4 w-4 text-warning" aria-hidden /> {user.verification === "PENDING" ? tc("verificationInReview") : tc("notVerified")}</span>
              )}
              <span className="flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden /> {tc("trustScore", { score: dashboard?.trustScore ?? 0 })}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-space-sm">
          <LinkButton href={`/businesses/${user.id}`} variant="outline">{t("viewPublic")}</LinkButton>
          <LinkButton href="/loans/new" variant="secondary"><FilePlus2 className="h-4 w-4" aria-hidden /> {t("newRequest")}</LinkButton>
        </div>
      </div>

      <div className="mt-space-lg grid gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label={t("activeLoan")} value={loan ? formatBDT(loan.principalBdt, locale) : "—"} hint={loan ? t("toRepay", { amount: formatBDT(loan.totalRepayableBdt, locale) }) : t("noLoan")} />
        <StatCard icon={CalendarDays} label={t("nextInstalment")} value={loan?.nextDue ? formatBDT(loan.nextDue.amountBdt, locale) : "—"} hint={loan?.nextDue ? tc("dueOn", { date: shortDate(loan.nextDue.dueDate, locale) }) : tc("nothingDue")} tone="warning" />
        <StatCard icon={Handshake} label={t("offersReceived")} value={formatNumber(dashboard?.offers.received ?? offers.length, locale)} hint={yourTurn ? t("waitingReply", { count: yourTurn }) : t("allDirect")} tone="secondary" />
        <StatCard icon={Inbox} label={t("requests")} value={formatNumber(requests.length, locale)} hint={current ? requestStatusLabel(tl, current.status) : tc("noneYet")} tone="success" />
      </div>

      <div className="mt-space-lg grid gap-space-lg xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <div className="space-y-space-lg">
          {loan && (
            <Card className="p-space-lg">
              <SectionHeading eyebrow={t("yourLoan")} title={loan.status === "PENDING_AGREEMENT" ? t("agreementWaiting") : t("repaymentProgress")} />
              <div className="mt-space-md"><ProgressBar value={loanPct} label={t("instalmentsConfirmed", { done: loan.progress.confirmedCount, total: loan.progress.totalInstallments })} tone="success" /></div>
              <LinkButton href={`/loans/${loan.id}`} className="mt-space-md">{loan.status === "PENDING_AGREEMENT" ? t("reviewConfirm") : t("openRepayments")} <ArrowUpRight className="h-4 w-4" aria-hidden /></LinkButton>
            </Card>
          )}

          {current ? (
            <Card className="p-space-lg">
              <div className="flex flex-wrap items-start justify-between gap-space-md">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={LOAN_REQUEST_STATUS[current.status].tone}>{requestStatusLabel(tl, current.status)}</Badge>
                    <Badge tone="neutral"><TimeAgo iso={current.publishedAt ?? current.createdAt} /></Badge>
                  </div>
                  <h2 className="mt-space-sm text-headline-md text-on-surface">{current.purpose}</h2>
                  <p className="mt-space-sm max-w-2xl text-body-md text-on-surface-variant">{current.fundUsage}</p>
                  <div className="mt-space-md grid gap-space-sm sm:grid-cols-3">
                    <div className="rounded-xl bg-surface-container-low p-space-sm"><p className="text-label-sm text-outline">{tl("requested")}</p><p className="text-label-md font-bold text-on-surface">{formatBDT(current.amountBdt, locale)}</p></div>
                    <div className="rounded-xl bg-surface-container-low p-space-sm"><p className="text-label-sm text-outline">{tl("tenure")}</p><p className="text-label-md font-bold text-on-surface">{tenureLabel(tl, current.tenureDays)}</p></div>
                    <div className="rounded-xl bg-surface-container-low p-space-sm"><p className="text-label-sm text-outline">{tl("repayment")}</p><p className="text-label-md font-bold text-on-surface">{frequencyLabel(tl, current.repaymentFrequency)}</p></div>
                  </div>
                </div>
                <OwnRequestActions request={current} />
              </div>
            </Card>
          ) : (
            <EmptyState
              icon={FilePlus2}
              title={t("firstTitle")}
              description={t("firstText")}
              action={<LinkButton href="/loans/new" variant="secondary">{t("createRequest")}</LinkButton>}
            />
          )}

          <section>
            <SectionHeading eyebrow={t("incoming")} title={t("compare")} description={t("compareText")} />
            <div className="mt-space-md space-y-space-sm">
              {offers.length === 0 && <p className="rounded-2xl bg-surface-container-low p-space-lg text-center text-body-md text-on-surface-variant">{t("noOffers")}</p>}
              {offers.slice(0, 6).map((offer) => <OfferCard key={offer.id} offer={offer} />)}
            </div>
          </section>
        </div>

        <aside className="space-y-space-md">
          <Card className="p-space-lg">
            <h2 className="text-headline-sm text-on-surface">{t("progress")}</h2>
            <ul className="mt-space-md space-y-space-md">
              {milestones.map((item) => (
                <li key={item.label} className="flex items-start gap-space-sm">
                  <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${item.done ? "bg-success-container text-success" : "bg-surface-container-high text-outline"}`}>
                    {item.done ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <Clock3 className="h-4 w-4" aria-hidden />}
                  </span>
                  {!item.done && item.href ? (
                    <Link href={item.href} className="text-body-sm font-semibold text-primary hover:underline">{item.label}</Link>
                  ) : (
                    <p className={`text-body-sm ${item.done ? "font-semibold text-on-surface" : "text-on-surface-variant"}`}>{item.label}</p>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          {requests.length > 1 && (
            <Card className="p-space-lg">
              <h2 className="text-headline-sm text-on-surface">{t("allRequests")}</h2>
              <ul className="mt-space-md space-y-space-sm">
                {requests.map((request) => (
                  <li key={request.id} className="flex items-center justify-between gap-space-sm text-body-sm">
                    <span className="min-w-0 truncate text-on-surface">{request.purpose}</span>
                    <Badge tone={LOAN_REQUEST_STATUS[request.status].tone} className="shrink-0">{requestStatusLabel(tl, request.status)}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
