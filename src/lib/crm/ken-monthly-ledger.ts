import { kenPayoffIdentity, type KenPayoffAlias } from "./ken-payoff-identity";
import { BUSINESS_PAYOFF_TARGET } from "./bookkeeping";
import { explicitAllocationHistory, historyFromKenPayment, paymentMetadataAllocations, paymentPersonFromKenPayment, partnerPaymentItemKeyForRow } from "./partner-payments";
import type { CrmBookkeepingRow, CrmKenPayment, CrmKenPaymentAllocation, CrmPartnerPaymentHistoryAllocation, CrmPartnerPaymentLedger, CrmPartnerPaymentLedgerItem } from "./types";

const money = (value: number) => Math.round(value * 100) / 100;
const text = (value: unknown) => typeof value === "string" && value.trim() ? value : null;
const valid = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));
export function pacificDate(value: string | Date) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}
export function nextKenDueDate(value: string | Date) {
  const [year, month] = pacificDate(value).split("-").map(Number);
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
}
// Date-only evidence cannot establish ordering within the day. It must be
// strictly before the payment day; timestamp evidence uses a strict cutoff.
export function eligibleBeforeCutoff(eligibleAt: string, cutoff: string) {
  return eligibleAt.length === 10 || cutoff.length === 10
    ? pacificDate(eligibleAt) < pacificDate(cutoff)
    : Date.parse(eligibleAt) < Date.parse(cutoff);
}
export const KEN_INSTALL_DATE_SOURCE = {
  mtsLink: "crm_job_mts_install_links.verified_completion_date",
  tracking: "crm_quote_bookkeeping_entries.meta.job_tracking_dates.installed_at",
  quote: "crm_quotes.installed_at"
} as const;
export type KenInstallDateSource = (typeof KEN_INSTALL_DATE_SOURCE)[keyof typeof KEN_INSTALL_DATE_SOURCE];
const LEGACY_CLOSE_REVIEW = "No MTS install completion date is stored. The payoff stays in the close-date month so the obligation is not dropped.";
const MISSING_DATE_REVIEW = "Missing install completion date and closure date. Review readiness before assigning a monthly ledger.";
const MANUAL_REVIEW = "Manual readiness needs a reason and timestamp.";

function metaRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

/** Staff-recorded install day. Entry meta wins; quote meta is the same key when no entry meta exists. */
export function trackingInstalledAt(row: { meta?: unknown; costMeta?: unknown }): string | null {
  for (const meta of [row.costMeta, row.meta]) {
    const value = metaRecord(metaRecord(meta).job_tracking_dates).installed_at;
    if (valid(value)) return value;
  }
  return null;
}

/** Invoice and service-report imports stamp installed_at with the import time. That is not an MTS completion date. */
export function quoteInstalledAtIsInferred(quote: { installed_at?: string | null; meta?: unknown } | null | undefined): boolean {
  if (!valid(quote?.installed_at)) return false;
  const meta = metaRecord(quote?.meta);
  return ["inferredInstalledAt", "installationInvoiceWorkflowAppliedAt", "completedServiceReportAppliedAt"]
    .some((key) => valid(meta[key]) && Date.parse(String(meta[key])) === Date.parse(quote!.installed_at!));
}

/**
 * Ken's month follows the MTS install/completion date stored on 805.
 * Precedence: verified complete link, then the bookkeeping tracking date, then a non-inferred quote installed_at.
 * Scheduled dates, invoice-match timestamps, and crm_jobs.meta.closedAt are not install dates.
 */
export function resolveKenInstallCompletion(input: {
  mtsLink?: { match_status?: string | null; install_status?: string | null; verified_completion_date?: string | null } | null;
  trackingInstalledAt?: string | null;
  quoteInstalledAt?: string | null;
  quoteInstallInferred?: boolean;
}): { at: string; source: KenInstallDateSource } | null {
  const link = input.mtsLink;
  if (link?.match_status === "verified" && link.install_status === "complete" && valid(link.verified_completion_date)) {
    return { at: link.verified_completion_date!, source: KEN_INSTALL_DATE_SOURCE.mtsLink };
  }
  if (valid(input.trackingInstalledAt)) return { at: input.trackingInstalledAt!, source: KEN_INSTALL_DATE_SOURCE.tracking };
  if (!input.quoteInstallInferred && valid(input.quoteInstalledAt)) return { at: input.quoteInstalledAt!, source: KEN_INSTALL_DATE_SOURCE.quote };
  return null;
}

function quoteInstallFromCompletedAt(row: { completedAt?: string | null; installationMatchedAt?: string | null }): string | null {
  if (!valid(row.completedAt)) return null;
  // completedAt falls back to the invoice-match timestamp when no quote install date exists. That match time is not completion.
  if (row.installationMatchedAt && row.completedAt === row.installationMatchedAt) return null;
  return row.completedAt!;
}

export function kenInstallCompletionForBookkeepingRow(input: {
  row: CrmBookkeepingRow;
  mtsLink?: { match_status?: string | null; install_status?: string | null; verified_completion_date?: string | null } | null;
  quote?: { installed_at?: string | null; meta?: unknown } | null;
}): { at: string; source: KenInstallDateSource } | null {
  if (input.row.installCompletedAt !== undefined || input.row.installCompletionSource !== undefined) {
    if (!valid(input.row.installCompletedAt)) return null;
    return { at: input.row.installCompletedAt!, source: input.row.installCompletionSource || KEN_INSTALL_DATE_SOURCE.quote };
  }
  return resolveKenInstallCompletion({
    mtsLink: input.mtsLink,
    trackingInstalledAt: trackingInstalledAt(input.row),
    quoteInstalledAt: input.quote ? input.quote.installed_at : quoteInstallFromCompletedAt(input.row),
    quoteInstallInferred: input.quote ? quoteInstalledAtIsInferred(input.quote) : false
  });
}

export function kenPayoffPeriodMonth(value: string) {
  return `${pacificDate(value).slice(0, 7)}-01`;
}

export function kenPayableReadiness(row: CrmBookkeepingRow) {
  const correction = (row.meta?.kenPayableReadiness || row.meta?.ownerPayableReadiness) as { ready?: unknown; reason?: string; updatedAt?: string } | undefined;
  if (typeof correction?.ready === "boolean") {
    const accepted = Boolean(correction.reason?.trim() && valid(correction.updatedAt));
    if (accepted) {
      return { ready: Boolean(correction.ready), automatic: false, reason: correction.reason || "", revision: correction.updatedAt || null,
        eligibleAt: correction.ready ? correction.updatedAt! : null, reviewReason: null as string | null, installSource: null as KenInstallDateSource | null };
    }
  }
  // Any MTS install in a calendar month earns 10% of the contract in that month, paid or not.
  const install = kenInstallCompletionForBookkeepingRow({ row });
  if (row.total > 0 && install) {
    return { ready: true, automatic: true, reason: "", revision: correction?.updatedAt || null,
      eligibleAt: install.at, reviewReason: null, installSource: install.source };
  }
  // Jobs sold before an install date was stored keep the close-date month. They are not dropped.
  const closed = row.jobStatus === "closed" || (!row.jobStatus && row.status === "closed");
  const paidClosed = row.total > 0 && row.isPaidInFull && closed;
  if (paidClosed && valid(row.jobClosedAt)) {
    return { ready: true, automatic: true, reason: "", revision: correction?.updatedAt || null,
      eligibleAt: row.jobClosedAt!, reviewReason: LEGACY_CLOSE_REVIEW, installSource: null };
  }
  return { ready: false, automatic: true, reason: "", revision: correction?.updatedAt || null, eligibleAt: null, installSource: null,
    reviewReason: paidClosed ? MISSING_DATE_REVIEW : typeof correction?.ready === "boolean" ? MANUAL_REVIEW : null };
}

function sameIdentity(a: CrmPartnerPaymentHistoryAllocation, b: CrmPartnerPaymentHistoryAllocation) {
  // Conflicting stable identifiers cannot be rescued by a matching name or key.
  for (const field of ["quoteId", "bookkeepingEntryId", "jobId"] as const) if (a[field] && b[field] && a[field] !== b[field]) return false;
  return a.itemKey === b.itemKey || Boolean(a.quoteId && a.quoteId === b.quoteId) || Boolean(a.bookkeepingEntryId && a.bookkeepingEntryId === b.bookkeepingEntryId);
}
const checkboxEntry = (payment: CrmKenPayment) => /^Manual paid checkbox reconciliation for /i.test(payment.note || "") || payment.meta?.batchSource === "manual_paid_checkbox_reconciliation";

/** A read-only projection: source payments and allocations are never rewritten. */
export function reconcileKenMonthlyLedger(ledger: CrmPartnerPaymentLedger, input: { rows: CrmBookkeepingRow[]; kenPayments: CrmKenPayment[]; kenAllocations?: CrmKenPaymentAllocation[]; now?: Date | string; kenPayoffRegistry?: KenPayoffAlias[] }) {
  const identityGroups = kenPayoffIdentity(input.rows, input.kenPayoffRegistry);
  const identityReview = [...identityGroups.review];
  const now = new Date(input.now || new Date());
  const today = pacificDate(now);
  let dueDate = nextKenDueDate(now);
  const review: NonNullable<CrmPartnerPaymentLedger["kenMonthly"]>["review"] = [];
  const raw = input.kenPayments.filter(payment => paymentPersonFromKenPayment(payment) === "ken");
  const allocations = input.kenAllocations || [];
  const history = raw.map(payment => {
    const batch = historyFromKenPayment(payment);
    const explicit = allocations.filter(allocation => allocation.payment_id === payment.id).map(explicitAllocationHistory);
    batch.allocations = explicit.length ? explicit : paymentMetadataAllocations(payment.id, "ken", payment.meta);
    batch.recordedAmount = batch.amount;
    batch.paymentCutoffAt = text(payment.meta?.paymentCutoffAt);
    batch.dueDate = text(payment.meta?.dueDate);
    batch.dateReviewRequired = !valid(batch.paymentCutoffAt) || !batch.dueDate || batch.allocations.some(a => !valid(a.eligibleAt));
    const balanced = money(batch.allocations.reduce((sum, allocation) => sum + allocation.amount, 0)) === batch.amount;
    batch.reconciliation = { status: balanced ? "payment" : "review", matchedBatchIds: [], reason: balanced ? "Recorded payment; exact allocations retained." : "Allocation amounts do not equal the payment; review before applying to jobs." };
    if (!balanced) review.push({ id: `allocation-total:${batch.id}`, label: batch.paidOn || batch.id, reason: batch.reconciliation.reason });
    if (batch.dateReviewRequired) review.push({ id: batch.id, label: batch.paidOn || batch.id, reason: "Historical cutoff, due date, or eligibility time is missing; allocations remain frozen." });
    return batch;
  });
  const byId = new Map(history.map(batch => [batch.id, batch]));
  const actual = raw.filter(payment => !checkboxEntry(payment)).map(payment => byId.get(payment.id)!);
  if (today.endsWith("-01") && !actual.some(batch => batch.paidOn === today)) dueDate = today;
  const consumed = new Set<string>();
  for (const marker of raw.filter(checkboxEntry)) {
    const batch = byId.get(marker.id)!;
    const matches = batch.allocations.map(a => actual.filter(candidate => candidate.reconciliation?.status === "payment").flatMap(candidate => candidate.allocations.filter(b => !consumed.has(b.id) && money(a.amount) === money(b.amount) && (sameIdentity(a, b) || Boolean(identityGroups.resolve(a) && identityGroups.resolve(a) === identityGroups.resolve(b)))).map(b => ({ batch: candidate, allocation: b }))));
    const matchedIds = matches.map(m => m[0]?.allocation.id);
    const confirmed = matches.length > 0 && matches.every(m => m.length === 1) && new Set(matchedIds).size === matchedIds.length && money(batch.allocations.reduce((sum, a) => sum + a.amount, 0)) === batch.amount;
    if (confirmed) {
      matches.forEach(m => consumed.add(m[0].allocation.id));
      batch.recordedAmount = 0;
      batch.reconciliation = { status: "confirmed_duplicate", matchedBatchIds: [...new Set(matches.map(m => m[0].batch.id))], reason: "Historical checkbox entry is already included in the linked payment batch. Original record retained." };
    } else {
      batch.reconciliation = { status: "review", matchedBatchIds: [], reason: "Checkbox entry cannot be uniquely reconciled by exact job identity and amount." };
      review.push({ id: batch.id, label: batch.note || batch.id, reason: batch.reconciliation.reason });
    }
  }
  const items: CrmPartnerPaymentLedgerItem[] = [];
  const remainingAllocations = new Set(history.flatMap(batch => batch.recordedAmount ? batch.allocations.map(a => a.id) : []));
  for (const group of identityGroups.groups) {
    const { row, canonicalKey, aliasKeys } = group;
    const itemKey = partnerPaymentItemKeyForRow("ken", row);
    const readiness = kenPayableReadiness(row);
    const identity = { itemKey, quoteId: row.quoteId, bookkeepingEntryId: row.source === "crm_quote" ? null : row.id, jobId: row.jobId };
    const match = (a: CrmPartnerPaymentHistoryAllocation) => identityGroups.resolve(a) === canonicalKey;
    const uncertain = history.some(batch => batch.reconciliation?.status !== "confirmed_duplicate" && batch.allocations.some(a =>
      (identityGroups.related(a, canonicalKey) || (!identityGroups.hasKnownContractIdentity(a) && a.jobId && a.jobId === row.jobId)) && (batch.reconciliation?.status !== "payment" || !match(a))));
    if (uncertain) {
      identityReview.push({ itemKey, customerName: row.customerName, quoteNumber: row.quoteNumber, canonicalKey, status: "blocked", reason: "Historical allocation needs review before this contract can be paid again." });
      continue;
    }
    const paidAllocations = history.filter(batch => batch.recordedAmount && batch.reconciliation?.status === "payment").flatMap(batch => batch.allocations).filter(match);
    const paidAmount = money(paidAllocations.reduce((sum, a) => sum + a.amount, 0));
    const datedReady = readiness.ready && Boolean(readiness.eligibleAt) && pacificDate(readiness.eligibleAt!) <= pacificDate(now);
    if (readiness.reviewReason) review.push({ id: itemKey, label: row.customerName, reason: readiness.reviewReason });
    if (!datedReady && !paidAmount) continue;
    const entitlement = group.entitlement;
    // Historical allocations remain paid even if the current job was reopened.
    // Only the currently eligible remainder can enter a new monthly ledger.
    const owedAmount = datedReady ? Math.max(entitlement, paidAmount) : paidAmount;
    const remainingAmount = money(Math.max(owedAmount - paidAmount, 0));
    if (paidAmount > entitlement) review.push({ id: itemKey, label: row.customerName, reason: "Recorded allocations exceed the current contract's 10% entitlement." });
    paidAllocations.forEach(a => { remainingAllocations.delete(a.id); a.resolvedItemKey = itemKey; a.resolution = "exact_key"; });
    items.push({ canonicalObligationKey: canonicalKey, aliasKeys, id: itemKey, person: "ken", source: row.source, ...identity, quoteIdAliases: row.quoteIdAliases || [], customerName: row.customerName, quoteNumber: row.quoteNumber,
      closedAt: readiness.eligibleAt, eligibleAt: readiness.eligibleAt, dueDate: readiness.eligibleAt ? nextKenDueDate(readiness.eligibleAt) : null,
      periodMonth: readiness.eligibleAt ? kenPayoffPeriodMonth(readiness.eligibleAt) : null, sourceStatus: row.liveStatus || row.status, salesOwner: row.salesOwner, total: row.total, advertisingReserve: row.advertisingReserve,
      owedAmount, paidAmount, remainingAmount, paymentState: remainingAmount ? paidAmount ? "partial" : "unpaid" : "paid", explicitAllocationIds: paidAllocations.map(a => a.id), legacyPaidAmount: 0,
      rawExplicitPaidAmount: money(allocations.filter(a => identityGroups.resolve({ itemKey: a.item_key, quoteId: a.quote_id, bookkeepingEntryId: a.bookkeeping_entry_id }) === canonicalKey).reduce((sum, a) => sum + a.amount, 0)), reviewReason: readiness.reviewReason });
  }
  for (const batch of history.filter(batch => batch.recordedAmount)) {
    batch.unappliedAmount = money(Math.max(0, batch.amount - batch.allocations.filter(a => !remainingAllocations.has(a.id)).reduce((sum, a) => sum + a.amount, 0)));
    if (batch.unappliedAmount > 0) review.push({ id: `unallocated:${batch.id}`, label: batch.paidOn || batch.id, reason: `${batch.unappliedAmount.toFixed(2)} has no confirmed current job allocation. It will not pay a different job.` });
  }
  // The old synthetic Elizabeth $63.30 adjustment was never a cash payment.
  // Exact checkbox-to-batch reconciliation above retains its source history;
  // only persisted payments contribute to the overall buyout balance.
  const recordedTotal = money(history.reduce((sum, b) => sum + (b.recordedAmount || 0), 0));
  let runningPaid = 0;
  const payments = history.filter(b => b.recordedAmount).sort((a, b) => (a.paidOn || a.createdAt).localeCompare(b.paidOn || b.createdAt)).map(b => {
    runningPaid = money(runningPaid + b.recordedAmount!);
    return { id: b.id, paidOn: b.paidOn, amount: b.recordedAmount!, note: b.note, createdByEmail: b.createdByEmail, runningPaid, remainingBalance: money(Math.max(BUSINESS_PAYOFF_TARGET - runningPaid, 0)) };
  });
  const activeItems = items.filter(item => item.remainingAmount > 0);
  const earned = money(items.reduce((sum, item) => sum + item.owedAmount, 0));
  const owed = money(activeItems.reduce((sum, item) => sum + item.remainingAmount, 0));
  ledger.people.ken = { ...ledger.people.ken, earned, paid: recordedTotal, owed, advanceBalance: 0, items, activeItems, jobCount: items.length, activeJobCount: activeItems.length };
  ledger.activeItems = [...ledger.activeItems.filter(item => item.person !== "ken"), ...activeItems];
  ledger.history = [...ledger.history.filter(batch => batch.person !== "ken"), ...history].sort((a, b) => (b.paidOn || b.createdAt).localeCompare(a.paidOn || a.createdAt));
  ledger.kenBuyout = { target: BUSINESS_PAYOFF_TARGET, totalPaid: recordedTotal, remainingBalance: money(Math.max(BUSINESS_PAYOFF_TARGET - recordedTotal, 0)), paidPct: Math.min(100, recordedTotal / BUSINESS_PAYOFF_TARGET * 100), paymentCount: payments.length, payments };
  const monthlyItems = activeItems.filter(item => item.dueDate && item.dueDate <= dueDate);
  ledger.kenMonthly = { dueDate, total: money(monthlyItems.reduce((sum, item) => sum + item.remainingAmount, 0)), recordedTotal, excludedDuplicates: money(history.reduce((sum, b) => sum + b.amount - (b.recordedAmount || 0), 0)), items: monthlyItems, review, identityReview };
  return ledger;
}
