import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Building2, CalendarDays, ExternalLink, Handshake, Hourglass, MapPin, MessageCircle, ShieldCheck, Star, TrendingUp, Wallet } from "lucide-react";
import { ProfileHeader } from "@/components/domain/ProfileHeader";
import { ConnectButton } from "@/components/domain/ConnectButton";
import { LoanCard } from "@/components/domain/LoanCard";
import { MessageButton } from "@/components/domain/MessageButton";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, SectionHeading } from "@/components/ui/Card";
import { Photo } from "@/components/ui/Photo";
import { StatCard } from "@/components/ui/StatCard";
import { cachedBusinesses, cachedOpenLoanRequests, connectionStatus, getProfile, lendingHistory, postsBy, reviewsFor } from "@/lib/api";
import { LendingHistoryCard } from "@/components/domain/LendingHistoryCard";
import { PostFeed } from "@/components/social/PostFeed";
import { ProfileActions } from "@/components/social/ProfileActions";
import { BasicProfile } from "@/components/domain/BasicProfile";

import { formatBDT, formatBDTCompact, formatNumber, shortDate } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import { getLocale, getTranslations } from "next-intl/server";
import { categoryKey, orderRangeKey } from "@/i18n/labels";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("businessProfile") };
}

export default async function BusinessProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [t, tc, tl, tCat, tOn, locale] = await Promise.all([getTranslations("profile"), getTranslations("common"), getTranslations("loans"), getTranslations("categories"), getTranslations("onboarding"), getLocale()]);
  const [profile, viewer, openLoans, directory, reviews, relation, history, posts] = await Promise.all([getProfile(id), getCurrentUser(), cachedOpenLoanRequests(), cachedBusinesses(), reviewsFor(id), connectionStatus(id), lendingHistory(id), postsBy(id)]);
  if (!profile) notFound();
  if (profile.role === "INVESTOR") redirect(`/investors/${id}`);
  // A business owner who hasn't finished onboarding yet.
  if (!profile.business) return <BasicProfile person={profile.person} viewer={viewer} relation={relation} />;
  const { person: owner, business } = profile;
  const isOwnProfile = viewer?.id === owner.id;
  const activeLoan = openLoans.find((loan) => loan.owner.id === id);
  const related = directory.filter((entry) => entry.business.id !== id).slice(0, 3);
  const sales = business.salesMin !== null && business.salesMax !== null ? `${formatBDT(business.salesMin, locale)}–${formatBDT(business.salesMax, locale)}` : null;
  const salesShort = business.salesMin !== null && business.salesMax !== null ? `${formatBDTCompact(business.salesMin, locale)}–${formatBDTCompact(business.salesMax, locale)}` : null;
  const averageRating = reviews.length ? formatNumber(Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10, locale) : null;
  const catKey = categoryKey(business.category);
  const categoryLabel = catKey ? tCat(catKey) : business.category;
  const rangeKey = orderRangeKey(business.ordersRange);
  const ordersLabel = rangeKey ? tOn(`orderRanges.${rangeKey}`) : business.ordersRange;

  return (
    <>
      <ProfileHeader
        person={{ ...owner, cover: business.image, about: "" }}
        actions={
          isOwnProfile ? (
            <>
              <LinkButton href="/onboarding" variant="outline">{t("edit")}</LinkButton>
              <LinkButton href="/loans/new" variant="secondary"><Handshake className="h-4 w-4" aria-hidden /> {t("newRequest")}</LinkButton>
            </>
          ) : viewer && viewer.role !== "admin" ? (
            <>
              <ConnectButton userId={owner.id} name={owner.name} initialStatus={relation?.status} connectionId={relation?.connectionId} />
              <MessageButton participantId={owner.id}><MessageCircle className="h-4 w-4" aria-hidden /> {tc("message")}</MessageButton>
              <ProfileActions userId={owner.id} name={owner.name} following={relation?.following ?? false} blocked={relation?.blockedByMe ?? false} />
              {activeLoan && viewer.role === "investor" && (
                <LinkButton href={`/loan-requests/${activeLoan.id}/offer`} variant="secondary"><Handshake className="h-4 w-4" aria-hidden /> {t("makeOffer")}</LinkButton>
              )}
            </>
          ) : null
        }
      />

      <div className="mt-space-lg grid gap-space-lg xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-space-lg">
          <div className="grid gap-space-md sm:grid-cols-2">
            <StatCard icon={TrendingUp} label={t("monthlySales")} value={salesShort ?? "—"} hint={sales ? t("ownerReported") : t("notSharedYet")} />
            <StatCard icon={Building2} label={t("monthlyOrders")} value={ordersLabel ?? "—"} hint={business.runningSince ? t("runningSinceYear", { year: String(new Date(business.runningSince).getFullYear()) }) : undefined} tone="secondary" />
            <StatCard icon={Star} label={t("reviews")} value={averageRating ?? t("new")} hint={t("fromCompleted", { count: reviews.length })} tone="warning" />
            <StatCard icon={ShieldCheck} label={t("trustScore")} value={formatNumber(business.trustScore, locale)} hint={business.verified ? t("identityVerified") : t("verificationPending")} tone="success" />
          </div>

          <LendingHistoryCard history={history} name={business.name} />

          <Card className="p-space-lg">
            <SectionHeading eyebrow={t("about")} title={t("aboutName", { name: business.name })} />
            {business.description && <p className="mt-space-md text-body-md leading-relaxed text-on-surface-variant">{business.description}</p>}
            {business.growthStory && <p className="mt-space-sm text-body-md leading-relaxed text-on-surface-variant">{business.growthStory}</p>}
            {business.links.length > 0 && (
              <div className="mt-space-md flex flex-wrap gap-space-sm">
                {business.links.map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-1.5 rounded-full bg-primary-fixed px-space-md py-1.5 text-label-md font-semibold text-primary transition-colors hover:bg-primary-fixed-dim">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden /> {link.label === "Website" ? t("website") : link.label}
                  </a>
                ))}
              </div>
            )}
          </Card>

          {activeLoan && (
            <section>
              <SectionHeading eyebrow={t("currentRequest")} title={t("openRequest")} description={t("openRequestText")} />
              <div className="mt-space-md"><LoanCard loan={activeLoan} /></div>
            </section>
          )}

          {business.gallery.length > 0 && (
            <Card className="p-space-lg">
              <SectionHeading eyebrow={t("gallery")} title={t("products")} />
              <div className="mt-space-md grid grid-cols-2 gap-space-sm md:grid-cols-3">
                {business.gallery.map((src, index) => (
                  <Photo key={src} src={src} alt={t("productAlt", { name: business.name, n: index + 1 })} className="group aspect-[4/3] w-full rounded-xl" sizes="(min-width: 768px) 25vw, 50vw" zoomOnHover />
                ))}
              </div>
            </Card>
          )}

          {viewer && viewer.role !== "admin" && posts.length > 0 && (
            <section className="space-y-space-sm">
              <h2 className="text-headline-sm text-on-surface">{t("postsFrom", { name: business.name })}</h2>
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
                      <span className="ml-1 text-on-surface">{review.reviewer.name}</span>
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
            <h2 className="text-headline-sm text-on-surface">{t("businessDetails")}</h2>
            <dl className="mt-space-md space-y-space-md">
              {[
                { icon: MapPin, label: t("location"), value: business.location },
                { icon: Building2, label: t("category"), value: categoryLabel },
                { icon: CalendarDays, label: t("runningSince"), value: business.runningSince ? shortDate(business.runningSince, locale) : "—" },
                { icon: Wallet, label: t("monthlySales"), value: sales ?? t("notShared") },
              ].map((row) => (
                <div key={row.label} className="flex items-start gap-space-sm">
                  <row.icon className="mt-0.5 h-4 w-4 text-primary" aria-hidden />
                  <div><dt className="text-label-sm text-outline">{row.label}</dt><dd className="text-label-md font-semibold text-on-surface">{row.value}</dd></div>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-space-lg">
            <h2 className="flex items-center gap-space-sm text-headline-sm text-on-surface"><ShieldCheck className="h-5 w-5 text-primary" aria-hidden /> {t("trustChecks")}</h2>
            <div className="mt-space-md space-y-space-sm">
              {[t("check.id"), t("check.sales"), t("check.links")].map((item) => (
                <div key={item} className="flex items-center gap-space-sm text-body-sm text-on-surface-variant">
                  {business.verified ? <BadgeCheck className="h-4 w-4 text-success" aria-hidden /> : <Hourglass className="h-4 w-4 text-warning" aria-hidden />}
                  {business.verified ? t("reviewed", { item }) : t("pendingReview", { item })}
                </div>
              ))}
            </div>
            <div className="mt-space-md"><Badge tone={business.verified ? "success" : "warning"}>{tc("trustScore", { score: business.trustScore })}</Badge></div>
          </Card>

          {related.length > 0 && (
            <Card className="p-space-lg">
              <h2 className="text-headline-sm text-on-surface">{t("moreBusinesses")}</h2>
              <div className="mt-space-md space-y-space-sm">
                {related.map(({ business: item }) => (
                  <Link key={item.id} href={`/businesses/${item.id}`} className="flex items-center gap-space-sm rounded-xl p-space-sm transition-colors hover:bg-surface-container-low">
                    <Photo src={item.image} alt={item.name} className="h-10 w-10 shrink-0 rounded-lg" sizes="40px" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-label-md font-bold text-on-surface">{item.name}</span><span className="block truncate text-body-sm text-outline">{categoryKey(item.category) ? tCat(categoryKey(item.category)!) : item.category}</span></span>
                    <ArrowUpRight className="h-4 w-4 text-primary" aria-hidden />
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
