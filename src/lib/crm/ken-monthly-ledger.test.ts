import { describe, it, expect } from "vitest";
import { payableFixtureRow } from "../../../e2e/fixtures/payables-data";
import { buildOwnerPayablesLedger } from "./owner-payables";
import { eligibleBeforeCutoff, kenPayableReadiness, nextKenDueDate, quoteInstalledAtIsInferred, resolveKenInstallCompletion } from "./ken-monthly-ledger";
import type { CrmKenPayment } from "./types";
const now = "2026-09-18T19:00:00Z";
const row = (id = "one", total = 1000) => payableFixtureRow({ id, jobId: `job-${id}`, total, jobClosedAt: "2026-09-10T20:00:00Z", completedAt: "2026-09-10T19:00:00Z", payments: [{ ...payableFixtureRow().payments[0], amount: total, paid_at: "2026-09-09" }] });
function payment(id: string, amount: number, item = "one", extra: Partial<CrmKenPayment> = {}): CrmKenPayment {
  return { id, amount, created_at: now, updated_at: now, paid_on: "2026-09-01", period_month: null, note: "Payment", created_by_email: null, meta: { selectedItemAllocations: [{ item_key: `ken:manual:${item}`, bookkeeping_entry_id: item, source: "manual", amount }] }, ...extra };
}
const ledger = (rows = [row()], kenPayments: CrmKenPayment[] = []) => buildOwnerPayablesLedger({ rows, kenPayments, commissionPayments: [], now });
describe("Ken reconciled monthly ledger", () => {
  it("reconciles the three payments and $3,778 checkbox entries including Elizabeth exactly once", () => {
    const july = [134.3,523,250,270.4,211.3,250,105.4,77.5,308,32.5,348,385,48.3,771];
    const makeBatch = (id: string, date: string, amounts: number[], start: number) => payment(id, Math.round(amounts.reduce((a,b) => a+b,0)*100)/100, "unused", { paid_on: date, meta: { selectedItemAllocations: amounts.map((amount,i) => ({ item_key: `ken:manual:job-${start+i}`, bookkeeping_entry_id: `job-${start+i}`, source: "manual", amount })) } });
    const aug = [63.3,5391.14];
    const payments = [makeBatch("july", "2026-07-04", july,0),makeBatch("aug", "2026-08-02",aug,14),makeBatch("sept","2026-09-01",[4160.53],16), ...[...july,63.3].map((amount,i) => payment(`marker-${i}`, amount, `job-${i}`, { note: "Manual paid checkbox reconciliation for customer" }))];
    const rows = [...july,...aug,4160.53].map((amount,i) => row(`job-${i}`,Math.round(amount*1000)/100));
    const source = structuredClone({rows,payments});
    const result = ledger(rows,payments);
    expect(result.kenMonthly).toMatchObject({ recordedTotal:13329.67,excludedDuplicates:3778,dueDate:"2026-10-01" });
    expect(result.kenBuyout).toMatchObject({ totalPaid:13329.67,remainingBalance:486670.33,paymentCount:3 });
    expect(result.history.filter(b=>b.reconciliation?.status === "confirmed_duplicate")).toHaveLength(15);
    expect(result.people.ken.items.reduce((sum,item)=>sum+item.paidAmount,0)).toBeCloseTo(13329.67);
    expect({rows,payments}).toEqual(source);
    expect(ledger(JSON.parse(JSON.stringify(rows)),JSON.parse(JSON.stringify(payments)))).toEqual(result);
  });
  it("never uses old checkbox balances to pay newer jobs", () => {
    const result = ledger([row("old"),row("new")], [payment("batch",100,"old"),payment("marker",100,"old",{note:"Manual paid checkbox reconciliation for old"})]);
    expect(result.people.ken.items.find(i=>i.itemKey.endsWith(":new"))).toMatchObject({paidAmount:0,remainingAmount:100});
    expect(result.people.ken.owed).toBe(100);
  });
  it("does not reconcile by customer name, amount alone, or an ambiguous allocation", () => {
    const marker=payment("marker",100,"other",{note:"Manual paid checkbox reconciliation for same name"});
    expect(ledger([row()], [payment("batch",100),marker]).history.find(b=>b.id==="marker")?.reconciliation?.status).toBe("review");
    const duplicate=payment("marker",100,"one",{note:marker.note});
    expect(ledger([row()], [payment("batch",100),payment("second",100),duplicate]).history.find(b=>b.id==="marker")?.reconciliation?.status).toBe("review");
  });
  it("preserves partial allocations, carries the remainder, and freezes paid batches", () => {
    const source=payment("partial",40);
    const before=structuredClone(source);
    const result=ledger([row(),row("new")],[source]);
    expect(result.people.ken.items[0]).toMatchObject({paidAmount:40,remainingAmount:60,paymentState:"partial"});
    expect(result.kenMonthly?.total).toBe(160);
    expect(result.history[0].allocations).toHaveLength(1);
    expect(source).toEqual(before);
  });
  it("uses the install date for an unpaid job and keeps a paid closed job that has no install date", () => {
    const unpaid = {...row(), isPaidInFull:false, balance:400, jobStatus:"installed" as const, jobClosedAt:null};
    expect(ledger([unpaid]).people.ken.items[0]).toMatchObject({eligibleAt:"2026-09-10T19:00:00Z", periodMonth:"2026-09-01", dueDate:"2026-10-01", owedAmount:100, remainingAmount:100, paidAmount:0});
    const closedAt = "2026-09-10T20:00:00Z";
    const unproven = {...row(), isInstallationComplete:false, completedAt:null, installationMatchedAt:null, installationMatchStatus:"unmatched" as const, payments:[] as ReturnType<typeof row>["payments"]};
    expect(ledger([unproven]).people.ken.items[0]).toMatchObject({eligibleAt:closedAt, dueDate:"2026-10-01", periodMonth:"2026-09-01", owedAmount:100, remainingAmount:100, reviewReason:expect.stringMatching(/not dropped/)});
    const laterInstall = {...row(), completedAt:"2026-10-21T19:00:00Z", installationMatchedAt:"2026-10-22T19:00:00Z"};
    expect(kenPayableReadiness(laterInstall)).toMatchObject({ready:true, eligibleAt:"2026-10-21T19:00:00Z", reviewReason:null});
    expect(ledger([laterInstall]).people.ken.items).toHaveLength(0);
    const october = buildOwnerPayablesLedger({rows:[laterInstall], kenPayments:[], commissionPayments:[], now:"2026-10-22T19:00:00Z"});
    expect(october.people.ken.items[0]).toMatchObject({dueDate:"2026-11-01", periodMonth:"2026-10-01"});
    const quoteOnly = payableFixtureRow({id:"weekas", source:"crm_quote", quoteId:"weekas-quote", quoteNumber:"805-0300", customerName:"Weekas", jobId:"weekas-job", jobStatus:"closed", jobClosedAt:"2026-11-12T20:00:00Z", total:2500, isPaidInFull:true, isInstallationComplete:false, completedAt:null, installationMatchedAt:null, installationMatchStatus:"unmatched", payments:[], creditsIn:[]});
    const november = buildOwnerPayablesLedger({rows:[quoteOnly], kenPayments:[], commissionPayments:[], now:"2026-11-29T19:00:00Z"});
    expect(november.people.ken.items[0]).toMatchObject({quoteNumber:"805-0300", customerName:"Weekas", owedAmount:250, eligibleAt:"2026-11-12T20:00:00Z", dueDate:"2026-12-01", periodMonth:"2026-11-01", remainingAmount:250, paidAmount:0});
    const missingDates = ledger([{...row(), jobClosedAt:null, completedAt:null, installationMatchedAt:null}]);
    expect(missingDates.kenMonthly?.items).toHaveLength(0);
    expect(missingDates.kenMonthly?.review[0].reason).toMatch(/Missing install completion date and closure date/);
    expect(kenPayableReadiness({...row(), jobClosedAt:null, completedAt:null, installationMatchedAt:null}).eligibleAt).toBeNull();
    expect(kenPayableReadiness({...row(), jobClosedAt:null}).eligibleAt).toBe("2026-09-10T19:00:00Z");
  });
  it("buckets December installs by completion date and keeps earlier installs out of December", () => {
    const installed = (patch: Parameters<typeof payableFixtureRow>[0]) => payableFixtureRow({
      isPaidInFull: false, balance: 100, jobStatus: "installed", status: "installed", jobClosedAt: "2026-12-05", payments: [], creditsIn: [], installationMatchedAt: null, ...patch
    });
    const phillips = installed({ id: "phillips", jobId: "3037eb6f-69f8-4a59-97f2-7488a5289d8b", customerName: "Russell Phillips", quoteNumber: "805-0527", total: 9777.2, completedAt: "2026-12-09", installCompletedAt: "2026-12-09", installCompletionSource: "crm_job_mts_install_links.verified_completion_date" });
    const loe = installed({ id: "loe", jobId: "b137691c-d038-42d3-b935-41a712a04865", customerName: "Toni Loe", quoteNumber: "805-0586", total: 1616.1, completedAt: "2026-12-17", installCompletedAt: "2026-12-17", installCompletionSource: "crm_quotes.installed_at" });
    const tala = installed({ id: "tala", jobId: "job-tala", customerName: "Tala Hishmeh", quoteNumber: "805-0229", total: 4000, isPaidInFull: true, balance: 0, jobStatus: "closed", status: "closed", completedAt: "2026-11-04", installCompletedAt: "2026-11-04", installCompletionSource: "crm_quotes.installed_at", jobClosedAt: "2026-12-02" });
    const jesse = installed({ id: "jesse", jobId: "job-jesse", customerName: "Jesse Brister", quoteNumber: "805-0455", total: 2500, isPaidInFull: true, balance: 0, jobStatus: "closed", status: "closed", completedAt: "2026-11-14", installCompletedAt: "2026-11-14", installCompletionSource: "crm_quote_bookkeeping_entries.meta.job_tracking_dates.installed_at", jobClosedAt: "2026-12-08" });
    const legacy = payableFixtureRow({ id: "legacy", jobId: "job-legacy", customerName: "Legacy Close", total: 800, jobStatus: "closed", jobClosedAt: "2026-09-15", completedAt: null, installationMatchedAt: null, installCompletedAt: null, payments: [{ ...payableFixtureRow().payments[0], amount: 800, paid_at: "2026-09-20" }] });
    const undated = payableFixtureRow({ id: "undated", jobId: "job-undated", customerName: "Undated Closed", total: 900, jobStatus: "closed", jobClosedAt: null, completedAt: null, installationMatchedAt: null, installCompletedAt: null, payments: [{ ...payableFixtureRow().payments[0], amount: 900, paid_at: "2026-08-01" }] });
    const paidDec = installed({ id: "paid-dec", jobId: "job-paid-dec", customerName: "Already Paid", quoteNumber: "805-0001", total: 1000, completedAt: "2026-12-05", installCompletedAt: "2026-12-05", installCompletionSource: "crm_quotes.installed_at" });
    const rows = [phillips, loe, tala, jesse, legacy, undated, paidDec];
    const result = buildOwnerPayablesLedger({ rows, kenPayments: [payment("paid", 100, "paid-dec")], commissionPayments: [], now: "2026-12-18T20:00:00Z" });
    const inMonth = (month: string) => result.people.ken.items.filter(item => item.periodMonth === month);
    const decemberUnpaid = inMonth("2026-12-01").filter(item => item.remainingAmount > 0);
    expect(decemberUnpaid.map(item => item.quoteNumber).sort()).toEqual(["805-0527", "805-0586"]);
    expect(decemberUnpaid.find(item => item.quoteNumber === "805-0527")).toMatchObject({ owedAmount: 977.72, remainingAmount: 977.72, paidAmount: 0 });
    expect(decemberUnpaid.find(item => item.quoteNumber === "805-0586")).toMatchObject({ owedAmount: 161.61, remainingAmount: 161.61, paidAmount: 0 });
    expect(decemberUnpaid.reduce((sum, item) => sum + item.remainingAmount, 0)).toBeCloseTo(1139.33);
    expect(inMonth("2026-11-01").map(item => item.quoteNumber).sort()).toEqual(["805-0229", "805-0455"]);
    expect(inMonth("2026-11-01").reduce((sum, item) => sum + item.remainingAmount, 0)).toBeCloseTo(650);
    expect(inMonth("2026-09-01").find(item => item.customerName === "Legacy Close")).toMatchObject({ owedAmount: 80, remainingAmount: 80, reviewReason: expect.stringMatching(/not dropped/) });
    expect(result.people.ken.items.find(item => item.customerName === "Already Paid")).toMatchObject({ periodMonth: "2026-12-01", paidAmount: 100, remainingAmount: 0, paymentState: "paid" });
    expect(result.kenMonthly?.items.some(item => item.customerName === "Already Paid")).toBe(false);
    expect(result.people.ken.items.some(item => item.customerName === "Undated Closed")).toBe(false);
    expect(result.kenMonthly?.review.some(entry => entry.label === "Undated Closed" && /Missing install completion date/.test(entry.reason))).toBe(true);
    expect(result.kenMonthly?.items.some(item => item.quoteNumber === "805-0229")).toBe(true);
    expect(result.kenMonthly?.total).toBeCloseTo(1139.33 + 650 + 80);
    for (const quoteNumber of ["805-0229", "805-0455"]) expect(decemberUnpaid.some(item => item.quoteNumber === quoteNumber)).toBe(false);
  });
  it("reads install dates in link, tracking, then quote order and ignores inferred or match-only dates", () => {
    expect(resolveKenInstallCompletion({
      mtsLink: { match_status: "verified", install_status: "complete", verified_completion_date: "2026-12-09" },
      trackingInstalledAt: "2026-12-01",
      quoteInstalledAt: "2026-11-01"
    })).toEqual({ at: "2026-12-09", source: "crm_job_mts_install_links.verified_completion_date" });
    expect(resolveKenInstallCompletion({
      mtsLink: { match_status: "verified", install_status: "scheduled", verified_completion_date: "2026-12-02" },
      trackingInstalledAt: "2026-12-04"
    })).toEqual({ at: "2026-12-04", source: "crm_quote_bookkeeping_entries.meta.job_tracking_dates.installed_at" });
    expect(resolveKenInstallCompletion({ quoteInstalledAt: "2026-12-17T18:00:00Z", quoteInstallInferred: false })?.source).toBe("crm_quotes.installed_at");
    expect(resolveKenInstallCompletion({ quoteInstalledAt: "2026-12-17T18:00:00Z", quoteInstallInferred: true })).toBeNull();
    expect(resolveKenInstallCompletion({ mtsLink: { match_status: "ambiguous", install_status: "complete", verified_completion_date: "2026-12-09" } })).toBeNull();
    expect(quoteInstalledAtIsInferred({ installed_at: "2026-12-17T18:00:00Z", meta: { inferredInstalledAt: "2026-12-17T18:00:00Z" } })).toBe(true);
    expect(quoteInstalledAtIsInferred({ installed_at: "2026-12-17T18:00:00Z", meta: { installationInvoiceWorkflowAppliedAt: "2026-12-18T18:00:00Z" } })).toBe(false);
    const tracked = kenPayableReadiness({ ...row(), completedAt: "2026-06-10T00:00:00.000Z", installationMatchedAt: "2026-06-10T00:00:00.000Z", jobClosedAt: "2026-12-01", costMeta: { job_tracking_dates: { installed_at: "2026-10-16" } } });
    expect(tracked).toMatchObject({ eligibleAt: "2026-10-16", installSource: "crm_quote_bookkeeping_entries.meta.job_tracking_dates.installed_at" });
  });
  it("assigns a September install to the October payment date and uses Pacific month boundaries", () => {
    expect(ledger().kenMonthly?.items[0].dueDate).toBe("2026-10-01");
    expect(nextKenDueDate("2026-10-01T01:00:00Z")).toBe("2026-10-01");
    expect(nextKenDueDate("2026-10-01T08:00:00Z")).toBe("2026-11-01");
    expect(nextKenDueDate("2026-12-31")).toBe("2027-01-01");
  });
  it("handles same-day cutoffs strictly and flags date-only ordering as unsafe", () => {
    expect(eligibleBeforeCutoff("2026-09-01T16:00:00Z","2026-09-01T17:00:00Z")).toBe(true);
    expect(eligibleBeforeCutoff("2026-09-01T17:00:00Z","2026-09-01T17:00:00Z")).toBe(false);
    expect(eligibleBeforeCutoff("2026-09-01T18:00:00Z","2026-09-01T17:00:00Z")).toBe(false);
    expect(eligibleBeforeCutoff("2026-09-01","2026-09-01T17:00:00Z")).toBe(false);
    expect(eligibleBeforeCutoff("2026-08-31","2026-09-01")).toBe(true);
  });
  it("keeps the first-of-month ledger due today until a payment is recorded", () => {
    const input={rows:[row()],kenPayments:[],commissionPayments:[],now:"2026-10-01T15:00:00Z"};
    expect(buildOwnerPayablesLedger(input).kenMonthly?.dueDate).toBe("2026-10-01");
    expect(buildOwnerPayablesLedger({...input,kenPayments:[payment("oct",40,"one",{paid_on:"2026-10-01"})]}).kenMonthly?.dueDate).toBe("2026-11-01");
  });
  it("manual readiness needs a reason and time, is scoped to Ken, and does not record cash", () => {
    const bare={...row(),isPaidInFull:false,completedAt:null,installationMatchedAt:null,jobClosedAt:null,jobStatus:"sold" as const};
    const pending={...bare,meta:{kenPayableReadiness:{ready:true,reason:"Install confirmed without a stored date",updatedAt:now}}};
    expect(kenPayableReadiness(pending).ready).toBe(true);
    const result=ledger([pending]);
    expect(result.people.ken.owed).toBe(100);
    expect(result.kenBuyout.totalPaid).toBe(0);
    expect(result.people.mike.earned).toBe(0);
    expect(kenPayableReadiness({...bare,meta:{kenPayableReadiness:{ready:true}}}).ready).toBe(false);
    expect(kenPayableReadiness({...row(),isPaidInFull:false,meta:{kenPayableReadiness:{ready:true}}}).ready).toBe(true);
  });
  it("retains a historical paid allocation when a job is no longer eligible, and keeps the remainder when it was installed", () => {
    const reopened = {...row(), jobStatus:"sold" as const, completedAt:null, installationMatchedAt:null, installCompletedAt:null, isPaidInFull:false};
    const legacy = ledger([reopened], [payment("batch",40)]);
    expect(legacy.people.ken.items[0]).toMatchObject({paidAmount:40,remainingAmount:0});
    expect(legacy.kenMonthly?.items).toHaveLength(0);
    const installed = ledger([{...row(), jobStatus:"sold" as const, isPaidInFull:false}], [payment("batch",40)]);
    expect(installed.people.ken.items[0]).toMatchObject({paidAmount:40,remainingAmount:60,periodMonth:"2026-09-01"});
  });
});
