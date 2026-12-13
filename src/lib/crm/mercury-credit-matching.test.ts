import { describe, expect, it } from "vitest";
import { classifyBankCredit, pickCheckPayment, pickStripePayout, type CheckCandidate, type PayoutCandidate } from "./mercury-credit-matching";

const posted = Date.parse("2026-12-04T13:53:32Z");
const payout = (over: Partial<PayoutCandidate> = {}): PayoutCandidate => ({
  account_id: "acct_x", id: "po_1", amount_cents: 1449162, status: "paid", currency: "usd",
  arrival_date: Date.parse("2026-12-04T00:00:00Z") / 1000, already_matched: false, ...over,
});
const check = (over: Partial<CheckCandidate> = {}): CheckCandidate => ({
  id: "pay_1", quote_id: "q1", amount: 3464, paid_at: "2026-12-10", customer_name: "Stephanie Smith", already_claimed: false, ...over,
});

describe("classifyBankCredit", () => {
  it("reads Mercury's descriptions", () => {
    expect(classifyBankCredit("STRIPE; TRANSFER; SNS INTERIORS INC").kind).toBe("stripe_payout");
    expect(classifyBankCredit("Check Deposit From STEPHANIE S")).toEqual({ kind: "check_deposit", payer: "STEPHANIE S" });
    expect(classifyBankCredit("Internal Transfer").kind).toBe("internal");
    expect(classifyBankCredit("Percentage-based rule auto-transfer").kind).toBe("internal");
    expect(classifyBankCredit(null).kind).toBe("other");
  });
});

describe("pickStripePayout", () => {
  it("matches the single paid payout with the same amount near its arrival", () => {
    expect(pickStripePayout(1449162, posted, [payout()]).status).toBe("matched");
  });
  it("never reuses a payout already linked to a bank transaction", () => {
    expect(pickStripePayout(1449162, posted, [payout({ already_matched: true })]).status).toBe("unmatched");
  });
  it("leaves equal-amount payouts for review", () => {
    expect(pickStripePayout(1449162, posted, [payout(), payout({ id: "po_2" })]).status).toBe("needs_review");
  });
  it("ignores a payout that arrived far from the deposit or differs by a cent", () => {
    expect(pickStripePayout(1449162, posted, [payout({ arrival_date: Date.parse("2026-11-20T00:00:00Z") / 1000 })]).status).toBe("unmatched");
    expect(pickStripePayout(1449161, posted, [payout()]).status).toBe("unmatched");
  });
});

describe("pickCheckPayment", () => {
  const deposit = Date.parse("2026-12-10T23:01:48Z");
  it("matches the recorded check when the payer's name agrees", () => {
    expect(pickCheckPayment(346400, deposit, "STEPHANIE S", [check()]).payment?.id).toBe("pay_1");
  });
  it("does not match a lone same-amount check from someone else", () => {
    expect(pickCheckPayment(346400, deposit, "JONATHAN LORING", [check()]).status).toBe("needs_review");
  });
  it("uses the name to pick between equal amounts", () => {
    const result = pickCheckPayment(346400, deposit, "STEPHANIE S", [check(), check({ id: "pay_2", customer_name: "Ann Lee" })]);
    expect(result.payment?.id).toBe("pay_1");
  });
  it("reads a hyphenated last name", () => {
    expect(pickCheckPayment(500000, deposit, "ESTHER BEKHORE-SJODIN", [check({ amount: 5000, customer_name: "Sjodin" })]).status).toBe("matched");
  });
  it("skips a check already claimed by another deposit and old payments", () => {
    expect(pickCheckPayment(346400, deposit, "STEPHANIE S", [check({ already_claimed: true })]).status).toBe("unmatched");
    expect(pickCheckPayment(346400, deposit, "STEPHANIE S", [check({ paid_at: "2026-10-01" })]).status).toBe("unmatched");
  });
});
