import type { SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServiceClient } from "@/lib/supabase-server";
import { sendOwnerReminders } from "./owner-reminders";
import { dailyOwnerRecipient, bearerToken, defaultStaffAlertDeps, deliverHeldStaffAlerts, isPacificQuietHours, nextPacificSevenAm, processStaffAlert, secretsMatch, type StaffAlertDeps } from "./staff-alert";
import { loadStaffTextContext } from "./staff-text-context";
import type { EscalationFields, EscalationKind } from "./staff-escalation-message";
import {
  DEPOSIT_EVENT,
  SHIPPING_EVENT,
  STAFF_DIGEST_EVENT,
  STAFF_TEXT_POLICY_VERSION,
  buildStaffTextPlan,
  resolveStaffTextRecipients,
  staffDigestText,
  staffTextAlertsEnabled,
  staffTextCap,
  staffTextGoLiveAt,
  verificationDedupeKey,
  type StaffTextCandidate,
  type StaffTextContext,
} from "./staff-text-policy";

export type StaffEscalationCandidate = EscalationFields & {
  customer: string;
  job_number: string | null;
  event_type: EscalationKind | string;
};

const SOLD = new Set(["sold", "approved", "ordered", "received", "installed", "invoiced", "paid"]);

export async function loadStaffEscalations(client: SupabaseClient | null): Promise<StaffEscalationCandidate[]> {
  if (!client) throw new Error("Staff escalation database is unavailable.");
  const candidates: StaffEscalationCandidate[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.rpc("crm_staff_escalation_candidates")
      .order("job_id").order("event_type").range(offset, offset + pageSize - 1);
    if (error) throw new Error("Staff escalation lookup failed.");
    const page = (data || []) as StaffEscalationCandidate[];
    candidates.push(...page);
    if (page.length < pageSize) return candidates;
  }
}

function asCandidate(row: StaffEscalationCandidate, now: Date): StaffTextCandidate {
  const openHours = Number(row.open_hours);
  return {
    jobId: row.job_id,
    quoteId: row.quote_id,
    customer: row.customer,
    jobNumber: row.job_number || "805 job",
    eventType: row.event_type,
    openHours,
    openedAt: new Date(now.getTime() - openHours * 3600000).toISOString(),
  };
}

function jobLabel(jobId: string): string {
  return `805-JOB-${jobId.slice(0, 8)}`;
}

/** Sold contracts can also miss a deposit or a shipment. The registry decides whether they text. */
export function expandStaffTextCandidates(candidates: readonly StaffEscalationCandidate[], context: StaffTextContext, now: Date): StaffTextCandidate[] {
  const rows = candidates.map((row) => asCandidate(row, now));
  const seen = new Set(rows.map((row) => `${row.eventType}:${row.jobId}:${row.quoteId || ""}`));
  for (const quote of context.quotes) {
    if (!quote.jobId) continue;
    const sold = Boolean(quote.soldAt || quote.signedAt || SOLD.has((quote.status || "").toLowerCase()));
    if (!sold) continue;
    const soldAt = Date.parse(quote.soldAt || quote.signedAt || "");
    if (!Number.isFinite(soldAt)) continue;
    const ageHours = Math.floor((now.getTime() - soldAt) / 3600000);
    if (ageHours < 24) continue;
    const job = context.jobs.find((item) => item.jobId === quote.jobId);
    const base: StaffTextCandidate = {
      jobId: quote.jobId,
      quoteId: quote.quoteId,
      customer: quote.customerName || job?.customerName || "Customer",
      jobNumber: jobLabel(quote.jobId),
      eventType: DEPOSIT_EVENT,
      openHours: ageHours,
      openedAt: new Date(soldAt).toISOString(),
    };
    const depositKey = `${DEPOSIT_EVENT}:${base.jobId}:${base.quoteId}`;
    if ((quote.depositRequired || 0) > 0.005 && !seen.has(depositKey)) {
      rows.push(base);
      seen.add(depositKey);
    }
    const orderedAt = Date.parse(quote.orderedAt || "");
    const ordered = Boolean(quote.orderedAt || quote.manufacturerOrderRef || quote.manufacturerOrderUrl);
    if (ordered && !quote.receivedAt) {
      const shipKey = `${SHIPPING_EVENT}:${base.jobId}:${base.quoteId}`;
      if (!seen.has(shipKey)) {
        const opened = Number.isFinite(orderedAt) ? orderedAt : soldAt;
        rows.push({
          ...base,
          eventType: SHIPPING_EVENT,
          openHours: Math.max(24, Math.floor((now.getTime() - opened) / 3600000)),
          openedAt: new Date(opened).toISOString(),
        });
      }
    }
  }
  return rows;
}

export async function handleStaffEscalations(
  request: NextRequest,
  deps: StaffAlertDeps = defaultStaffAlertDeps(),
  load: () => Promise<StaffEscalationCandidate[]> = () => loadStaffEscalations(getSupabaseServiceClient()),
  loadContext: () => Promise<StaffTextContext> | StaffTextContext = () => loadStaffTextContext(getSupabaseServiceClient()),
) {
  const secret = deps.env.CRON_SECRET?.trim() || "";
  if (!secret) return NextResponse.json({ error: "Cron secret is not configured." }, { status: 503 });
  const provided = bearerToken(request.headers.get("authorization"));
  if (!provided || !secretsMatch(provided, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!staffTextAlertsEnabled(deps.env)) {
    return NextResponse.json({ status: "paused", delivered: 0, sent: 0, held: 0, deduped: 0, failed: 0, checked: 0 });
  }
  const recipients = resolveStaffTextRecipients(deps.env);
  if (recipients.disabled) {
    return NextResponse.json({ status: "disabled", delivered: 0, sent: 0, held: 0, deduped: 0, failed: 0, checked: 0 });
  }

  let loaded: StaffEscalationCandidate[];
  try {
    loaded = await load();
  } catch {
    return NextResponse.json({ error: "Staff escalation lookup failed." }, { status: 503 });
  }
  let context: StaffTextContext;
  try {
    context = await loadContext();
  } catch {
    context = { ...await Promise.resolve(loadStaffTextContext(null)) };
  }
  const now = deps.now();
  const candidates = expandStaffTextCandidates(loaded, context, now);
  const budget = deps.textBudget ?? { remaining: staffTextCap(deps.env) };
  const daily = await sendOwnerReminders({ ...deps, textBudget: budget }, now, candidates, context);
  const individual = recipients.phones.filter(to => to !== dailyOwnerRecipient(deps.env));
  const plan = buildStaffTextPlan({
    enabled: true,
    recipients: individual,
    cap: budget.remaining,
    goLiveAt: staffTextGoLiveAt(deps.env),
    candidates,
    context,
  });
  await recordUnverified(deps, plan.unverified);

  const allowed = new Set(plan.send.map((item) => `${item.eventType}:${item.jobId}:${item.quoteId || ""}`));
  const runDeps: StaffAlertDeps = {
    ...deps,
    textBudget: budget,
    confirmStaffText: async (input) => {
      const key = `${input.event_type}:${input.job_id || ""}:${input.quote_id || ""}`;
      return allowed.has(key) ? "text" : "clear";
    },
  };
  const counts = { sent: daily === "accepted" ? 1 : 0, held: 0, deduped: 0, failed: daily === "failed" ? 1 : 0 };
  for (const item of plan.send) {
    const response = await processStaffAlert({
      customer: item.customer,
      job_number: item.jobNumber,
      from_bot: "escalations-cron",
      event_type: item.eventType,
      kind: item.eventType,
      job_id: item.jobId,
      quote_id: item.quoteId,
      open_hours: item.openHours,
      missing: [item.eventType],
    }, runDeps, { queueOnly: true });
    const body = await response.json() as { status?: string };
    if (!response.ok) counts.failed += 1;
    else if (body.status === "sent" || body.status === "held" || body.status === "deduped") counts[body.status] += 1;
    else if (body.status === "paused" || body.status === "disabled" || body.status === "clear" || body.status === "unverified" || body.status === "stale") counts.deduped += 1;
    else counts.failed += 1;
  }
  if (plan.digest && runDeps.store) {
    await holdDigest(runDeps, plan.digest.counts);
  }
  let delivered = 0;
  if (!isPacificQuietHours(now)) {
    const delivery = await deliverHeldStaffAlerts(runDeps, Date.now() + 240_000);
    const result = await delivery.json() as { delivered?: number; failed?: number };
    delivered = result.delivered || 0;
    counts.failed += result.failed || (delivery.ok ? 0 : 1);
  }
  const status = counts.failed ? "failed" : plan.unverified.length && !plan.send.length && !plan.digest ? "unverified" : "ok";
  return NextResponse.json({
    delivered,
    daily,
    status,
    checked: candidates.length,
    suppressed: plan.suppressed,
    unverified: plan.unverified.length,
    digest: plan.digest?.total || 0,
    ...counts,
  }, { status: counts.failed ? 503 : 200 });
}

async function recordUnverified(deps: StaffAlertDeps, rows: { jobId: string; quoteId: string | null; eventType: string; stage: string; detail: string }[]) {
  for (const row of rows) {
    const entry = {
      jobId: row.jobId,
      quoteId: row.quoteId,
      eventType: row.eventType,
      stage: row.stage,
      detail: row.detail.slice(0, 500),
      dedupeKey: verificationDedupeKey(row.jobId, row.stage),
    };
    try {
      if (deps.store?.recordVerification) await deps.store.recordVerification(entry);
      else console.info(JSON.stringify({ source: "staff-text-policy", outcome: "unverified", ...entry }));
    } catch {
      console.info(JSON.stringify({ source: "staff-text-policy", outcome: "unverified", stage: row.stage, job_id: row.jobId }));
    }
  }
}

async function holdDigest(deps: StaffAlertDeps, counts: Record<string, number>) {
  if (!deps.store) return;
  const now = deps.now();
  const deliverAt = (isPacificQuietHours(now) ? nextPacificSevenAm(now) : now).toISOString();
  try {
    await deps.store.insert({
      status: "held",
      customer: "805 backlog",
      job_number: "805-DIGEST",
      missing: ["stale backlog"],
      from_bot: "escalations-cron",
      event_type: STAFF_DIGEST_EVENT,
      dedupe_key: "staff-alert-digest-v2",
      deliver_at: deliverAt,
      sent_at: null,
      twilio_sids: [],
      error: null,
      claim_token: null,
      claimed_at: null,
      lease_until: null,
      email_message_id: null,
      email_thread_id: null,
      from_address: null,
      summary: staffDigestText(counts),
      reply_code: null,
      recipient_phones: [],
      email_subject: null,
      answered_at: null,
      answered_by: null,
      policy_version: STAFF_TEXT_POLICY_VERSION,
    });
  } catch {
    // The unique digest index, or a store that already has one, keeps this to a single text.
  }
}
