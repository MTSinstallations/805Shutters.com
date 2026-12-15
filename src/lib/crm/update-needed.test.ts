import { afterEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { openReceipt, type ReminderCard } from "@/lib/notify/owner-receipt";
import { renderReceipt } from "@/lib/notify/render-receipt";
import { GET } from "@/app/api/cron/update-needed/route";
import { picturePages, redeem, runUpdates, venusRows } from "./update-needed-delivery";
import type { CrmDashboardData, CrmCalendarEvent } from "./types";
import type { OperationsItem } from "./operations-overview";
import { updateGroups, updateTimers, type UpdateItem } from "./update-needed";

const evening = new Date("2026-12-15T01:00:00Z");
const today = evening.getTime();
const hour = 3600000;
const ago = (hours: number) => new Date(today - hours * hour).toISOString();
const data = (events: Partial<CrmCalendarEvent>[] = []) => ({
  events: events.map((event, i) => ({ id: String(i), event_type: "sales_consult", status: "scheduled",
    customer_name: "Customer " + i, start_at: ago(3), end_at: ago(2), ...event })),
  jobs: [], quotes: [], customerFiles: [], customerProducts: [], bookkeepingRows: [],
} as unknown as CrmDashboardData);

function sale() {
  return { sold: true, installed: false, products: [], wholeJob: { ordered: false }, source: {
    id: "sale", customerName: "Customer", signedAt: ago(48), depositRequired: 500,
    depositOutstanding: 0, balanceOutstanding: 500, installEmails: [], progress: { evidence: [] },
    row: { payments: [{ amount: 500, created_at: ago(24), paid_at: "2026-12-13" }] },
  }} as unknown as OperationsItem;
}
function due(item: OperationsItem, at = today) {
  return updateGroups(updateTimers(data(), [item], evening), at).map(g => g.kind);
}
function config() {
  vi.stubEnv("OWNER_RECEIPTS_ENABLED", "true");
  vi.stubEnv("OWNER_RECEIPT_KEY", "ab".repeat(32));
}
afterEach(() => vi.unstubAllEnvs());

it("includes same-evening visits and unresolved older ones, skips sent, canceled, future, test and rescheduled", () => {
  const visits = data([{}, {start_at: ago(300), end_at: ago(299)}, { status: "canceled" },
    { status: "rescheduled" }, { end_at: ago(-1) }, { quoteStatus: "sent" }, {customer_name:"Test Customer"}]);
  const timers = updateTimers(visits, [], evening);
  expect(timers.map(t => t.id)).toEqual(["1", "0"]);
  expect(venusRows(updateGroups([...timers, { ...timers[0], kind: "deposit" }], today))).toHaveLength(2);
  expect(venusRows(updateGroups([{...timers[0],kind:"balance"}],today))).toEqual([]);
});
it("uses the Pacific start through 2 p.m. inclusive and waits until 5 p.m. for both lists", () => {
  const visits = data([
    { start_at: ago(4), end_at: ago(2) },
    { start_at: ago(3), end_at: ago(1) },
    { start_at: new Date(today - 3 * hour + 60000).toISOString(), end_at: ago(1) },
  ]);
  const timers = updateTimers(visits, [], evening);
  const ids = (at: number) => venusRows(updateGroups(timers, at)).map(row => row.appointment_id);
  expect(updateGroups(timers, today - 1)).toEqual([]);
  expect(ids(today)).toEqual(["0","1"]);
  expect(ids(today + 24 * hour - 1)).toEqual(["0","1"]);
  expect(ids(today + 24 * hour)).toEqual(["0","1","2"]);
});
it.each([
  ["2026-03-07T23:00Z", "2026-03-09T00:00Z"],
  ["2026-10-31T22:00Z", "2026-11-02T01:00Z"],
  ["2026-12-31T23:00Z", "2027-01-02T01:00Z"],
])("checks a late visit on %s the next Pacific evening", (start, check) => {
  const visits = data([{start_at: start, end_at: new Date(Date.parse(start) + hour).toISOString()}]);
  const [timer] = updateTimers(visits, [], new Date(check));
  expect(timer.due).toBe(Date.parse(check));
  expect(timer.reference).toBe(start.slice(0,10));
});
it("requires 12 elapsed hours from signature for an unpaid deposit", () => {
  const item = sale();
  item.source.signedAt = ago(12);
  item.source.depositOutstanding = 1;
  expect(due(item, today - 1)).toEqual([]);
  expect(due(item)).toEqual(["deposit"]);
  item.source.signedAt = null;
  expect(due(item)).toEqual([]);
});
it("requires 24 hours after both signing and payment, even with an earlier payment or draft vendor order", () => {
  const item = sale();
  expect(due(item, today - 1)).toEqual([]);
  expect(due(item)).toEqual(["order"]);
  item.source.signedAt = ago(23);
  expect(due(item)).toEqual([]);
  item.source.signedAt = ago(24);
  item.paid = true;
  expect(due(item)).toEqual(["order"]);
  item.products = [{ ...item.wholeJob, ordered:true }, item.wholeJob];
  expect(due(item)).toEqual(["order"]);
  item.products[1].shipped = true;
  expect(due(item)).toEqual([]);
});
it("needs actual completion and a matched invoice, either order, and clears on full payment", () => {
  const item = sale();
  item.wholeJob.ordered = true;
  item.source.installEmails = [{ match_status:"matched", sent_at:ago(26) }] as typeof item.source.installEmails;
  expect(due(item)).toEqual([]);
  item.installed = true;
  item.source.installedAt = ago(24);
  expect(due(item, today - 1)).toEqual([]);
  expect(due(item)).toEqual(["balance"]);
  item.source.installedAt = ago(48);
  item.source.installEmails[0].sent_at = ago(23);
  expect(due(item)).toEqual([]);
  item.source.installEmails[0].sent_at = ago(24);
  expect(due(item)).toEqual(["balance"]);
  item.source.balanceOutstanding = 0;
  expect(due(item)).toEqual([]);
});
it("fits every customer across numbered encrypted images, no empty sections", async () => {
  config();
  const timers: UpdateItem[] = Array.from({length: 41}, (_, i) => ({ id: String(i), due: today,
    name: "María Example " + i, reference: "805-" + i, kind: i < 10 ? "quote" : "order" }));
  const pages = picturePages(updateGroups(timers, today), "2026-12-14")
    .map(url => openReceipt(new URL(url).searchParams.get("v")!) as ReminderCard);
  expect(pages.length).toBeGreaterThan(2);
  expect(pages.flatMap(p=>p.rows.map(r=>r[0].split("\n")[0]))).toEqual(timers.map(t=>t.name));
  for (const [index, page] of pages.entries()) {
    expect(page.page).toBe(index + 1);
    expect(page.pages).toBe(pages.length);
    expect((await renderReceipt(page)).length).toBeGreaterThan(1000);
  }
});
it("denies anonymous execution and skips all-clear and non-Pacific-evening runs", async () => {
  expect((await GET(new Request("https://example.com"))).status).toBe(401);
  const load = vi.fn(async () => data());
  const db = {} as SupabaseClient;
  expect(await runUpdates(db, load, new Date("2026-12-15T00:00Z"))).toEqual({status:"outside_window"});
  expect(await runUpdates(db, load, evening)).toEqual({status:"empty"});
  expect(await runUpdates(db, load, new Date("2026-07-15T00:00Z"))).toEqual({status:"empty"});
  expect(load).toHaveBeenCalledTimes(2);
});
it("rejects changed images and replay, records only approval hashes and quote-only Venus rows", async () => {
  config();
  const store = new Map();
  const db = { from: () => ({
    insert: (row: {id:string}) => {
      if (store.has(row.id)) return {error:{code:"23505"}};
      store.set(row.id,row); return {};
    },
    update: (patch: object) => {
      const filters = new Map();
      const query = {
        eq(k:string,v:string){filters.set(k,v);return query},
        gt(){return query}, select(){return query},
        maybeSingle(){
          const row = store.get(filters.get("id"));
          if (row.action !== filters.get("action") || row.metadata.proof !== filters.get("metadata->>proof")) return {};
          Object.assign(row,patch); return {data:row};
        },
      };
      return query;
    },
  }) } as unknown as SupabaseClient;
  const send = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const {id,urls} = JSON.parse(String(init?.body));
    const auth = new Headers(init?.headers).get("x-update-signature")!;
    const proof = createHash("sha256").update(JSON.stringify(urls)).digest("hex");
    expect(await redeem(db,id,"0".repeat(64),auth)).toBe(false);
    expect(await redeem(db,id,proof,auth)).toBe(true);
    expect(await redeem(db,id,proof,auth)).toBe(false);
    return new Response(null,{status:202});
  });
  const load = async () => data([{}]);
  expect((await runUpdates(db,load,evening,send)).status).toBe("accepted");
  expect((await runUpdates(db,load,evening,send)).status).toBe("duplicate");
  expect(send).toHaveBeenCalledTimes(1);
  expect(JSON.stringify([...store.values()])).not.toContain("owner-receipt");
  expect([...store.values()][0].after_data.quotes).toHaveLength(1);
  // Recheck both channels on subsequent evenings, stopping on CRM delivery.
  const next = new Date(today + 24 * hour);
  expect((await runUpdates(db,load,next,send)).status).toBe("accepted");
  expect((await runUpdates(db,load,next,send)).status).toBe("duplicate");
  const delivered = async () => data([{quoteStatus:"sent",quote_sent_at:ago(1)}]);
  expect((await runUpdates(db,delivered,new Date(today + 48 * hour),send)).status).toBe("empty");
  expect(send).toHaveBeenCalledTimes(2);
  expect([...store.values()].filter(row => row.action === "update_needed.venus")).toHaveLength(2);
});

it("pauses only the matching pending deposit through day five and restores the original deadline on failure", () => {
  const item = sale();
  const d = data();
  item.source.signedAt = ago(144);
  item.source.depositOutstanding = 500;
  Object.assign(item.source.row!, { jobId: "job", quoteId: "quote", payments: [] });
  const p = { jobId: "job", quoteId: "quote", entryId: null, initiatedAt: today - 24 * hour };
  d.processingDeposits = [p];
  const kinds = () => updateTimers(d, [item], evening).map(t => t.kind);
  expect(kinds()).toEqual([]);
  d.processingDeposits = [{ ...p, initiatedAt: p.initiatedAt + 1 }];
  expect(kinds()).toEqual(["deposit"]);
  d.processingDeposits = [{ ...p, quoteId: "other" }, { ...p, jobId: "other" }, { ...p, initiatedAt: today - 145 * hour }];
  expect(kinds()).toEqual(["deposit"]);
  d.processingDeposits = [];
  expect(updateTimers(d,[item],evening)[0].due).toBe(today - 132 * hour);
  item.source.depositOutstanding = 0;
  expect(kinds()).toEqual([]);
});

it("keeps each unconfirmed signed type on the daily picture despite a job marker or one submitted line", () => {
  config();
  const item = sale();
  item.source.orderedAt = ago(25);
  item.wholeJob.ordered = true;
  item.source.quote = {id:"q"} as typeof item.source.quote;
  item.headerProducts = ["Shutters", "Drapery", "Roman Shades"].map(name => ({name,id:name,quantity:1}));
  item.products = item.headerProducts.map(({name},i) => ({...item.wholeJob,name,ordered:i===0}));
  const d = data();
  d.fulfillment = {lines:[{quote_id:"q",state:"submitted"}]} as typeof d.fulfillment;
  const groups = updateGroups(updateTimers(d,[item],evening),today);
  expect(groups[0].rows[0].missingProducts).toEqual(["Drapery","Roman Shades"]);
  const card = openReceipt(new URL(picturePages(groups,"2026-12-14")[0]).searchParams.get("v")!) as ReminderCard;
  expect(card.rows.map(row=>row[0].split("\n")[2])).toEqual(["Drapery","Roman Shades"]);
  expect(venusRows(groups)).toEqual([]);
  item.products.forEach(p => p.ordered = true);
  expect(updateTimers(d,[item],evening)).toEqual([]);
});
