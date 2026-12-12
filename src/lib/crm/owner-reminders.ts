import { createHash } from "node:crypto";
import { losAngelesDateString, losAngelesTimeString } from "@/lib/booking/availability";
import { ownerMessage, type ReminderCard } from "@/lib/notify/owner-receipt";
import { getSupabaseServiceClient } from "@/lib/supabase-server";
import { dailyOwnerRecipient, read805StaffAlertTwilio, type StaffAlertDeps } from "./staff-alert";
import { isEscalationKind, type EscalationKind } from "./staff-escalation-message";
import { buildStaffTextPlan, staffTextAlertsEnabled, staffTextCap, staffTextGoLiveAt,
  type StaffTextCandidate, type StaffTextContext } from "./staff-text-policy";

const actions: Record<EscalationKind, string> = {
  quote_not_sent_24h: "Send quote",
  order_not_entered_24h: "Enter order",
  deposit_missing_24h: "Check deposit",
  shipping_unconfirmed_24h: "Check shipping",
};

export function reminderCard(items: StaffTextCandidate[], now: Date): ReminderCard {
  const rows: ReminderCard["rows"] = [];
  const extra = new Map<string, number>();
  const date = now.toLocaleDateString("en-US", {
    timeZone: "America/Los_Angeles", weekday: "short", month: "short", day: "numeric",
  });
  for (const item of items) {
    if (!isEscalationKind(item.eventType)) continue;
    const action = actions[item.eventType];
    // Fit one phone image even for a large backlog. Include every remaining task in counts.
    if (rows.length >= 16) {
      extra.set(action, (extra.get(action) || 0) + 1);
      continue;
    }
    const name = item.customer.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z .'-]/g, " ").replace(/\s+/g, " ").trim() || "Customer";
    rows.push([name.length > 22 ? name.slice(0, 21) + "…" : name, action]);
  }
  for (const [action, count] of extra) rows.push([count + " more in CRM", action]);
  return { kind: "reminders", date, total: items.length, rows };
}

export async function sendOwnerReminders(deps: StaffAlertDeps, now: Date,
  candidates: StaffTextCandidate[], context: StaffTextContext) {
  const to = dailyOwnerRecipient(deps.env);
  const budget = deps.textBudget ?? { remaining: staffTextCap(deps.env) };
  if (!to || !staffTextAlertsEnabled(deps.env) || budget.remaining < 1 || !context.historyLoaded ||
      !losAngelesTimeString(now).startsWith("17:") || now.getTime() < Date.parse(staffTextGoLiveAt(deps.env))) return "skip";

  // Recheck open work every day independently of earlier individual staff deliveries.
  // This cap counts list rows. The single outbound message consumes one real budget slot.
  const { send } = buildStaffTextPlan({
    enabled: true, recipients: [to], cap: candidates.length, goLiveAt: new Date(0).toISOString(),
    candidates: candidates.filter(item => isEscalationKind(item.eventType) && item.openHours >= 24),
    context: { ...context, sentAlerts: [] },
  });
  if (!send.length) return "empty";
  if (!read805StaffAlertTwilio(deps.env).ok) return "failed";
  const card = reminderCard(send.sort((a, b) => b.openHours - a.openHours), now);
  const message = ownerMessage(to, ["STAFF REMINDERS", "", ...card.rows.map(row => row.join(" - "))].join("\n"), card);
  const day = losAngelesDateString(now);
  const hash = createHash("sha256").update("805:owner-reminders:" + day).digest("hex");
  const id = [hash.slice(0, 8), hash.slice(8, 12), "5" + hash.slice(13, 16), "a" + hash.slice(17, 20), hash.slice(20, 32)].join("-");
  try {
    const db = getSupabaseServiceClient();
    if (!db) return "failed";
    const { error } = await db.from("crm_activity_events").insert({
      id, entity_type: "system", action: "owner_reminders.claimed", actor_email: "escalations-cron",
      metadata: { day, count: card.total },
    });
    if (error?.code === "23505") return "duplicate";
    if (error) return "failed";
    budget.remaining--;
    const result = await deps.send({ to, env: deps.env, ...message });
    const { error: saveError } = await db.from("crm_activity_events").update({
      action: result.ok ? "owner_reminders.accepted" : "owner_reminders.needs_review",
      after_data: { sid: result.ok ? result.sid : null, attemptedAt: now.toISOString() },
    }).eq("id", id);
    return result.ok && !saveError ? "accepted" : "failed";
  } catch {
    // Even a crash after submission leaves the date reserved. Never retry blindly.
    return "failed";
  }
}
