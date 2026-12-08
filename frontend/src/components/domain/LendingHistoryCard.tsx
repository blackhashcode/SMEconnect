import Link from "next/link";
import { History } from "lucide-react";
import { Card, SectionHeading } from "@/components/ui/Card";
import type { LendingHistory } from "@/lib/api";
import { formatBDT, formatBDTCompact, formatNumber } from "@/lib/format";
import { tenureLabel } from "@/lib/loans";
import { cn } from "@/lib/cn";
import { useLocale, useTranslations } from "next-intl";

const STATUS_TONE: Record<string, string> = {
  ACTIVE: "bg-primary-fixed text-primary",
  COMPLETED: "bg-success-container text-success",
  DEFAULTED: "bg-error-container text-error",
};

/** A member's lending track record: totals, on-time rate and each agreed loan. */
export function LendingHistoryCard({ history, name }: { history: LendingHistory | null; name: string }) {
  const t = useTranslations("loans");
  const h = useTranslations("loans.history");
  const locale = useLocale();
  if (!history) return null;
  const { summary, loans } = history;
  const borrower = history.role === "OWNER";
  const stats = [
    { label: borrower ? h("loansTaken") : h("loansGiven"), value: formatNumber(summary.loans, locale) },
    { label: h("completed"), value: formatNumber(summary.completed, locale) },
    { label: borrower ? h("totalBorrowed") : h("totalLent"), value: formatBDTCompact(summary.totalPrincipalBdt, locale) },
    { label: h("paidOnTime"), value: summary.onTimeRatePct === null ? "—" : `${formatNumber(summary.onTimeRatePct, locale)}%` },
  ];

  return (
    <Card className="p-space-lg">
      <SectionHeading
        eyebrow={h("eyebrow")}
        title={h("title")}
        description={borrower ? h("descBorrower", { name }) : h("descLender", { name })}
      />
      <div className="mt-space-md grid grid-cols-2 gap-space-sm sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-surface-container-low p-space-sm">
            <p className="text-label-sm uppercase tracking-wide text-outline">{s.label}</p>
            <p className="mt-0.5 text-headline-sm text-on-surface">{s.value}</p>
          </div>
        ))}
      </div>
      {summary.overdueInstalments > 0 && (
        <p className="mt-space-sm text-body-sm font-semibold text-error">{h("overdueCount", { count: summary.overdueInstalments })}</p>
      )}
      {loans.length === 0 ? (
        <p className="mt-space-md flex items-center gap-1.5 text-body-sm text-on-surface-variant"><History className="h-4 w-4" aria-hidden /> {h("none")}</p>
      ) : (
        <ul className="mt-space-md divide-y divide-surface-container-high">
          {loans.slice(0, 8).map((loan) => {
            const tone = STATUS_TONE[loan.status] ?? "bg-surface-container-high text-on-surface-variant";
            const label = STATUS_TONE[loan.status] ? h(`status.${loan.status}`) : loan.status;
            return (
              <li key={loan.id} className="flex flex-wrap items-center gap-x-space-md gap-y-1 py-space-sm">
                <div className="min-w-0 flex-1">
                  <p className="text-label-md font-bold text-on-surface">
                    {/* Word order differs by language, so the whole phrase is one message. */}
                    {h.rich(loan.role === "borrowed" ? "borrowedFrom" : "lentTo", {
                      amount: formatBDT(loan.principalBdt, locale),
                      name: loan.counterparty.name,
                      muted: (chunks) => <span className="font-normal text-on-surface-variant">{chunks}</span>,
                      who: (chunks) => (
                        <Link href={loan.counterparty.role === "OWNER" ? `/businesses/${loan.counterparty.id}` : `/investors/${loan.counterparty.id}`} className="text-primary hover:underline">{chunks}</Link>
                      ),
                    })}
                  </p>
                  <p className="text-body-sm text-on-surface-variant">
                    {t("ratePa", { rate: loan.interestRatePct })} · {tenureLabel(t, loan.tenureDays)} · {h("instalmentsPaid", { paid: loan.repayments.paid, total: loan.repayments.total })}
                    {loan.repayments.overdue > 0 && <span className="font-semibold text-error"> · {h("overdue", { count: loan.repayments.overdue })}</span>}
                  </p>
                </div>
                <span className={cn("rounded-full px-2.5 py-1 text-label-sm font-semibold", tone)}>{label}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
