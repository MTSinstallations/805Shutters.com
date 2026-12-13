import type { SupabaseClient } from "@supabase/supabase-js";
import type { CrmBookkeepingRow } from "./types";
import { jobCloseOut, type DistributionPolicy, type JobCloseOut } from "./owner-distribution";
import { postJobClosedWake, type JobClosedWakePayload } from "@/lib/finance/mercury-banker-wake";

/** Jobs whose last close-out evidence is older than this are recorded, never sent,
 * so turning the trigger on does not wake the banker for every old job. Midnight Pacific. */
export const JOB_CLOSEOUT_EVENTS_FROM = "2026-12-13T08:00:00.000Z";

export type JobCloseOutTarget = { quoteId?: string | null; entryId?: string | null };

export function findCloseOutRow(rows: CrmBookkeepingRow[], target: JobCloseOutTarget): CrmBookkeepingRow | null {
  const quoteId = target.quoteId || null, entryId = target.entryId || null;
  const matches = rows.filter(row =>
    (quoteId && (row.quoteId === quoteId || row.quoteIdAliases?.includes(quoteId)))
    || (entryId && (row.costRecordId === entryId || row.id === entryId)));
  const unique = [...new Map(matches.map(row => [closeOutScopeKey(row), row])).values()];
  return unique.length === 1 ? unique[0] : null;
}

export function closeOutScopeKey(row: CrmBookkeepingRow): string {
  return row.quoteId ? `quote:${row.quoteId}` : `entry:${row.id}`;
}

/** The newest piece of evidence that closed the job: a payment or the MTS invoice match. */
export function closeOutEvidenceAt(row: CrmBookkeepingRow): string | null {
  const times = [...row.payments.map(p => p.created_at), row.installationMatchedAt]
    .filter((t): t is string => typeof t === "string" && Number.isFinite(Date.parse(t)));
  return times.sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) || null;
}

export function isBaselineCloseOut(row: CrmBookkeepingRow, from = JOB_CLOSEOUT_EVENTS_FROM): boolean {
  const at = closeOutEvidenceAt(row);
  return !at || Date.parse(at) < Date.parse(from);
}

export function jobClosedPayload(row: CrmBookkeepingRow, closeOut: JobCloseOut, closedAt: string): JobClosedWakePayload {
  return {
    scopeKey: closeOutScopeKey(row),
    quoteNumber: row.quoteNumber,
    customerName: row.customerName || null,
    contract: closeOut.contract,
    cogs: closeOut.cogs,
    mtsInvoiceNumber: row.installationInvoiceNumber,
    mtsInvoice: closeOut.mtsInvoice ?? 0,
    marketing: closeOut.marketing ?? 0,
    payoff: closeOut.payoff ?? 0,
    ownerDistribution: closeOut.ownerDistribution ?? 0,
    closedAt,
  };
}

export type JobCloseOutCheckResult =
  | { status: "not_found" | "open" | "already_sent" | "in_flight" | "baseline"; missing?: string[] }
  | { status: "sent" | "failed"; httpStatus: number | null };

type Policy = Pick<DistributionPolicy, "payoffPercent" | "marketingPercent"> | null;

/** Records a closed job once and wakes the banker once. Moves no money and texts no one.
 * A failed wake is retried on the job's next payment or invoice change. */
export async function checkJobCloseOut(
  db: SupabaseClient, rows: CrmBookkeepingRow[], policy: Policy, target: JobCloseOutTarget,
  options: { now?: Date; wake?: typeof postJobClosedWake } = {},
): Promise<JobCloseOutCheckResult> {
  const row = findCloseOutRow(rows, target);
  if (!row) return { status: "not_found" };
  const closeOut = jobCloseOut(row, policy);
  if (!closeOut.closed) return { status: "open", missing: closeOut.missing };
  const now = (options.now || new Date()).toISOString();
  const scopeKey = closeOutScopeKey(row);
  const baseline = isBaselineCloseOut(row);
  const payload = jobClosedPayload(row, closeOut, now);
  const inserted = await db.from("crm_job_closeouts").insert({
    scope_key: scopeKey, quote_id: row.quoteId, entry_id: row.costRecordId || (row.quoteId ? null : row.id),
    breakdown: payload, closed_at: now, wake_status: baseline ? "baseline" : "pending",
  });
  if (inserted.error && inserted.error.code !== "23505") throw new Error("Job close-out record failed");
  if (baseline && !inserted.error) return { status: "baseline" };
  // Claim the one send. Only a new record or an earlier failure can be claimed.
  const claimed = await db.from("crm_job_closeouts")
    .update({ wake_status: "sending", wake_attempted_at: now })
    .eq("scope_key", scopeKey).in("wake_status", ["pending", "failed"])
    .select("breakdown").maybeSingle();
  if (claimed.error) throw new Error("Job close-out claim failed");
  if (!claimed.data) {
    const existing = await db.from("crm_job_closeouts").select("wake_status").eq("scope_key", scopeKey).maybeSingle();
    const state = existing.data?.wake_status;
    return { status: state === "baseline" ? "baseline" : state === "sending" ? "in_flight" : "already_sent" };
  }
  const recorded = claimed.data.breakdown as JobClosedWakePayload;
  let httpStatus: number | null = null, ok = false;
  try {
    const result = await (options.wake || postJobClosedWake)(recorded);
    httpStatus = result.status || null;
    ok = !("skipped" in result && result.skipped) && result.status >= 200 && result.status < 300;
  } catch (error) {
    httpStatus = (error as { status?: number | null })?.status ?? null;
  }
  await db.from("crm_job_closeouts")
    .update({ wake_status: ok ? "sent" : "failed", wake_http_status: httpStatus })
    .eq("scope_key", scopeKey).eq("wake_status", "sending");
  return { status: ok ? "sent" : "failed", httpStatus };
}
