import { describe, expect, it } from "vitest";
import { payableFixtureRow } from "../../../e2e/fixtures/payables-data";
import { isPayablesLedgerJob } from "./owner-payables";

const ready = () => payableFixtureRow({ jobStatus: "closed", completedAt: "2026-09-10", jobClosedAt: "2026-09-10" });
const undated = () => ({ ...ready(), completedAt: null, installationMatchedAt: null, installCompletedAt: null as string | null });
describe("Payables job list eligibility", () => {
  it("includes an installed job, including one whose customer balance is still open", () => {
    expect(isPayablesLedgerJob(ready())).toBe(true);
    expect(isPayablesLedgerJob({ ...ready(), isPaidInFull: false, balance: 500, jobStatus: "installed" })).toBe(true);
  });
  it.each(["sold", "ordered", "installed", "invoiced"] as const)("keeps an installed job whose recorded status is %s", jobStatus => {
    expect(isPayablesLedgerJob({ ...ready(), jobStatus, status: "closed", liveStatus: "closed" })).toBe(true);
  });
  it("excludes an unpaid job with no install date", () => {
    expect(isPayablesLedgerJob({ ...undated(), isPaidInFull: false, balance: 500 })).toBe(false);
    expect(isPayablesLedgerJob({ ...undated(), jobStatus: "sold", isPaidInFull: false })).toBe(false);
    expect(isPayablesLedgerJob({ ...undated(), jobStatus: "lost", isPaidInFull: false })).toBe(false);
  });
  it("does not infer closure when the linked job's recorded status is missing and no install date is stored", () => {
    expect(isPayablesLedgerJob({ ...undated(), jobStatus: null })).toBe(false);
    expect(isPayablesLedgerJob({ ...undated(), jobStatus: null, jobId: null })).toBe(true);
    expect(isPayablesLedgerJob({ ...ready(), jobStatus: null })).toBe(true);
  });
  it("includes paid closed jobs without install proof, and excludes manually held jobs", () => {
    expect(isPayablesLedgerJob({ ...ready(), isInstallationComplete: false, completedAt: null, installationMatchedAt: null, installationMatchStatus: "unmatched" })).toBe(true);
    for (const field of ["ownerPayableReadiness", "kenPayableReadiness"]) {
      expect(isPayablesLedgerJob({ ...ready(), meta: { [field]: { ready: false, reason: "Still open", updatedAt: "2026-09-19" } } })).toBe(false);
    }
  });
  it("never lets an owner-only readiness override admit an unpaid or reopened job that was not installed", () => {
    const meta={ownerPayableReadiness:{ready:true,reason:"Manual correction",updatedAt:"2026-09-19"}};
    expect(isPayablesLedgerJob({...undated(),meta,isPaidInFull:false})).toBe(false);
    expect(isPayablesLedgerJob({...undated(),meta,jobStatus:"ordered"})).toBe(false);
    expect(isPayablesLedgerJob({...undated(),isPaidInFull:false,jobStatus:"ordered",meta:{kenPayableReadiness:{ready:true,reason:"Install confirmed",updatedAt:"2026-09-19"}}})).toBe(true);
  });
  it("filters without mutating financial or historical records", () => {
    const rows=[ready(),{...undated(),id:"open",jobStatus:"ordered" as const,isPaidInFull:false}];
    const before=structuredClone(rows);
    expect(rows.filter(isPayablesLedgerJob).map(row=>row.id)).toEqual([rows[0].id]);
    expect(rows).toEqual(before);
  });
});
