import type { CrmBookkeepingRow, MtsInstallLink } from "./types";

export type DistributionPolicy = { payoffPercent: number; marketingPercent: number; taxPercent: number; reference: string };
export type ProcessorPayment = { id: string; provider: "stripe" | "square"; amount_cents: number; fee_cents: number | null; status: string; details?: { refunded_cents?: number; disputed?: boolean } };
export type DistributionAudit = {
  completedVisits?: { mtsJobId: string; completedAt: string; reference: string; kind: "installation" | "return_trip" }[];
  blockers?: string[];
  installerSettlement?: { invoiceNumber: string; amount: number; settledAt: string; reference: string };
  customerSettlement?: { amount: number; reference: string };
  costReview?: { cogs: number; expenses: number; reference: string };
  returnVisitCostReference?: string;
  priorDistribution?: { amount: number; reference: string };
  commissionReview?: { amount: number; reference: string };
};
const cents = (n: number) => Math.round(n * 100);
const dollars = (n: number) => n / 100;
const validAmount = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
export function distributionAudit(row: CrmBookkeepingRow): DistributionAudit {
  return (row.costMeta?.ownerDistributionAudit ?? row.meta?.ownerDistributionAudit ?? {}) as DistributionAudit;
}
export type JobCloseOut = {
  closed: boolean;
  missing: string[];
  contract: number;
  cogs: number;
  mtsInvoice: number | null;
  marketing: number | null;
  payoff: number | null;
  ownerDistribution: number | null;
};
/** The owner's close-out rule. A job is closed once the customer's final balance
 * AND the MTS installation invoice are both in. The owner distribution is then
 * the contract total minus COGS, the MTS invoice, marketing and payoff (each a
 * share of the whole contract). This is separate from bookkeeping "closed"
 * (paid in full), which still drives partner payables. It moves no money.
 */
export function jobCloseOut(row: CrmBookkeepingRow, policy: Pick<DistributionPolicy, "payoffPercent" | "marketingPercent"> | null): JobCloseOut {
  const missing: string[] = [];
  if (!(cents(row.total) > 0)) missing.push("Contract amount");
  if (!row.isPaidInFull || cents(row.balance) > 0) missing.push("Final customer balance");
  const invoiceIn = row.installationMatchStatus === "matched" && row.installationInvoiceAmount > 0
    && Boolean(row.installationInvoiceNumber);
  if (!invoiceIn) missing.push("MTS installation invoice");
  const rates = policy && [policy.payoffPercent, policy.marketingPercent].every(n => Number.isFinite(n) && n >= 0 && n <= 100) ? policy : null;
  if (!rates) missing.push("Marketing and payoff rates");
  const share = (pct: number) => dollars(Math.round(cents(row.total) * pct / 100));
  const marketing = rates ? share(rates.marketingPercent) : null;
  const payoff = rates ? (row.kenCutOverride !== null && row.kenCutOverride !== undefined ? row.kenCutOverride : share(rates.payoffPercent)) : null;
  const mtsInvoice = invoiceIn ? row.installationInvoiceAmount : null;
  const ownerDistribution = mtsInvoice !== null && marketing !== null && payoff !== null
    ? dollars(cents(row.total) - cents(row.cogs) - cents(mtsInvoice) - cents(marketing) - cents(payoff)) : null;
  return { closed: missing.length === 0, missing, contract: row.total, cogs: row.cogs, mtsInvoice, marketing, payoff, ownerDistribution };
}
/** A cash-readiness calculation, independent of the Ken buyout/owner earnings ledger.
 * Unknown costs remain unknown. This function neither records nor initiates money movement.
 */
export function ownerDistributionReadiness(row: CrmBookkeepingRow, link: MtsInstallLink | null,
  processors: ProcessorPayment[], policy: DistributionPolicy | null) {
  const audit = distributionAudit(row), blockers: string[] = [...(audit.blockers || [])];
  const allExpenses = dollars(cents(row.expensesTotal) + cents(row.remakeTotal || 0));
  const commission = row.jessicaCommission || 0;
  if (!row.salesOwner) blockers.push("Sales ownership must be verified before excluding a commission.");
  if (row.salesOwner === "jessica" && (!audit.commissionReview?.reference
    || !validAmount(audit.commissionReview.amount) || cents(audit.commissionReview.amount) !== cents(commission)))
    blockers.push("Jessica commission requires reconciliation against the existing commission ledger.");
  const visits = (audit.completedVisits || []).filter(v => v.mtsJobId && v.reference && Number.isFinite(Date.parse(v.completedAt)));
  const linkedComplete = link?.match_status === "verified" && link.install_status === "complete" && link.verified_completion_date;
  const completedAt = visits.map(v => v.completedAt).sort().at(-1) || (linkedComplete ? `${linkedComplete}T12:00:00-08:00` : null);
  if (!completedAt) blockers.push("Actual installation completion has not been verified.");
  if (row.operationalProgress?.service === "open") blockers.push("An open service obligation needs resolution.");
  if (!row.isPaidInFull || cents(row.balance) > 0) blockers.push("The final customer balance is still open.");
  if (row.creditIn || row.creditOut) blockers.push("Customer credits need settlement and cost-allocation review.");
  let feeCents = 0, feesKnown = true;
  const seen = new Set<string>();
  for (const p of row.payments) {
    if (!p.amount) continue;
    const id = p.external_source === "stripe" ? p.external_id?.split(":").at(-1) : p.external_id;
    if (!id || !["stripe", "square"].includes(p.external_source || "")) {
      // Ledger adjustments are not a second processing charge or bank receipt.
      if (p.payment_type === "credit_card") feesKnown = false;
      continue;
    }
    const key = `${p.external_source}:${id}`;
    if (seen.has(key)) { blockers.push("A processor payment appears more than once in the ledger."); continue; }
    seen.add(key);
    const evidence = processors.find(x => x.provider === p.external_source && x.id === id);
    if (!evidence || !["succeeded", "COMPLETED"].includes(evidence.status) || evidence.amount_cents !== cents(p.amount)) {
      blockers.push("A customer payment needs matching processor evidence."); feesKnown = false; continue;
    }
    if (evidence.details?.refunded_cents || evidence.details?.disputed) blockers.push("A refunded or disputed payment needs review.");
    if (evidence.fee_cents === null || !Number.isSafeInteger(evidence.fee_cents) || evidence.fee_cents < 0) feesKnown = false;
    else feeCents += evidence.fee_cents;
  }
  if (!feesKnown) blockers.push("Actual processing fees are incomplete.");
  if (!audit.customerSettlement?.reference || !validAmount(audit.customerSettlement.amount) || cents(audit.customerSettlement.amount) < cents(row.total))
    blockers.push("Customer bank settlement, including historical deposits, needs reconciliation.");
  const invoiceKnown = row.installationMatchStatus === "matched" && row.installationInvoiceAmount > 0
    && Boolean(row.installationInvoiceNumber) && Boolean(row.installationInvoiceDocumentId);
  if (!invoiceKnown) blockers.push("An actual MTS installation invoice is missing or unverified.");
  const settlement = audit.installerSettlement;
  if (!invoiceKnown || !settlement?.reference || !Number.isFinite(Date.parse(settlement.settledAt))
    || settlement.invoiceNumber !== row.installationInvoiceNumber || cents(settlement.amount) !== cents(row.installationInvoiceAmount))
    blockers.push("MTS payment settlement is unverified; a sent ACH is not a received payment.");
  if (visits.some(v => v.kind === "return_trip") && !audit.returnVisitCostReference)
    blockers.push("Return-visit cost or a documented no-charge decision is missing.");
  const sourceCost = row.costMeta?.product_order_cogs_total ?? row.costMeta?.orderCogsTotalAmount
    ?? row.meta?.product_order_cogs_total ?? row.meta?.orderCogsTotalAmount;
  if (typeof sourceCost === "number" && cents(sourceCost) !== cents(row.cogs))
    blockers.push("Manufacturer source cost conflicts with the bookkeeping cost.");
  if (!audit.costReview?.reference || cents(audit.costReview.cogs) !== cents(row.cogs)
    || cents(audit.costReview.expenses) !== cents(allExpenses))
    blockers.push("Final manufacturer costs, expenses and reserves need reconciliation.");
  // Prior distributions must be explicitly reconciled, including a verified zero.
  if (!audit.priorDistribution?.reference || !validAmount(audit.priorDistribution.amount)) blockers.push("Prior owner distributions need reconciliation to prevent a duplicate allocation.");
  const validPolicy = policy && policy.reference && [policy.payoffPercent, policy.marketingPercent, policy.taxPercent]
    .every(n => Number.isFinite(n) && n >= 0 && n <= 100)
    && policy.payoffPercent + policy.marketingPercent + policy.taxPercent <= 100;
  if (!validPolicy) blockers.push("Reserve policy needs confirmation: CRM buyout and Mercury allocation rules differ.");
  const expenseFeeCents = row.expenses.filter(e => e.category === "processing_fee").reduce((s, e) => s + cents(e.amount), 0);
  if (expenseFeeCents) blockers.push("Processing-fee expenses need reconciliation against processor fees to avoid counting them twice.");
  const reserves = validPolicy ? {
    payoff: row.kenCutOverride !== null && row.kenCutOverride !== undefined ? row.kenCutOverride : dollars(Math.round(cents(row.total) * policy.payoffPercent / 100)),
    marketing: dollars(Math.round(cents(row.total) * policy.marketingPercent / 100)),
    tax: dollars(Math.round(cents(row.total) * policy.taxPercent / 100)),
  } : null;
  const profit = invoiceKnown && feesKnown && reserves ? dollars(cents(row.total) - cents(row.cogs)
    - cents(row.installationInvoiceAmount) - feeCents - cents(allExpenses) - cents(commission)
    - cents(reserves.payoff) - cents(reserves.marketing) - cents(reserves.tax)) : null;
  const uniqueBlockers = [...new Set(blockers)];
  return {
    key: row.quoteId ? `quote:${row.quoteId}` : `entry:${row.id}`, jobId: row.jobId, entryId: row.costRecordId || row.id,
    customerName: row.customerName, quoteNumber: row.quoteNumber, completedAt,
    scheduledDate: link?.scheduled_install_date || null, visits, customerTotal: row.total, received: row.paidTotal,
    cogs: row.cogs, installationInvoiceNumber: row.installationInvoiceNumber,
    installationCost: invoiceKnown ? row.installationInvoiceAmount : null,
    installationPaidRecorded: row.installationInvoicePaidAmount, expenses: allExpenses, commission,
    processingFees: feesKnown ? dollars(feeCents) : null, reserves, provisionalProfit: profit,
    eligibleAmount: !uniqueBlockers.length && profit !== null ? Math.max(0, dollars(cents(profit) - cents(audit.priorDistribution?.amount || 0))) : 0,
    closeOut: jobCloseOut(row, policy),
    ready: uniqueBlockers.length === 0, blockers: uniqueBlockers,
    transferStatus: "No transfer initiated by this calculation" as const,
  };
}
