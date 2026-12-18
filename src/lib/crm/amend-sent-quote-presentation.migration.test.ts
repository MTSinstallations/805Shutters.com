import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261218210000_amend_sent_quote_presentation.sql"),
  "utf8",
);
const rpc = migration.slice(migration.indexOf("create or replace function public.amend_sent_quote_presentation"));

describe("amend sent quote presentation migration", () => {
  it("is limited to the service role and active 805 staff", () => {
    expect(rpc).toContain("auth.role() is distinct from 'service_role'");
    expect(rpc).toContain("lower(email) in ('805shutters@gmail.com', 'jessica@805shutters.com')");
    expect(migration).toMatch(/revoke all on function public\.amend_sent_quote_presentation\([^)]*\) from public, anon, authenticated/);
  });

  it("only amends sent, unsigned, unaccepted contracts", () => {
    expect(rpc).toContain("quote_v2_delivery_id is null");
    expect(rpc).toContain("v_crm.signed_at is not null");
    expect(rpc).toContain("native_superseded_by_quote_id");
    expect(rpc).toContain("sales_quote_v2_acceptances");
    expect(rpc).toContain("v_quote.quote_v2_revision is distinct from v_delivery.quote_revision");
  });

  it("whitelists descriptive fields and proves money did not change", () => {
    expect(rpc).toContain("array['color', 'material', 'fabric', 'hinge_color', 'finish']");
    expect(rpc).toContain("array['designId', 'fabric', 'material', 'hingeColor', 'notes', 'contractNote', 'selections']");
    expect(rpc).toContain("v_money_after is distinct from v_money_before");
    expect(rpc).not.toMatch(/update public\.sales_quote_v2_(deliveries|events|price_snapshots|acceptances)/);
    expect(rpc).not.toMatch(/unit_price\s*=|total_amount\s*=|quote_total\s*=|quote_v2_revision\s*=/);
  });

  it("scopes the freeze bypass to the RPC and keeps its own append-only ledger", () => {
    expect(rpc).toContain("set_config('quote_v2.native_transition', 'on', true)");
    expect(rpc).toContain("set_config('quote_v2.native_transition', '', true)");
    expect(migration).toContain("execute function public.reject_v2_audit_mutation()");
    expect(rpc).toContain("insert into public.sales_quote_presentation_amendments");
  });
});
