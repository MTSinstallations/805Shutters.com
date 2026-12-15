import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { losAngelesDateString, losAngelesTimeString } from "@/lib/booking/availability";
import { ownerMessage, type ReminderCard } from "@/lib/notify/owner-receipt";
import { OWNER_PHONE } from "@/lib/notify/owner-alert-routing";
import { updateGroups, updateTimers } from "./update-needed";
import type { CrmDashboardData } from "./types";

const relay = "https://djduaqegxwjnmjlzjdor.supabase.co/functions/v1/update-needed-805";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const table = "crm_activity_events";
const actor = "update-needed-cron";
type Groups = ReturnType<typeof updateGroups>;

function eventId(key: string) {
  const h = digest("805:owner-reminders:" + key);
  return [h.slice(0, 8), h.slice(8, 12), "5" + h.slice(13, 16), "a" + h.slice(17, 20), h.slice(20, 32)].join("-");
}
function signature(id: string, proof: string) {
  const key = process.env.OWNER_RECEIPT_KEY;
  if (!key) throw Error("Owner receipt signing unavailable");
  return createHmac("sha256", key).update("805-update-needed-v1:" + id + ":" + proof).digest("hex");
}

export async function redeem(db: SupabaseClient, id: string, proof: string, auth: string) {
  if (!/^[a-f0-9-]{36}$/.test(id) || !/^[a-f0-9]{64}$/.test(proof) || !/^[a-f0-9]{64}$/.test(auth) ||
      !timingSafeEqual(Buffer.from(signature(id, proof)), Buffer.from(auth))) return false;
  const { data, error } = await db.from(table).update({ action: "update_needed.sending" })
    .eq("id", id).eq("actor_email", actor).eq("action", "update_needed.claimed")
    .eq("metadata->>proof", proof).gt("created_at", new Date(Date.now() - 120000).toISOString())
    .select("id").maybeSingle();
  return !error && data?.id === id;
}

export function picturePages(groups: Groups, day: string) {
  const clean = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();
  const rows: ReminderCard["rows"] = [];
  for (const group of groups) for (const row of group.rows) {
    const details = row.missingProducts?.length ? row.missingProducts : [""];
    for (const detail of details) {
      rows.push([[clean(row.name), clean(row.reference), clean(detail)].join("\n").trimEnd(), group.label]);
    }
  }
  const pages: ReminderCard[] = [];
  const encode = (card: ReminderCard) => ownerMessage(OWNER_PHONE, "", card).mediaUrls?.[0];
  for (let start = 0; start < rows.length;) {
    const card: ReminderCard = { kind: "reminders", date: day, page: pages.length + 1, pages: rows.length,
      total: rows.length, rows: rows.slice(start, start + 16) };
    while (card.rows.length && !encode(card)) card.rows.pop();
    if (!card.rows.length) throw Error("Update Needed image unavailable");
    pages.push(card);
    start += card.rows.length;
  }
  return pages.map(card => {
    const url = encode({ ...card, pages: pages.length });
    if (!url) throw Error("Update Needed page unavailable");
    return url;
  });
}

export function venusRows(groups: Groups) {
  return groups.find(g => g.kind === "quote")?.rows.map(r => ({
    appointment_id: r.id, customer: r.name, visit_date: r.reference,
  })) || [];
}

export async function runUpdates(db: SupabaseClient, load: () => Promise<CrmDashboardData>, now = new Date(), post = fetch) {
  if (!losAngelesTimeString(now).startsWith("17:")) return { status: "outside_window" };
  const day = losAngelesDateString(now);
  const data = await load();
  if (data.sourceHealth?.some(h => h.state !== "complete" &&
    ["quote deliveries", "installation invoices", "installer outcomes", "product quantities"].includes(h.source))) {
    return { status: "incomplete", failed: true };
  }
  const groups = updateGroups(updateTimers(data, undefined, now), now.getTime());
  if (!groups.length) return { status: "empty" };
  const quotes = venusRows(groups);
  const base = { entity_type: "system", actor_email: actor };
  let failed = false;
  if (quotes.length) {
    const { error } = await db.from(table).insert({ ...base, id: eventId(day + ":venus"),
      action: "update_needed.venus", metadata: { day }, after_data: { quotes } });
    if (error && error.code !== "23505") failed = true;
  }
  const pages = picturePages(groups, day);
  let accepted = 0;
  for (let i = 0; i < pages.length; i += 10) {
    // The first claim also excludes the legacy owner reminder for this day.
    const id = eventId(i ? day + ":" + i : day);
    const urls = pages.slice(i, i + 10);
    const proof = digest(JSON.stringify(urls));
    const { error } = await db.from(table).insert({ ...base, id, action: "update_needed.claimed",
      metadata: { day, proof, pages: urls.length } });
    if (error?.code === "23505") return { status: "duplicate", failed };
    if (error) throw error;
    let ok = false;
    try {
      const response = await post(relay, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(35000),
        headers: { "Content-Type": "application/json", "x-update-signature": signature(id, proof) },
        body: JSON.stringify({ id, urls }),
      });
      ok = response.status === 202;
    } catch { /* Never automatically repeat an uncertain send. */ }
    const saved = await db.from(table).update({ action: ok ? "update_needed.accepted" : "update_needed.review" }).eq("id", id);
    if (saved.error || !ok) failed = true;
    if (ok) accepted++;
    else break;
  }
  return { status: failed ? "review" : "accepted", accepted, failed, pages: pages.length, quotes: quotes.length };
}
