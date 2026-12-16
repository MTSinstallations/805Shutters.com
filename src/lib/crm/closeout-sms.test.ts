import { afterEach, describe, expect, it, vi } from "vitest";
import { closeoutSmsDecisions, closeoutSmsSkipReason, customerCloseoutSmsSkipReason } from "./closeout-sms";

function history(rows: Record<string, unknown[]> = {}, failedTable?: string) {
  return {
    from: (table: string) => ({
      select: () => ({
        in: async () => ({ data: rows[table] ?? [], error: table === failedTable ? { message: "lookup failed" } : null })
      })
    })
  } as never;
}

describe("customer closeout SMS window", () => {
  afterEach(() => vi.useRealTimers());

  it("allows day seven until midnight Pacific across the fall clock change", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-05T07:59:59Z"));
    expect(closeoutSmsSkipReason(["2026-10-29T06:59:59Z"])).toBeNull();
    vi.setSystemTime(new Date("2026-11-05T08:00:00Z"));
    expect(closeoutSmsSkipReason(["2026-10-28"])).toContain("more than 7 days");
  });

  it("allows today, suppresses five-week delays, future, invalid and missing dates", () => {
    expect(closeoutSmsSkipReason(["2026-12-15"], "2026-12-15")).toBeNull();
    for (const dates of [["2026-11-10"], ["2026-12-16"], ["invalid"], []]) {
      expect(closeoutSmsSkipReason(dates, "2026-12-15")).toBeTruthy();
    }
  });

  it("keeps each job separate and never resets old evidence from a fresh edit", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-15T22:00:00Z") });
    const now = new Date().toISOString();
    const db = history({
      crm_job_mts_install_links: [
        { job_id: "late", match_status: "verified", verified_completion_date: "2026-11-10" },
        { job_id: "pending", match_status: "pending", verified_completion_date: "2026-12-15" }
      ],
      crm_quotes: [
        { job_id: "late", installed_at: now },
        { job_id: "auto", installed_at: now, inferred: now },
        { job_id: "import", installed_at: now, invoice: "2026-12-15T22:00:00+00:00" },
        { job_id: "prompt", installed_at: "2026-12-08" }
      ],
      crm_quote_bookkeeping_entries: [{ job_id: "manual", installed: "2026-12-12T12:00:00Z" }],
      crm_installer_forms: [
        { job_id: "signed", status: "completed", signed_at: now },
        { job_id: "partial", status: "completed", signed_at: now, issues: [{ notInstalled: true }] }
      ],
      crm_installation_invoice_emails: [{ matched_job_id: "report", match_status: "matched", day: "Tuesday, December 15, 2026" }]
    });
    const silent = ["late", "auto", "import", "pending", "partial", "unknown"];
    const timely = ["prompt", "manual", "signed", "report"];
    const decisions = await closeoutSmsDecisions(db, [...silent, ...timely].map(id => ({ id, meta: { closedAt: now } })));
    for (const id of silent) expect(decisions.get(id), id).toBeTruthy();
    for (const id of timely) expect(decisions.get(id), id).toBeNull();
  });

  it("uses the printed service report date even before the import audit row exists", async () => {
    vi.useFakeTimers({ now: new Date("2026-08-05T18:00:00Z") });
    const job = { id: "1", meta: { completedServiceReportDate: "Wednesday, July 1, 2026" } };
    expect(await customerCloseoutSmsSkipReason(history(), job)).toContain("more than 7 days");
    job.meta.completedServiceReportDate = "08/04/2026";
    expect(await customerCloseoutSmsSkipReason(history(), job)).toBeNull();
  });

  it("fails silent when a source is unavailable even with a recent date", async () => {
    const db = history({ crm_quotes: [{ job_id: "1", installed_at: new Date().toISOString() }] }, "crm_job_mts_install_links");
    expect(await customerCloseoutSmsSkipReason(db, { id: "1" })).toContain("Could not verify");
  });
});
