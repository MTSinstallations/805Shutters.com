import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildClosedSalesReport } from "./dashboard-metrics";
import { loadSoldQuoteSalesTotals, soldQuoteSalesTotals } from "./sold-quote-sales-totals";
import type { CrmQuote, CrmCustomerContract, CrmBookkeepingPayment } from "./types";

function quote(id: string, signed_at: string | null, quote_total: number) {
  return { id, job_id: `job-${id}`, signed_at, quote_total, meta: {} } as CrmQuote;
}

describe("sold-contract running sales totals", () => {
  it("includes the new sale once, original signed amounts, and payment-backed sales like the CRM", () => {
    const report = buildClosedSalesReport({
      jobs: [], includeCurrentWeek: true, now: "2026-12-02T20:00:00Z",
      quotes: [quote("new", "2026-12-02T20:00:00Z", 500), quote("monday", "2026-11-30T18:00:00Z", 100),
        quote("paid", null, 200), quote("unsigned", null, 9000)],
      contracts: [
        { id: "contract-new", quote_id: "new", signed_at: "2026-12-02T20:00:00Z", total_amount: 500,
          meta: { contract_snapshot: { schema: "805_signed_quote_contract_v1", signedAt: "2026-12-02T20:00:00Z", totals: { total: 450.25 } } } },
        { id: "duplicate-shell", quote_id: "new", signed_at: "2026-12-02T20:00:00Z", total_amount: 500 },
      ] as unknown as CrmCustomerContract[],
      payments: [{ id: "receipt", quote_id: "paid", job_id: "job-paid", paid_at: "2026-12-01", amount: 100 }] as CrmBookkeepingPayment[],
    });
    expect(soldQuoteSalesTotals(report, "new")).toEqual({ weeklyCents: 75025, monthlyCents: 65025 });
  });

  it("separates Pacific week/month boundaries and excludes later sales on a delayed retry", () => {
    const report = buildClosedSalesReport({ jobs: [], contracts: [], includeCurrentWeek: true, now: "2026-12-10T20:00:00Z",
      quotes: [quote("last-week", "2026-11-30T07:59:59Z", 1000), // Sunday Pacific
        quote("monday", "2026-11-30T08:00:00Z", 100),
        quote("november", "2026-12-01T07:59:59Z", 200),
        quote("new", "2026-12-01T08:00:00Z", 300.01), // December starts Pacific
        quote("later-same-day", "2026-12-01T18:00:00Z", 400), quote("next-week", "2026-12-08T18:00:00Z", 500)],
    });
    expect(soldQuoteSalesTotals(report, "new")).toEqual({ weeklyCents: 60001, monthlyCents: 30001 });
  });

  it("includes earlier weeks of the month but excludes last month's sales", () => {
    const report = buildClosedSalesReport({ jobs: [], contracts: [], includeCurrentWeek: true, now: "2026-12-16T20:00:00Z",
      quotes: [quote("nov", "2026-11-30T18:00:00Z", 1000), quote("earlier", "2026-12-01T18:00:00Z", 100),
        quote("new", "2026-12-16T20:00:00Z", 200.10)],
    });
    expect(soldQuoteSalesTotals(report, "new")).toEqual({ weeklyCents: 20010, monthlyCents: 30010 });
  });

  it.each([
    ["2027-03-15T06:59:59Z", "2027-03-15T07:00:00Z"],
    ["2026-11-02T07:59:59Z", "2026-11-02T08:00:00Z"],
    ["2027-01-01T07:59:59Z", "2027-01-01T08:00:00Z"],
  ])("honors Pacific DST/year boundaries at %s", (before, signedAt) => {
    const report = buildClosedSalesReport({ jobs: [], contracts: [], includeCurrentWeek: true, now: signedAt,
      quotes: [quote("before", before, 100), quote("new", signedAt, 10)],
    });
    const result = soldQuoteSalesTotals(report, "new");
    expect(result).toEqual(signedAt.startsWith("2027-01")
      ? { weeklyCents: 11000, monthlyCents: 1000 }
      : { weeklyCents: 1000, monthlyCents: 11000 });
  });

  it("does not label an incomplete ledger as a zero-dollar total", () => {
    const report = buildClosedSalesReport({ jobs: [], contracts: [], quotes: [quote("new", null, 100)],
      includeCurrentWeek: true, now: "2026-12-02T20:00:00Z" });
    expect(() => soldQuoteSalesTotals(report, "new")).toThrow("not yet in the verified sales ledger");
  });

  it("aborts all stalled ledger reads within five seconds", async () => {
    vi.useFakeTimers();
    try {
      const signals: AbortSignal[] = [];
      const client = { from() {
        let signal: AbortSignal;
        const query = {
          select: () => query, order: () => query,
          abortSignal(value: AbortSignal) { signal = value; signals.push(value); return query; },
          range: () => new Promise(resolve => signal.addEventListener("abort", () =>
            resolve({ data: null, error: { message: "aborted" } }), { once: true })),
        };
        return query;
      } } as unknown as SupabaseClient;
      const result = expect(loadSoldQuoteSalesTotals(client, "new")).rejects.toThrow("aborted");
      await vi.advanceTimersByTimeAsync(5_000);
      await result;
      expect(signals).toHaveLength(6);
      expect(signals.every(signal => signal.aborted)).toBe(true);
    } finally { vi.useRealTimers(); }
  });
});
