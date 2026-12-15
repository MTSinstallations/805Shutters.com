import { losAngelesDateString, zonedTimeToUtc } from "@/lib/booking/availability";
import { buildJobStatusQueues } from "./job-status-queues";
import { buildOperationsItems, type OperationsItem } from "./operations-overview";
import type { CrmDashboardData } from "./types";

export const updateLabels = {
  quote: "Quote not sent",
  deposit: "Deposit missing",
  order: "Product not ordered",
  balance: "Final balance unpaid",
} as const;
export type UpdateKind = keyof typeof updateLabels;
export type UpdateItem = {
  kind: UpdateKind; id: string; name: string; reference: string; due: number;
};
const hour = 3600000;
// Use the appointment's Pacific start, even if the visit ran past 2.
// Resolve 5 p.m. on the target calendar day so DST cannot shift the check.
function firstQuoteCheck(start: string, visitDay: string) {
  const cutoff = zonedTimeToUtc(visitDay, "14:00").getTime();
  const checkDay = Date.parse(start) <= cutoff
    ? visitDay : losAngelesDateString(new Date(cutoff + 24 * hour));
  return zonedTimeToUtc(checkDay, "17:00").getTime();
}

function time(value?: string | null) {
  const ms = Date.parse(value || "");
  return Number.isFinite(ms) ? ms : 0;
}
function depositTime(item: OperationsItem) {
  const { row, depositRequired, depositOutstanding } = item.source;
  if (depositOutstanding !== 0) return 0;
  const entries = (row?.payments || []).map(p => {
    // A calendar-only payment has no time. Use actual recording time on
    // that day, or the end of the payment day for historical entries.
    let at = time(p.paid_at) || time(p.created_at);
    if (at && p.paid_at?.length === 10) {
      at = time(p.created_at) && losAngelesDateString(new Date(p.created_at)) === p.paid_at
        ? time(p.created_at) : zonedTimeToUtc(p.paid_at, "23:59").getTime() + 59999;
    }
    return { at, amount: Math.round(p.amount * 100) };
  }).filter(p => p.at).sort((a, b) => a.at - b.at);
  let received = 0;
  for (const payment of entries) {
    received += payment.amount;
    if (received >= Math.max(1, Math.round((depositRequired || 0) * 100))) return payment.at;
  }
  return 0;
}

const testRecord = /\b(test|testing|dummy|sample|placeholder|fake|codex|e2e)\b/i;

// Return pending timers too, so a dashboard left open can cross deadlines.
export function updateTimers(data: CrmDashboardData, items = buildOperationsItems(data), now = new Date()) {
  const timers: UpdateItem[] = [];
  const depositEvidenceMissing = data.sourceHealth?.some(h => h.source === "processing deposits" && h.state !== "complete");
  const jobs = new Map(data.jobs.map(job => [job.id, job]));
  const { pending_quotes } = buildJobStatusQueues(data, items, now, Infinity);
  for (const event of pending_quotes) {
    const job = jobs.get(event.job_id || "");
    if (event.job_id && !job) continue; // removed job
    // Calendar links separate booking and sales records by normalized name
    // plus verified contact. A prior sale must not clear a later visit.
    const explicit = event.meta?.crm_quote_id || event.meta?.quote_id || event.meta?.mts_quote_id;
    const sent = Math.max(time(event.quote_sent_at), time(event.quote_signed_at), time(event.customer_contract_signed_at));
    if (!explicit && (event.quoteStatus === "sold" || event.quoteStatus === "sent") &&
        (!sent || sent >= time(event.start_at))) continue;
    const name = event.customer_name || job?.customer_name || event.title;
    if (testRecord.test(name) || testRecord.test(job?.source || "") || event.meta?.is_test) continue;
    const reference = losAngelesDateString(new Date(event.start_at));
    timers.push({ kind: "quote", name, id: event.id, reference, due: firstQuoteCheck(event.start_at, reference) });
  }
  for (const item of items) {
    const s = item.source;
    if (!item.sold || item.archived || testRecord.test(s.customerName) || testRecord.test(s.job?.source || "") ||
        s.job?.meta?.is_test || s.quote?.meta?.is_test || ["lost","canceled","cancelled"].includes(s.job?.source_status || s.job?.status || "")) continue;
    const add = (kind: UpdateKind, due: number) => timers.push({
      kind, due, id: s.id, name: s.customerName, reference: s.row?.quoteNumber || s.quote?.quote_number || "",
    });
    const signed = time(s.signedAt);
    // A submitted card pauses reminders only. The posted ledger alone
    // satisfies the deposit and starts the product deadline.
    const processing = data.processingDeposits?.some(p =>
      p.jobId === (s.job?.id || s.quote?.job_id || s.row?.jobId) &&
      (p.quoteId ? p.quoteId === (s.quote?.id || s.row?.quoteId)
        : !!p.entryId && p.entryId === s.row?.id && s.row.source !== "crm_quote") &&
      p.initiatedAt >= signed && p.initiatedAt <= signed + 120 * hour && p.initiatedAt <= now.getTime());
    if (signed && !item.paid && !depositEvidenceMissing && !processing && (s.depositOutstanding || 0) > .005) add("deposit", signed + 12 * hour);
    const paid = depositTime(item);
    const products = item.products.length ? item.products : [item.wholeJob];
    const lines = data.fulfillment?.lines.filter(line => line.quote_id === s.quote?.id) || [];
    const covered = (p: typeof products[number]) => p.ordered || p.shipped || p.installed;
    const wholeOrder = s.orderedAt || s.job?.source_status === "ordered" ||
      ["received", "ordered", "shipped"].includes(s.progress.product);
    // Explicit line states take precedence over a whole-job marker. A
    // draft or a manufacturer reference alone is not confirmation.
    const missing = lines.length ? lines.some(line => !["submitted", "acknowledged"].includes(line.state))
      : products.some(p => !covered(p)) && (products.some(covered) || !wholeOrder);
    if (signed && paid && !item.installed && missing) {
      add("order", Math.max(signed, paid) + 24 * hour);
    }
    if (!item.installed || item.paid || (s.balanceOutstanding || 0) <= .005) continue;
    const complete = Math.max(time(s.installedAt), ...s.progress.evidence
      .filter(e => ["installer_report", "completed_service_report"].includes(e.source)).map(e => time(e.occurredAt)));
    const receipts = s.installEmails.filter(m => m.match_status === "matched" || m.applied_at)
      .map(m => time(m.sent_at) || time(m.created_at)).filter(Boolean);
    const invoice = receipts.length ? Math.min(...receipts)
      : s.row?.installationMatchStatus === "matched" && (s.row.installationInvoiceNumber || s.row.installationInvoiceDocumentId)
        ? time(s.row.installationMatchedAt) : 0;
    if (complete && invoice) add("balance", Math.max(complete, invoice) + 24 * hour);
  }
  return timers.sort((a, b) => a.due - b.due || a.id.localeCompare(b.id));
}

export function updateGroups(timers: UpdateItem[], now = Date.now()) {
  return (Object.keys(updateLabels) as UpdateKind[]).map(kind => ({
    kind, label: updateLabels[kind], rows: timers.filter(item => item.kind === kind && item.due <= now),
  })).filter(group => group.rows.length);
}
