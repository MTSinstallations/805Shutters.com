import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkJobCloseOut, findCloseOutRow, isBaselineCloseOut } from "./job-closeout-events";
import { jobClosedWakeContext } from "@/lib/finance/mercury-banker-wake";
import type { CrmBookkeepingRow } from "./types";

const rates = { payoffPercent: 10, marketingPercent: 10 };
const row = {
  id: "entry", costRecordId: "entry", jobId: "job", quoteId: "quote", quoteNumber: "Q-100", customerName: "Customer",
  total: 2000, balance: 0, isPaidInFull: true, cogs: 900, kenCutOverride: null,
  installationMatchStatus: "matched", installationInvoiceNumber: "INV1", installationInvoiceAmount: 140,
  installationMatchedAt: "2026-12-13T18:00:00Z",
  payments: [{ id: "p1", amount: 2000, created_at: "2026-12-10T18:00:00Z" }],
} as unknown as CrmBookkeepingRow;

type Rec = Record<string, unknown>;
function fakeDb() {
  const table = new Map<string, Rec>();
  const db = {
    from() {
      return {
        insert(rec: Rec) {
          if (table.has(rec.scope_key as string)) return Promise.resolve({ error: { code: "23505" } });
          table.set(rec.scope_key as string, { ...rec });
          return Promise.resolve({ error: null });
        },
        update(patch: Rec) {
          const filters: [string, unknown[]][] = [];
          const q = {
            eq(k: string, v: unknown) { filters.push([k, [v]]); return q; },
            in(k: string, v: unknown[]) { filters.push([k, v]); return q; },
            select() { return q; },
            maybeSingle() { return Promise.resolve(run()); },
            then(resolve: (v: unknown) => void) { resolve(run()); },
          };
          const run = () => {
            const hit = [...table.values()].find(r => filters.every(([k, vs]) => vs.includes(r[k])));
            if (hit) Object.assign(hit, patch);
            return { data: hit ? { breakdown: hit.breakdown } : null, error: null };
          };
          return q;
        },
        select() {
          let key = "";
          const q = { eq(_k: string, v: string) { key = v; return q; },
            maybeSingle() { return Promise.resolve({ data: table.get(key) || null, error: null }); } };
          return q;
        },
      };
    },
  } as unknown as SupabaseClient;
  return { db, table };
}

describe("job close-out event", () => {
  it("finds the job by quote or bookkeeping entry", () => {
    expect(findCloseOutRow([row], { quoteId: "quote" })).toBe(row);
    expect(findCloseOutRow([row], { entryId: "entry" })).toBe(row);
    expect(findCloseOutRow([row], { quoteId: "other" })).toBeNull();
  });

  it("records a closed job and wakes the banker once", async () => {
    const { db, table } = fakeDb();
    const wake = vi.fn().mockResolvedValue({ status: 200 });
    const now = new Date("2026-12-13T19:00:00Z");
    expect(await checkJobCloseOut(db, [row], rates, { quoteId: "quote" }, { wake, now })).toEqual({ status: "sent", httpStatus: 200 });
    expect(await checkJobCloseOut(db, [row], rates, { entryId: "entry" }, { wake, now })).toEqual({ status: "already_sent" });
    expect(wake).toHaveBeenCalledTimes(1);
    expect(wake.mock.calls[0][0]).toMatchObject({ scopeKey: "quote:quote", contract: 2000, cogs: 900, mtsInvoice: 140,
      marketing: 200, payoff: 200, ownerDistribution: 560 });
    expect(table.get("quote:quote")?.wake_status).toBe("sent");
  });

  it("retries a failed wake on the next change", async () => {
    const { db } = fakeDb();
    const wake = vi.fn().mockRejectedValueOnce(Object.assign(new Error("x"), { status: 502 })).mockResolvedValue({ status: 200 });
    expect(await checkJobCloseOut(db, [row], rates, { quoteId: "quote" }, { wake })).toEqual({ status: "failed", httpStatus: 502 });
    expect(await checkJobCloseOut(db, [row], rates, { quoteId: "quote" }, { wake })).toEqual({ status: "sent", httpStatus: 200 });
  });

  it("does nothing while the balance or MTS invoice is missing", async () => {
    const { db, table } = fakeDb();
    const wake = vi.fn();
    const open = { ...row, isPaidInFull: false, balance: 500 } as CrmBookkeepingRow;
    expect(await checkJobCloseOut(db, [open], rates, { quoteId: "quote" }, { wake }))
      .toEqual({ status: "open", missing: ["Final customer balance"] });
    expect(wake).not.toHaveBeenCalled(); expect(table.size).toBe(0);
  });

  it("records jobs closed before the event went live without waking", async () => {
    const old = { ...row, installationMatchedAt: "2026-11-01T18:00:00Z" } as CrmBookkeepingRow;
    expect(isBaselineCloseOut(old)).toBe(true);
    const { db, table } = fakeDb();
    const wake = vi.fn();
    expect(await checkJobCloseOut(db, [old], rates, { quoteId: "quote" }, { wake })).toEqual({ status: "baseline" });
    expect(await checkJobCloseOut(db, [old], rates, { quoteId: "quote" }, { wake })).toEqual({ status: "baseline" });
    expect(wake).not.toHaveBeenCalled(); expect(table.get("quote:quote")?.wake_status).toBe("baseline");
  });

  it("gives the banker one readable line", () => {
    expect(jobClosedWakeContext({ scopeKey: "quote:quote", quoteNumber: "Q-100", customerName: "Customer", contract: 2000,
      cogs: 900, mtsInvoiceNumber: "INV1", mtsInvoice: 140, marketing: 200, payoff: 200, ownerDistribution: 560, closedAt: "x" }))
      .toMatch(/^805 JOB CLOSED \| Q-100 \| Customer \| contract .*owner distribution /);
  });
});
