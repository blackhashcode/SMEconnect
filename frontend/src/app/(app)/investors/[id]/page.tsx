import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, CalendarCheck, Hourglass, MessageCircle, Search, ShieldCheck, Star, Wallet } from "lucide-react";
import { ProfileHeader } from "@/components/domain/ProfileHeader";
import { ConnectButton } from "@/components/domain/ConnectButton";
import { MessageButton } from "@/components/domain/MessageButton";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, SectionHeading } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { cachedInvestors, connectionStatus, getProfile, lendingHistory, postsBy, reviewsFor } from "@/lib/api";
import { LendingHistoryCard } from "@/components/domain/LendingHistoryCard";
import { PostFeed } from "@/components/social/PostFeed";
import { ProfileActions } from "@/components/social/ProfileActions";
import { BasicProfile } from "@/components/domain/BasicProfile";
import { formatBDT, formatNumber, shortDate } from "@/lib/format";
import { tenureLabel } from "@/lib/loans";
import { getCurrentUser } from "@/lib/session";
import { getLocale, getTranslations } from "next-intl/server";
import { categoryKey } from "@/i18n/labels";
import { localHeadline } from "@/lib/headline";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("investorProfile") };
}

export default async function InvestorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [t, tc, tl, tCat, locale] = await Promise.all([getTranslations("profile"), getTranslations("common"), getTranslations("loans"), getTranslations("categories"), getLocale()]);
  const tAll = await getTranslations();
  const [profile, viewer, investors, reviews, relation, history, posts] = await Promise.all([getProfile(id), getCurrentUser(), cachedInvestors(), reviewsFor(id), connectionStatus(id), lendingHistory(id), postsBy(id)]);
  if (!profile) notFound();
  // Business owners' public page is their business profile.
  if (profile.role === "OWNER") redirect(`/businesses/${id}`);
  // An investor who hasn't finished onboarding yet.
  if (!profile.hasProfile) return <BasicProfile person={profile.person} viewer={viewer} relation={relation} />;
  const { person: investor, investor: prefs } = profile;
  const isOwnProfile = viewer?.id === investor.id;
  const peers = investors.filter((person) => person.id !== id).slice(0, 3);
  const averageRating = reviews.length ? formatNumber(Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10, locale) : null;
  const rateRange =
    prefs?.preferredRatePctMin && prefs?.preferredRatePctMax ? t("rateRange", { min: Number(prefs.preferredRatePctMin), max: Number(prefs.preferredRatePctMax) }) : null;

  const preferences = prefs
    ? [
        { label: t("offerRange"), value: `${formatBDT(prefs.minLendBdt, locale)} – ${formatBDT(prefs.maxLendBdt, locale)}` },
        { label: t("preferredCategories"), value: prefs.preferredCategories.length ? prefs.preferredCategories.map((c) => (categoryKey(c) ? tCat(categoryKey(c)!) : c)).join(", ") : t("openToAny") },
        { label: t("preferredTenure"), value: prefs.preferredTenureDays ? tenureLabel(tl, prefs.preferredTenureDays) : t("flexible") },
        { label: t("preferredRate"), value: rateRange ?? t("negotiable") },
      ]
    : [];

  return (
    <>
      <ProfileHeader
        person={investor}
        actions={
          isOwnProfile ? (
            <LinkButton href="/onboarding" variant="outline">{t("edit")}</LinkButton>
          ) : viewer && viewer.role !== "admin" ? (
            <>
              <ConnectButton userId={investor.id} name={investor.name} initialStatus={relation?.status} connectionId={relation?.connectionId} />
              <MessageButton participantId={investor.id}><MessageCircle className="h-4 w-4" aria-hidden /> {tc("message")}</MessageButton>
              <ProfileActions userId={investor.id} name={investor.name} following={relation?.following ?? false} blocked={relation?.blockedByMe ?? false} />
            </>
          ) : null
        }
      />

      <div className="mt-space-lg grid gap-space-lg xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-space-lg">
          <div className="grid gap-space-md sm:grid-cols-3">
            <StatCard icon={Wallet} label={t("lends")} value={prefs ? formatBDT(prefs.maxLendBdt, locale) : "—"} hint={prefs ? t("fromAmount", { amount: formatBDT(prefs.minLendBdt, locale) }) : t("notComplete")} />
            <StatCard icon={Star} label={t("reviews")} value={averageRating ?? t("new")} hint={t("fromCompleted", { count: reviews.length })} tone="warning" />
            <StatCard icon={ShieldCheck} label={t("trustScore")} value={formatNumber(investor.trustScore, locale)} hint={investor.verified ? t("identityVerified") : t("verificationPending")} tone="success" />
          </div>

          {preferences.length > 0 && (
            <Card className="p-space-lg">
              <SectionHeading eyebrow={t("preferences")} title={t("lendingPreferences")} />
              <div className="mt-space-md grid gap-space-md sm:grid-cols-2">
                {preferences.map((item) => (
                  <div key={item.label} className="rounded-xl bg-surface-container-low p-space-md">
                    <p className="text-label-sm text-outline">{item.label}</p>
                    <p className="mt-0.5 text-label-md font-bold text-on-surface">{item.value}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <LendingHistoryCard history={history} name={investor.name} />

          {viewer && viewer.role !== "admin" && posts.length > 0 && (
            <section className="space-y-space-sm">
              <h2 className="text-headline-sm text-on-surface">{t("postsFrom", { name: investor.name })}</h2>
              <PostFeed initial={posts} nextCursor={null} viewer={{ id: viewer.id, name: viewer.name, avatar: viewer.avatar, isOwner: viewer.role === "business" }} showComposer={false} />
            </section>
          )}

          {reviews.length > 0 && (
            <Card className="p-space-lg">
              <SectionHeading eyebrow={t("reputation")} title={t("reviews")} />
              <ul className="mt-space-md space-y-space-sm">
                {reviews.map((review) => (
                  <li key={review.id} className="rounded-xl bg-surface-container-low p-space-md">
                    <p className="flex items-center gap-1 text-label-md font-bold text-warning">
                      {Array.from({ length: review.rating }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" aria-hidden />)}
                      <span className="ml-1 text-on-surface">{review.reviewer.shopName ?? review.reviewer.name}</span>
                    </p>
                    {review.comment && <p className="mt-1 text-body-md text-on-surface-variant">{review.comment}</p>}
                    <p className="mt-1 text-body-sm text-outline">{shortDate(review.createdAt, locale)}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <aside className="space-y-space-md">
          <Card className="p-space-lg">
            <h2 className="flex items-center gap-space-sm text-headline-sm text-on-surface"><ShieldCheck className="h-5 w-5 text-primary" aria-hidden /> {t("verification")}</h2>
            <div className="mt-space-md space-y-space-sm text-body-sm text-on-surface-variant">
              <p className="flex items-center gap-space-sm">
                {investor.verified ? <BadgeCheck className="h-4 w-4 text-success" aria-hidden /> : <Hourglass className="h-4 w-4 text-warning" aria-hidden />}
                {investor.verified ? t("reviewed", { item: t("check.id") }) : t("pendingReview", { item: t("check.id") })}
              </p>
            </div>
            <div className="mt-space-md"><Badge tone={investor.verified ? "success" : "warning"}>{tc("trustScore", { score: investor.trustScore })}</Badge></div>
          </Card>

          {peers.length > 0 && (
            <Card className="p-space-lg">
              <h2 className="text-headline-sm text-on-surface">{t("otherInvestors")}</h2>
              <div className="mt-space-md space-y-space-sm">
                {peers.map((peer) => (
                  <Link key={peer.id} href={`/investors/${peer.id}`} className="flex items-center gap-space-sm rounded-xl p-space-sm transition-colors hover:bg-surface-container-low">
                    <Avatar src={peer.avatar} alt={peer.name} size="sm" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-label-md font-bold text-on-surface">{peer.name}</span><span className="block truncate text-body-sm text-outline">{localHeadline(peer, tAll, locale)}</span></span>
                    <ArrowUpRight className="h-4 w-4 text-primary" aria-hidden />
                  </Link>
                ))}
              </div>
            </Card>
          )}

          <div className="rounded-2xl bg-primary-fixed p-space-lg text-on-primary-fixed">
            <CalendarCheck className="h-6 w-6" aria-hidden />
            <p className="mt-space-sm text-label-md font-bold">{t("lookingTitle")}</p>
            <p className="mt-1 text-body-sm text-on-primary-fixed/80">{t("lookingText")}</p>
            <LinkButton href="/explore" variant="outline" size="sm" className="mt-space-md w-full border-primary/20 bg-white/60"><Search className="h-4 w-4" aria-hidden /> {t("exploreRequests")}</LinkButton>
          </div>
        </aside>
      </div>
    </>
  );
}
