import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardCheck,
  FileLock2,
  Flag,
  Handshake,
  KeyRound,
  LineChart,
  MessageCircle,
  Search,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/ui/Reveal";
import { Badge, VerifiedBadge } from "@/components/ui/Badge";
import { images } from "@/data/images";
import { featuredLoanRequests } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { tenureLabel } from "@/lib/loans";
import { getLocale, getTranslations } from "next-intl/server";

// The featured request is cached by the API layer; the page itself renders per
// request because the text follows the visitor's language cookie.

const steps = [
  { icon: UserCheck, key: "s1" },
  { icon: Search, key: "s2" },
  { icon: Handshake, key: "s3" },
  { icon: LineChart, key: "s4" },
];

const safeguards = [
  { icon: BadgeCheck, key: "g1" },
  { icon: FileLock2, key: "g2" },
  { icon: ClipboardCheck, key: "g3" },
  { icon: Wallet, key: "g4" },
  { icon: Flag, key: "g5" },
  { icon: KeyRound, key: "g6" },
];

export default async function LandingPage() {
  const [[featured], t, tl, locale] = await Promise.all([
    featuredLoanRequests(1),
    getTranslations("landing"),
    getTranslations("loans"),
    getLocale(),
  ]);

  return (
    <>
      <section className="relative overflow-hidden pt-space-xl lg:pt-16">
        <div className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-primary-fixed opacity-50 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-1/3 h-80 w-80 rounded-full bg-secondary-fixed opacity-40 blur-3xl" />
        <div className="relative mx-auto grid w-full max-w-shell items-center gap-space-xl px-margin pb-16 md:px-gutter-desktop lg:grid-cols-2">
          <div className="animate-page-in">
            <Badge tone="success" className="mb-space-md">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {t("badge")}
            </Badge>
            <h1 className="text-[34px] font-extrabold leading-[1.1] tracking-tight text-on-surface sm:text-headline-xl md:text-[56px] md:leading-[1.08]">
              {t.rich("headline", { hl: (chunks) => <span className="text-primary">{chunks}</span> })}
            </h1>
            <p className="mt-space-md max-w-xl text-body-lg text-on-surface-variant">
              {t("intro")}
            </p>
            <div className="mt-space-lg flex flex-wrap gap-space-sm">
              <LinkButton href="/signup" variant="secondary" size="lg">
                {t("joinOwner")} <ArrowRight className="h-4 w-4" aria-hidden />
              </LinkButton>
              <LinkButton href="/signup" variant="outline" size="lg">
                {t("joinInvestor")}
              </LinkButton>
            </div>
            <ul className="mt-space-lg flex flex-wrap gap-x-space-lg gap-y-space-sm text-body-sm text-on-surface-variant">
              {[t("point1"), t("point2"), t("point3")].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-success" aria-hidden /> {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative animate-scale-in [animation-delay:120ms]">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-primary-fixed to-secondary-fixed opacity-60 blur-xl" />
            {featured ? (
              <div className="relative mx-auto w-full max-w-[440px] rounded-3xl bg-surface-container-lowest p-space-lg card-shadow-lg motion-safe:lg:animate-float">
                <div className="flex items-center gap-space-md">
                  <Avatar src={featured.owner.avatar} alt={featured.owner.name} size="md" priority className="ring-secondary-fixed" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="truncate text-label-md font-bold text-on-surface">{featured.owner.name}</p>
                      {featured.business.verified && <VerifiedBadge compact />}
                    </div>
                    <p className="truncate text-body-sm text-outline">{featured.business.name} · {featured.business.location}</p>
                  </div>
                  <Badge tone="secondary" className="shrink-0">{t("openRequest")}</Badge>
                </div>
                <Photo src={featured.business.image} alt="" className="mt-space-md h-40 rounded-xl" sizes="440px" priority />
                <h3 className="mt-space-md text-headline-sm text-on-surface">{featured.title}</h3>
                <div className="mt-space-sm grid grid-cols-3 gap-space-sm rounded-xl bg-surface-container-low p-space-sm text-center">
                  <div><p className="text-label-sm text-outline">{tl("requested")}</p><p className="text-label-md font-bold text-on-surface">{formatBDT(featured.amount, locale)}</p></div>
                  <div><p className="text-label-sm text-outline">{tl("rate")}</p><p className="text-label-md font-bold text-success">{featured.rate === null ? tl("open") : tl("ratePa", { rate: featured.rate })}</p></div>
                  <div><p className="text-label-sm text-outline">{tl("tenure")}</p><p className="text-label-md font-bold text-on-surface">{tenureLabel(tl, featured.tenureDays)}</p></div>
                </div>
                <LinkButton href={`/businesses/${featured.business.id}`} variant="soft" size="sm" className="mt-space-md w-full">
                  {t("viewBusiness")} <ArrowRight className="h-4 w-4" aria-hidden />
                </LinkButton>
              </div>
            ) : (
              <Photo
                src={images["fruit-vendor"]}
                alt={t("heroAlt")}
                className="relative mx-auto aspect-[4/3] w-full max-w-[520px] rounded-3xl card-shadow-lg"
                sizes="(min-width: 1024px) 520px, 100vw"
                priority
              />
            )}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="bg-surface-container-low py-16">
        <div className="mx-auto w-full max-w-shell px-margin md:px-gutter-desktop">
          <Reveal className="text-center">
            <p className="text-label-sm font-bold uppercase tracking-wider text-primary">{t("howEyebrow")}</p>
            <h2 className="mt-space-sm text-headline-lg text-on-surface">{t("howTitle")}</h2>
            <p className="mx-auto mt-space-sm max-w-2xl text-body-md text-on-surface-variant">
              {t("howText")}
            </p>
          </Reveal>
          <div className="mt-space-xl grid gap-space-md sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <Reveal key={step.key} delay={i * 80} className="rounded-2xl bg-surface-container-lowest p-space-lg card-shadow">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-fixed text-primary"><step.icon className="h-6 w-6" aria-hidden /></span>
                <p className="mt-space-md text-label-sm font-bold text-secondary">{t("step", { n: i + 1 })}</p>
                <h3 className="mt-1 text-headline-sm text-on-surface">{t(`steps.${step.key}Title`)}</h3>
                <p className="mt-space-sm text-body-md text-on-surface-variant">{t(`steps.${step.key}Text`)}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="trust" className="mx-auto w-full max-w-shell px-margin py-16 md:px-gutter-desktop">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-label-sm font-bold uppercase tracking-wider text-primary">{t("trustEyebrow")}</p>
          <h2 className="mt-space-sm text-headline-lg text-on-surface">{t("trustTitle")}</h2>
          <p className="mt-space-sm text-body-md text-on-surface-variant">
            {t("trustText")}
          </p>
        </Reveal>
        <div className="mt-space-xl grid gap-space-md md:grid-cols-2 lg:grid-cols-3">
          {safeguards.map((item, i) => (
            <Reveal key={item.key} delay={(i % 3) * 80} className="flex gap-space-md rounded-2xl border border-surface-container-high bg-surface-container-lowest p-space-lg">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success-container text-success"><item.icon className="h-5 w-5" aria-hidden /></span>
              <div>
                <h3 className="text-label-md font-bold text-on-surface">{t(`safeguards.${item.key}Title`)}</h3>
                <p className="mt-1 text-body-sm leading-relaxed text-on-surface-variant">{t(`safeguards.${item.key}Text`)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="for-businesses" className="bg-surface-container-low py-16">
        <div className="mx-auto grid w-full max-w-shell items-center gap-space-xl px-margin md:px-gutter-desktop lg:grid-cols-2">
          <Reveal className="grid grid-cols-2 gap-space-md pb-space-lg">
            {[
              { src: images["bakery-workers"], alt: t("alt1") },
              { src: images["textile-fair"], alt: t("alt2") },
              { src: images["papad-maker"], alt: t("alt3") },
              { src: images["handicraft-shop"], alt: t("alt4") },
            ].map((photo, i) => (
              <Photo
                key={photo.src}
                src={photo.src}
                alt={photo.alt}
                className={`aspect-[4/3] rounded-2xl card-shadow ${i % 2 === 1 ? "translate-y-space-lg" : ""}`}
                sizes="(min-width: 1024px) 25vw, 50vw"
              />
            ))}
          </Reveal>
          <Reveal delay={120} className="lg:pl-space-lg">
            <p className="text-label-sm font-bold uppercase tracking-wider text-primary">{t("ownersEyebrow")}</p>
            <h2 className="mt-space-sm text-headline-lg text-on-surface">{t("ownersTitle")}</h2>
            <p className="mt-space-md text-body-md text-on-surface-variant">
              {t("ownersText")}
            </p>
            <ul className="mt-space-md space-y-space-sm">
              {[t("ownersP1"), t("ownersP2"), t("ownersP3")].map((item) => (
                <li key={item} className="flex items-start gap-space-sm text-body-md text-on-surface">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden /> {item}
                </li>
              ))}
            </ul>
            <LinkButton href="/signup" variant="soft" className="mt-space-lg">{t("ownersCta")} <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton>
          </Reveal>
        </div>
      </section>

      <section id="for-investors" className="mx-auto w-full max-w-shell px-margin py-16 md:px-gutter-desktop">
        <div className="grid items-center gap-space-xl lg:grid-cols-2">
          <Reveal>
            <p className="text-label-sm font-bold uppercase tracking-wider text-primary">{t("investorsEyebrow")}</p>
            <h2 className="mt-space-sm text-headline-lg text-on-surface">{t("investorsTitle")}</h2>
            <p className="mt-space-md text-body-md text-on-surface-variant">
              {t("investorsText")}
            </p>
            <div className="mt-space-lg grid gap-space-md sm:grid-cols-2">
              <div className="rounded-xl bg-surface-container-low p-space-md"><BadgeCheck className="h-5 w-5 text-primary" aria-hidden /><p className="mt-space-sm text-label-md font-bold text-on-surface">{t("invV1Title")}</p><p className="text-body-sm text-on-surface-variant">{t("invV1Text")}</p></div>
              <div className="rounded-xl bg-surface-container-low p-space-md"><MessageCircle className="h-5 w-5 text-primary" aria-hidden /><p className="mt-space-sm text-label-md font-bold text-on-surface">{t("invV2Title")}</p><p className="text-body-sm text-on-surface-variant">{t("invV2Text")}</p></div>
            </div>
            <LinkButton href="/signup" variant="soft" className="mt-space-lg">{t("investorsCta")} <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton>
          </Reveal>
          <Reveal delay={120}>
            <Photo src={images["courier-workers"]} alt={t("altCourier")} className="aspect-[4/3] rounded-3xl card-shadow" sizes="(min-width: 1024px) 50vw, 100vw" />
          </Reveal>
        </div>
      </section>

      <section className="border-y border-surface-container-high bg-surface-container-low py-space-xl">
        <div className="mx-auto w-full max-w-shell px-margin md:px-gutter-desktop">
          <div className="rounded-2xl bg-surface-container-lowest p-space-lg card-shadow md:p-space-xl">
            <h2 className="text-headline-sm text-on-surface">{t("goodTitle")}</h2>
            <ul className="mt-space-md grid gap-space-sm text-body-md text-on-surface-variant md:grid-cols-2">
              <li>• {t("good1")}</li>
              <li>• {t("good2")}</li>
              <li>• {t("good3")}</li>
              <li>• {t("good4")}</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-primary px-margin py-16 text-on-primary md:px-gutter-desktop">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-container opacity-60 blur-3xl" />
        <Reveal className="relative mx-auto max-w-shell text-center">
          <ShieldCheck className="mx-auto h-10 w-10" aria-hidden />
          <h2 className="mt-space-md text-headline-lg">{t("ctaTitle")}</h2>
          <p className="mx-auto mt-space-sm max-w-2xl text-body-md text-on-primary/80">
            {t("ctaText")}
          </p>
          <div className="mt-space-lg flex flex-wrap justify-center gap-space-sm">
            <LinkButton href="/signup" variant="secondary" size="lg">{t("ctaButton")} <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton>
            <Link href="/login" className="inline-flex h-12 items-center rounded-xl px-space-lg text-label-md font-semibold text-on-primary hover:underline">{t("haveAccount")}</Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
