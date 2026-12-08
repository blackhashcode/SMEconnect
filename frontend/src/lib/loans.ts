import type { LoanRequestStatus, OfferStatus, RepaymentFrequency } from "@/data/types";

/**
 * Badge tones for the API's status enums, plus label helpers that read the
 * `loans` catalog. Safe on server and client: pass `useTranslations("loans")`
 * or `await getTranslations("loans")` as `t`.
 */

/** A translator scoped to the `loans` namespace. */
export type LoansT = (key: string, values?: Record<string, string | number | Date>) => string;

export const frequencyLabel = (t: LoansT, frequency: RepaymentFrequency) => t(`frequency.${frequency}`);
export const requestStatusLabel = (t: LoansT, status: LoanRequestStatus) => t(`requestStatus.${status}`);
export const offerStatusLabel = (t: LoansT, status: OfferStatus) => t(`offerStatus.${status}`);

export const FREQUENCIES: RepaymentFrequency[] = ["WEEKLY", "BIWEEKLY", "MONTHLY"];

export const tenureLabel = (t: LoansT, days: number) =>
  days % 30 === 0 && days >= 30 ? t("months", { count: days / 30 }) : t("days", { count: days });

type Tone = "primary" | "secondary" | "success" | "warning" | "error" | "neutral";

export const LOAN_REQUEST_STATUS: Record<LoanRequestStatus, { tone: Tone }> = {
  DRAFT: { tone: "neutral" },
  OPEN: { tone: "primary" },
  IN_DISCUSSION: { tone: "warning" },
  PAUSED: { tone: "neutral" },
  FUNDED: { tone: "success" },
  REPAYING: { tone: "success" },
  COMPLETED: { tone: "success" },
  CANCELLED: { tone: "neutral" },
};

export const OFFER_STATUS: Record<OfferStatus, { tone: Tone }> = {
  PENDING: { tone: "primary" },
  COUNTERED: { tone: "warning" },
  ACCEPTED: { tone: "success" },
  REJECTED: { tone: "error" },
  WITHDRAWN: { tone: "neutral" },
  EXPIRED: { tone: "neutral" },
};

/** Requests that investors can still make offers on. */
export const isAcceptingOffers = (status: LoanRequestStatus) => status === "OPEN" || status === "IN_DISCUSSION";
