import type { SupabaseClient } from "@supabase/supabase-js";
import { businessDate, businessToday } from "./business-date";
import { objectMeta } from "./measure-needed-state";

type Job = { id: string; meta?: unknown };
const unavailable = "Could not verify installation dates. Customer closeout texts suppressed.";
const unknownDate = "No verified installation date. Customer closeout texts suppressed.";

// Calendar days in Pacific time, including day seven. Comparing date-only
// values at UTC midnight avoids daylight-saving shifts.
export function closeoutSmsSkipReason(dates: string[], today = businessToday()): string | null {
  if (!dates.length) return unknownDate;
  for (const date of dates) {
    const day = businessDate(date);
    if (!day || day > today) return unknownDate;
    // A fresh entry must never reset the window for an older completion.
    if (Date.parse(today) - Date.parse(day) > 7 * 86400000) {
      return "Installation was more than 7 days ago. Customer closeout texts suppressed.";
    }
  }
  return null;
}

// A report's printed date has no timezone. Never substitute the import time.
function reportDay(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (!/^(?:[a-z]+,\s+)?[a-z]+ \d{1,2}, \d{4}$/i.test(value) && !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(value)) return "";
  const instant = Date.parse(value + " 12:00:00 UTC");
  return Number.isFinite(instant) ? new Date(instant).toISOString().slice(0, 10) : "";
}

export async function closeoutSmsDecisions(db: SupabaseClient, jobs: Job[]) {
  const result = new Map<string, string | null>();
  // Bound PostgREST URL length when previewing the review backlog.
  for (let offset = 0; offset < jobs.length; offset += 50) {
    const batch = jobs.slice(offset, offset + 50);
    const dates = new Map(batch.map(job => [job.id, [] as string[]]));
    const ids = [...dates.keys()];
    try {
      const [links, quotes, entries, forms, reports] = await Promise.all([
        db.from("crm_job_mts_install_links").select("job_id,match_status,verified_completion_date").in("job_id", ids),
        db.from("crm_quotes").select("job_id,installed_at,inferred:meta->>inferredInstalledAt,invoice:meta->>installationInvoiceWorkflowAppliedAt,report:meta->>completedServiceReportAppliedAt").in("job_id", ids),
        db.from("crm_quote_bookkeeping_entries").select("job_id,installed:meta->job_tracking_dates->>installed_at").in("job_id", ids),
        db.from("crm_installer_forms").select("job_id,status,signed_at,issues,outcome:meta->workflow->>outcome").in("job_id", ids),
        db.from("crm_installation_invoice_emails").select("matched_job_id,match_status,day:raw->>serviceReportDate").in("matched_job_id", ids)
      ]);
      for (const response of [links, quotes, entries, forms, reports]) {
        if (response.error || !response.data) throw new Error("Installation history unavailable");
      }
      for (const row of links.data || []) {
        if (row.match_status === "verified" && row.verified_completion_date) dates.get(row.job_id)?.push(row.verified_completion_date);
      }
      for (const row of quotes.data || []) {
        if (!row.installed_at) continue;
        const inferred = [row.inferred, row.invoice, row.report].some(at => at && Date.parse(at) === Date.parse(row.installed_at));
        if (!inferred) dates.get(row.job_id)?.push(row.installed_at);
      }
      for (const row of entries.data || []) {
        if (row.installed) dates.get(row.job_id)?.push(row.installed);
      }
      for (const row of forms.data || []) {
        if (row.status !== "completed" || !row.signed_at || (row.outcome && row.outcome !== "completed")) continue;
        if (!row.issues?.some((issue: { notInstalled?: boolean }) => issue.notInstalled)) dates.get(row.job_id)?.push(row.signed_at);
      }
      for (const row of reports.data || []) {
        if (row.match_status === "matched" && row.day) dates.get(row.matched_job_id)?.push(reportDay(row.day));
      }
      for (const job of batch) {
        // The import triggers notifications before its email audit row is saved.
        const report = objectMeta(job.meta).completedServiceReportDate;
        const evidence = dates.get(job.id)!;
        if (typeof report === "string" && report) evidence.push(reportDay(report));
        result.set(job.id, closeoutSmsSkipReason(evidence));
      }
    } catch {
      console.error("Closeout SMS installation history lookup failed");
      for (const id of ids) result.set(id, unavailable);
    }
  }
  return result;
}

export async function customerCloseoutSmsSkipReason(db: SupabaseClient, job: Job) {
  const decisions = await closeoutSmsDecisions(db, [job]);
  return decisions.has(job.id) ? decisions.get(job.id)! : unavailable;
}
