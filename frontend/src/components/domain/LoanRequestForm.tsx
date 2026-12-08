"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Hourglass, LoaderCircle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, LinkButton } from "@/components/ui/Button";
import { FormAlert, FormField } from "@/components/auth/FormField";
import { TermsFields, termsBody, type Terms } from "./TermsFields";
import { api, fieldError, type FieldErrors } from "@/lib/client-api";
import { formatBDT, repaymentEstimate } from "@/lib/format";
import type { OwnLoanRequest, SessionUser } from "@/data/types";
import { useLocale, useTranslations } from "next-intl";

/**
 * Creates a loan request and publishes it in one go. Publishing needs an
 * approved verification and a complete business profile; if either is missing
 * the draft is kept and the owner is pointed to onboarding.
 */
export function LoanRequestForm({ owner, businessName }: { owner: SessionUser; businessName: string }) {
  const router = useRouter();
  const t = useTranslations("loanForm");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [purpose, setPurpose] = useState("");
  const [fundUsage, setFundUsage] = useState("");
  const [terms, setTerms] = useState<Terms>({ amount: "50000", rate: "12", tenureDays: "90", frequency: "MONTHLY" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const [result, setResult] = useState<{ request: OwnLoanRequest; published: boolean; reason?: string } | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const verified = owner.verification === "APPROVED";
  const estimate = repaymentEstimate(Number(terms.amount) || 0, Number(terms.rate) || 0, Number(terms.tenureDays) || 0, terms.frequency);

  async function submit() {
    setPending(true);
    setError(null);
    setFields({});
    const { interestRatePct, ...rest } = termsBody(terms);
    const draft = await api.post<OwnLoanRequest>("/me/loan-requests", {
      ...rest,
      proposedRatePct: interestRatePct,
      purpose: purpose.trim(),
      fundUsage: fundUsage.trim(),
    });
    if (!draft.ok) {
      setPending(false);
      setError(draft.code === "VALIDATION_ERROR" ? t("fixFields") : draft.error);
      // Make sure the reason is seen, e.g. "you already have an active request".
      requestAnimationFrame(() => alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
      setFields({ ...draft.fields, interestRatePct: draft.fields.proposedRatePct });
      return;
    }
    const published = await api.post<OwnLoanRequest>(`/me/loan-requests/${draft.data.id}/publish`);
    setPending(false);
    setResult(published.ok ? { request: published.data, published: true } : { request: draft.data, published: false, reason: published.error });
    router.refresh();
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl animate-scale-in rounded-3xl bg-surface-container-lowest p-space-xl text-center card-shadow">
        <span className={`mx-auto mb-space-md flex h-16 w-16 items-center justify-center rounded-full ${result.published ? "bg-success-container text-success" : "bg-tertiary-fixed text-tertiary"}`}>
          {result.published ? <CheckCircle2 className="h-8 w-8" aria-hidden /> : <Hourglass className="h-8 w-8" aria-hidden />}
        </span>
        <h1 className="text-headline-lg text-on-surface">{result.published ? t("live") : t("draft")}</h1>
        <p className="mx-auto mt-space-sm max-w-lg text-body-md text-on-surface-variant">
          {result.published
            ? t("liveText", { purpose: result.request.purpose, amount: formatBDT(result.request.amountBdt, locale) })
            : t("draftText", { reason: result.reason ?? t("cantPublish") })}
        </p>
        <div className="mt-space-lg flex flex-wrap justify-center gap-space-sm">
          <LinkButton href="/business-dashboard">{t("goDashboard")}</LinkButton>
          {!result.published && <LinkButton href="/onboarding" variant="outline">{t("completeVerification")}</LinkButton>}
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link href="/business-dashboard" className="mb-space-md inline-flex items-center gap-1.5 text-label-md font-semibold text-on-surface-variant hover:text-primary">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {tc("backToDashboard")}
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-space-md">
        <div>
          <p className="text-label-sm font-bold uppercase tracking-wider text-primary">{t("eyebrow", { business: businessName })}</p>
          <h1 className="mt-1 text-headline-lg text-on-surface">{t("title")}</h1>
          <p className="mt-1 text-body-md text-on-surface-variant">{t("intro")}</p>
        </div>
        {verified ? (
          <Badge tone="success"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {t("verified")}</Badge>
        ) : (
          <Badge tone="warning"><Hourglass className="h-3.5 w-3.5" aria-hidden /> {t("needsVerification")}</Badge>
        )}
      </div>

      <section className="mt-space-md rounded-2xl bg-surface-container-lowest p-space-lg card-shadow">
        {error && <div ref={alertRef} className="mb-space-md"><FormAlert>{error}</FormAlert></div>}
        <div className="space-y-space-md">
          <FormField label={t("purpose")} placeholder={t("purposePlaceholder")} maxLength={200} value={purpose} onChange={(event) => setPurpose(event.target.value)} error={fieldError(fields, "purpose")} />
          <label className="block">
            <span className="mb-1.5 block text-label-md font-semibold text-on-surface">{t("usage")}</span>
            <textarea rows={4} maxLength={5000} value={fundUsage} onChange={(event) => setFundUsage(event.target.value)} placeholder={t("usagePlaceholder")} className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-space-md py-3 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none" />
            {fieldError(fields, "fundUsage") && <span className="mt-1 block text-body-sm font-medium text-error">{fieldError(fields, "fundUsage")}</span>}
          </label>
          <TermsFields value={terms} onChange={setTerms} fields={fields} />
          <div className="rounded-xl bg-surface-container-low p-space-md">
            <p className="text-label-sm text-outline">{t("estimate")}</p>
            <p className="text-numeric-stat text-primary">{formatBDT(estimate.total, locale)}</p>
            <p className="mt-1 text-body-sm text-on-surface-variant">{t("estimateText", { count: estimate.instalments, amount: formatBDT(estimate.instalment, locale) })}</p>
          </div>
        </div>
        <div className="mt-space-lg flex justify-end border-t border-surface-container-high pt-space-md">
          <Button variant="secondary" onClick={submit} disabled={pending}>
            {pending && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
            {pending ? t("publishing") : verified ? t("publish") : t("saveDraft")}
          </Button>
        </div>
      </section>
    </div>
  );
}
