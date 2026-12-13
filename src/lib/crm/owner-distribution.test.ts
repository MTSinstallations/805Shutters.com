import { describe, expect, it } from "vitest";
import { jobCloseOut, ownerDistributionReadiness, type DistributionAudit } from "./owner-distribution";
import type { CrmBookkeepingRow, MtsInstallLink } from "./types";
const policy = { payoffPercent: 5, marketingPercent: 3.5, taxPercent: 0, reference: "Owner decision" };
const audit: DistributionAudit = {
  installerSettlement: { invoiceNumber: "INV1", amount: 140, settledAt: "2026-12-03T12:00:00Z", reference: "MTS receipt" },
  customerSettlement: { amount: 2000, reference: "Bank payout reconciliation" },
  costReview: { cogs: 900, expenses: 20, reference: "Final vendor invoices" },
  priorDistribution: { amount: 0, reference: "Full owner allocation ledger checked" },
};
const row = {
  id: "entry", jobId: "job", quoteId: "quote", customerName: "Customer", total: 2000, paidTotal: 2000,
  balance: 0, isPaidInFull: true, cogs: 900, expensesTotal: 20, remakeTotal: 0, salesOwner: "mike", jessicaCommission: 0, expenses: [{ amount: 20, category: "other" }],
  installationMatchStatus: "matched", installationInvoiceNumber: "INV1", installationInvoiceDocumentId: "doc",
  installationInvoiceAmount: 140, installationInvoicePaidAmount: 140, creditIn: 0, creditOut: 0,
  costMeta: { ownerDistributionAudit: audit },
  payments: [{ id: "payment", amount: 2000, external_source: "stripe", external_id: "acct:pi_1", payment_type: "credit_card" }],
} as unknown as CrmBookkeepingRow;
const link = { match_status: "verified", install_status: "complete", verified_completion_date: "2026-12-01" } as MtsInstallLink;
const processors = [{ provider: "stripe" as const, id: "pi_1", amount_cents: 200000, fee_cents: 5830, status: "succeeded" }];
const calculate = (r = row, l: MtsInstallLink | null = link) => ownerDistributionReadiness(r, l, processors, policy);
describe("owner distribution cash readiness", () => {
  it("deducts exact costs, fees and reserves and never initiates a transfer", () => {
    expect(calculate()).toMatchObject({ ready: true, eligibleAmount: 711.7, provisionalProfit: 711.7, processingFees: 58.3,
      reserves: { payoff: 100, marketing: 70, tax: 0 }, transferStatus: "No transfer initiated by this calculation" });
  });
  it("does not treat financial closure or an installation estimate as completed work", () => {
    const r = calculate({ ...row, installationMatchStatus: "unmatched", installationInvoiceAmount: 0 }, null);
    expect(r.ready).toBe(false); expect(r.provisionalProfit).toBeNull(); expect(r.eligibleAmount).toBe(0);
    expect(r.blockers).toContain("Actual installation completion has not been verified.");
  });
  it("keeps sent ACH and paid-date fallback from proving recipient settlement", () => {
    const r = calculate({ ...row, installationInvoicePaidAt: "2026-12-03", costMeta: { ownerDistributionAudit: { ...audit, installerSettlement: undefined } } });
    expect(r.ready).toBe(false); expect(r.eligibleAmount).toBe(0);
  });
  it("requires return-visit cost and does not lose the original sale scope", () => {
    const r = calculate({ ...row, costMeta: { ownerDistributionAudit: { ...audit,
      completedVisits: [{ mtsJobId: "return", completedAt: "2026-12-01T20:04:06Z", reference: "MTS report", kind: "return_trip" }] } } });
    expect(r.completedAt).toBe("2026-12-01T20:04:06Z"); expect(r.key).toBe("quote:quote");
    expect(r.blockers).toContain("Return-visit cost or a documented no-charge decision is missing.");
  });
  it("requires reserve confirmation and historical deposits rather than assuming they reached Mercury", () => {
    const r = ownerDistributionReadiness({ ...row, costMeta: {} }, link, processors, null);
    expect(r.reserves).toBeNull(); expect(r.eligibleAmount).toBe(0); expect(r.blockers.length).toBeGreaterThan(3);
  });
  it("holds conflicting manufacturer costs, refunds and duplicate payment references", () => {
    expect(calculate({ ...row, costMeta: { ownerDistributionAudit: audit, product_order_cogs_total: 950 } }).ready).toBe(false);
    expect(calculate({ ...row, payments: [...row.payments, ...row.payments] }).ready).toBe(false);
    expect(ownerDistributionReadiness(row, link, [{ ...processors[0], details: { refunded_cents: 100 } }], policy).ready).toBe(false);
  });
  it("subtracts previously distributed profit and never redistributes it", () => {
    const r = calculate({ ...row, costMeta: { ownerDistributionAudit: { ...audit, priorDistribution: { amount: 711.7, reference: "Bank transfer" } } } });
    expect(r.ready).toBe(true); expect(r.eligibleAmount).toBe(0);
  });
  it("holds fee expenses for deduplication instead of subtracting a fee twice", () => {
    expect(calculate({ ...row, expenses: [{ category: "processing_fee", amount: 20 }] as CrmBookkeepingRow["expenses"] }).ready).toBe(false);
  });
  it("includes remakes, preserves explicit buyout overrides and requires commission review", () => {
    expect(calculate({ ...row, salesOwner: null }).ready).toBe(false);
    expect(calculate({ ...row, salesOwner: "jessica", jessicaCommission: 100 }).ready).toBe(false);
    const result = calculate({ ...row, salesOwner: "jessica", jessicaCommission: 100, remakeTotal: 50, kenCutOverride: 0,
      costMeta: { ownerDistributionAudit: { ...audit, costReview: { ...audit.costReview!, expenses: 70 }, commissionReview: { amount: 100, reference: "Commission ledger reviewed" } } } });
    expect(result).toMatchObject({ ready: true, expenses: 70, commission: 100, eligibleAmount: 661.7, reserves: { payoff: 0 } });
  });
});
describe("owner close-out rule", () => {
  const rates = { payoffPercent: 10, marketingPercent: 10 };
  it("closes once the final balance and MTS invoice are in, and computes the owner distribution", () => {
    expect(jobCloseOut(row, rates)).toEqual({ closed: true, missing: [], contract: 2000, cogs: 900, mtsInvoice: 140,
      marketing: 200, payoff: 200, ownerDistribution: 560 });
  });
  it("stays open while the final balance is due", () => {
    const r = jobCloseOut({ ...row, isPaidInFull: false, balance: 500 } as CrmBookkeepingRow, rates);
    expect(r.closed).toBe(false); expect(r.missing).toEqual(["Final customer balance"]);
  });
  it("stays open without the MTS invoice and gives no distribution", () => {
    const r = jobCloseOut({ ...row, installationMatchStatus: "unmatched", installationInvoiceAmount: 0 } as unknown as CrmBookkeepingRow, rates);
    expect(r.closed).toBe(false); expect(r.missing).toEqual(["MTS installation invoice"]); expect(r.ownerDistribution).toBeNull();
  });
  it("uses a pinned payoff override and needs confirmed rates", () => {
    expect(jobCloseOut({ ...row, kenCutOverride: 0 } as unknown as CrmBookkeepingRow, rates).ownerDistribution).toBe(760);
    expect(jobCloseOut(row, null).missing).toEqual(["Marketing and payoff rates"]);
  });
});
