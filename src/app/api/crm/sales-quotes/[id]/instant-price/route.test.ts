import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { requireCrmUser } from "@/lib/crm/auth";
import { BOT_SCOPE_DENIED_MESSAGE, botSingleWriterGuard } from "@/lib/crm/bot-single-writers";
import {
  QUOTER_INSTANT_PRICE_LINE_COLUMNS,
  QUOTER_SEQUENCE_WRITE_DENIED_MESSAGE,
  QUOTER_SERVICE_DENIED_MESSAGE,
  QuoterServiceAuthError,
  isQuoterInstantPriceRoute,
  quoterInstantPriceDb,
  quoterServiceGuard,
  type InstantPriceDb,
} from "@/lib/crm/quoter-service-auth";
import { POST } from "./route";

const FIXTURE = "test-quoter-token-not-a-live-secret";
const STAFF = "staff-session-not-a-live-secret";
const WRITER = "writer-token-not-a-live-secret";
const FETCH = "fetch-token-not-a-live-secret";
const QUOTE_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const OTHER_QUOTE_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const LINE_ID = "11111111-1111-4111-8111-111111111111";
const REQUEST_ID = "22222222-2222-4222-8222-222222222222";
const JESSICA_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const MIKE_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const ORIGINAL = {
  token: process.env.QUOTER_SERVICE_TOKEN,
  actor: process.env.QUOTER_SERVICE_ACTOR_EMAIL,
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  anon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  writer: process.env.EMAIL_INTAKE_BOT_TOKEN,
  fetch: process.env.FETCH_BOT_TOKEN,
};

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), service: vi.fn() }));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { getUser: mocks.getUser } }),
}));

vi.mock("@/lib/supabase-server", () => ({
  getSupabaseServiceClient: () => mocks.service(),
}));

type Call = {
  kind: string;
  table?: string;
  fn?: string;
  args?: Record<string, unknown>;
  columns?: string;
  filters?: Array<{ column: string; value: string }>;
};

function restore(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

afterAll(() => {
  restore("QUOTER_SERVICE_TOKEN", ORIGINAL.token);
  restore("QUOTER_SERVICE_ACTOR_EMAIL", ORIGINAL.actor);
  restore("NEXT_PUBLIC_SUPABASE_URL", ORIGINAL.url);
  restore("NEXT_PUBLIC_SUPABASE_ANON_KEY", ORIGINAL.anon);
  restore("EMAIL_INTAKE_BOT_TOKEN", ORIGINAL.writer);
  restore("FETCH_BOT_TOKEN", ORIGINAL.fetch);
});

beforeEach(() => {
  vi.clearAllMocks();
  process.env.QUOTER_SERVICE_TOKEN = FIXTURE;
  delete process.env.QUOTER_SERVICE_ACTOR_EMAIL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
  process.env.EMAIL_INTAKE_BOT_TOKEN = WRITER;
  process.env.FETCH_BOT_TOKEN = FETCH;
  mocks.getUser.mockImplementation(async (token: string) => {
    if (token === STAFF) {
      return { data: { user: { id: MIKE_ID, email: "805shutters@gmail.com" } }, error: null };
    }
    if (token === "ken-session") {
      return { data: { user: { id: "ken", email: "khill31@msn.com" } }, error: null };
    }
    if (token === "stranger-session") {
      return { data: { user: { id: "stranger", email: "stranger@example.com" } }, error: null };
    }
    return { data: { user: null }, error: { message: "invalid" } };
  });
});

function priceBody() {
  return {
    lineItemId: LINE_ID,
    variant: "A",
    margin: null,
    line: { kind: "shutter", maker: "onyx", series: "wood_stained", widthIn: 30, heightIn: 48, measure: "frame" },
    expectedRevision: 3,
    requestId: REQUEST_ID,
    save: true,
  };
}

function pricePath(id = QUOTE_ID) {
  return `/api/crm/sales-quotes/${id}/instant-price/`;
}

function priceRequest(pathname: string, token?: string, body: unknown = priceBody()) {
  const headers = new Headers({ "content-type": "application/json" });
  if (token) headers.set("authorization", `Bearer ${token}`);
  return new NextRequest(`http://localhost${pathname}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function call(request: NextRequest, id = QUOTE_ID) {
  return POST(request, { params: Promise.resolve({ id }) });
}

function useService(options: {
  profile?: { id: string; email: string; active: boolean } | null;
  line?: { id: string; quote_id: string; quantity: number; archived_at: string | null } | null;
} = {}) {
  const calls: Call[] = [];
  mocks.service.mockReturnValue({
    from(table: string) {
      return {
        select(columns: string) {
          const filters: Array<{ column: string; value: string }> = [];
          const api = {
            eq(column: string, value: string) {
              filters.push({ column, value });
              return api;
            },
            async limit() {
              calls.push({ kind: "select", table, columns, filters: [...filters] });
              if (table !== "crm_profiles" || !options.profile) return { data: [], error: null };
              const email = filters.find((filter) => filter.column === "email")?.value;
              if (email !== options.profile.email) return { data: [], error: null };
              return { data: [options.profile], error: null };
            },
            async maybeSingle() {
              calls.push({ kind: "maybeSingle", table, columns, filters: [...filters] });
              return { data: options.line ?? null, error: null };
            },
          };
          return api;
        },
        async upsert() {
          calls.push({ kind: "upsert", table });
          return { error: null };
        },
      };
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      calls.push({ kind: "rpc", fn, args });
      return { data: { revision: 4, quoteStatus: "priced" }, error: null };
    },
  });
  return calls;
}

const jessica = { id: JESSICA_ID, email: "jessica@805shutters.com", active: true };
const line = { id: LINE_ID, quote_id: QUOTE_ID, quantity: 1, archived_at: null };

describe("POST /api/crm/sales-quotes/[id]/instant-price", () => {
  it("accepts the Quoter service token and prices the line for its staff actor", async () => {
    const calls = useService({ profile: jessica, line });
    const pathname = pricePath();
    const response = await call(priceRequest(pathname, FIXTURE));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      saved: true,
      price: { saveUnitPrice: 424, customerUnitPrice: "424.00" },
      quote: { revision: 4, quoteStatus: "priced" },
    });
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(calls.map((entry) => entry.kind)).toEqual(["select", "maybeSingle", "rpc"]);
    expect(calls[0]).toMatchObject({ table: "crm_profiles" });
    expect(calls[1]).toMatchObject({
      table: "sales_quote_line_items",
      columns: QUOTER_INSTANT_PRICE_LINE_COLUMNS,
      filters: [
        { column: "id", value: LINE_ID },
        { column: "quote_id", value: QUOTE_ID },
      ],
    });
    expect(calls[2]).toEqual({
      kind: "rpc",
      fn: "set_sales_quote_line_price",
      args: {
        p_quote_id: QUOTE_ID,
        p_line_item_id: LINE_ID,
        p_variant: "A",
        p_unit_price: 424,
        p_actor_id: JESSICA_ID,
        p_expected_revision: 3,
        p_request_id: REQUEST_ID,
      },
    });
    expect(calls.some((entry) => entry.kind === "upsert")).toBe(false);

    expect(isQuoterInstantPriceRoute(pathname)).toBe(true);
    expect(isQuoterInstantPriceRoute(`/api/crm/sales-quotes/${QUOTE_ID}/line-price`)).toBe(false);
    expect(quoterServiceGuard(priceRequest(pathname, FIXTURE))).toBeNull();
    expect(botSingleWriterGuard(priceRequest(pathname, FIXTURE))).toBeNull();
    expect(proxy(priceRequest(pathname, FIXTURE)).headers.get("x-middleware-next")).toBe("1");
    expect(proxy(priceRequest(`/api/crm/sales-quotes/${QUOTE_ID}/line-price`, FIXTURE)).status).toBe(403);
  });

  it("keeps a staff CRM session on the same price save", async () => {
    const calls = useService({ line });
    const response = await call(priceRequest(pricePath(), STAFF));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      saved: true,
      price: { saveUnitPrice: 424, customerUnitPrice: "424.00" },
    });
    expect(mocks.getUser).toHaveBeenCalledWith(STAFF);
    expect(calls.find((entry) => entry.kind === "rpc")?.args).toMatchObject({
      p_quote_id: QUOTE_ID,
      p_line_item_id: LINE_ID,
      p_unit_price: 424,
      p_actor_id: MIKE_ID,
      p_expected_revision: 3,
      p_request_id: REQUEST_ID,
    });
    expect(calls.some((entry) => entry.kind === "upsert" && entry.table === "crm_profiles")).toBe(true);
  });

  it("rejects a missing session, a bad token, and a token that is not allowed to price", async () => {
    const calls = useService({ profile: jessica, line });
    const pathname = pricePath();

    const missing = await call(priceRequest(pathname));
    expect(missing.status).toBe(401);
    expect(await missing.json()).toEqual({ message: "CRM session is required." });

    const invalid = await call(priceRequest(pathname, "not-a-crm-session"));
    expect(invalid.status).toBe(401);
    expect(await invalid.json()).toEqual({ message: "CRM session is required." });

    delete process.env.QUOTER_SERVICE_TOKEN;
    const unconfigured = await call(priceRequest(pathname, FIXTURE));
    expect(unconfigured.status).toBe(401);
    expect(await unconfigured.json()).toEqual({ message: "CRM session is required." });
    process.env.QUOTER_SERVICE_TOKEN = FIXTURE;

    const stranger = await call(priceRequest(pathname, "stranger-session"));
    expect(stranger.status).toBe(403);
    expect(await stranger.json()).toEqual({ message: "This CRM account is not allowed for the 805 CRM." });

    const ken = await call(priceRequest(pathname, "ken-session"));
    expect(ken.status).toBe(403);
    expect(await ken.json()).toEqual({ message: "Ken's CRM login is restricted to read-only payoff access." });

    const otherRoute = await call(priceRequest(`/api/crm/sales-quotes/example/instant-price`, FIXTURE), "example");
    expect(otherRoute.status).toBe(403);
    expect(await otherRoute.json()).toEqual({ message: QUOTER_SERVICE_DENIED_MESSAGE });

    const writer = proxy(priceRequest(pathname, WRITER));
    expect(writer.status).toBe(403);
    expect(await writer.json()).toEqual({ message: BOT_SCOPE_DENIED_MESSAGE });
    const fetchBot = proxy(priceRequest(pathname, FETCH));
    expect(fetchBot.status).toBe(403);
    expect(await fetchBot.json()).toEqual({ message: BOT_SCOPE_DENIED_MESSAGE });

    await expect(requireCrmUser(priceRequest(pathname, FIXTURE))).rejects.toMatchObject({
      status: 403,
      message: QUOTER_SERVICE_DENIED_MESSAGE,
    });
    expect(calls.some((entry) => entry.kind === "rpc" || entry.kind === "maybeSingle")).toBe(false);

    const inactive = useService({ profile: { ...jessica, active: false }, line });
    const refused = await call(priceRequest(pathname, FIXTURE));
    expect(refused.status).toBe(503);
    expect(inactive.some((entry) => entry.kind === "rpc" || entry.kind === "maybeSingle")).toBe(false);
  });

  it("does not let the Quoter token read another table or price another quote", async () => {
    const inner = { from: vi.fn(), rpc: vi.fn(async () => ({ data: null, error: null })) };
    const db = quoterInstantPriceDb(inner as unknown as InstantPriceDb, JESSICA_ID, QUOTE_ID);
    expect(() => db.from("sales_quotes").select(QUOTER_INSTANT_PRICE_LINE_COLUMNS)).toThrow(QuoterServiceAuthError);
    expect(() => db.from("quote_sequence_field_alias").select("saved_key")).toThrow(QUOTER_SEQUENCE_WRITE_DENIED_MESSAGE);
    await expect(db.rpc("create_quote_v2_draft", { p_actor_id: JESSICA_ID })).rejects.toMatchObject({ status: 403 });
    await expect(db.rpc("quote_category_field_sequence_write", {})).rejects.toMatchObject({
      status: 403,
      message: QUOTER_SEQUENCE_WRITE_DENIED_MESSAGE,
    });
    await expect(db.rpc("set_sales_quote_line_price", {
      p_quote_id: OTHER_QUOTE_ID,
      p_line_item_id: LINE_ID,
      p_variant: "A",
      p_unit_price: 424,
      p_actor_id: JESSICA_ID,
      p_expected_revision: 3,
      p_request_id: REQUEST_ID,
    })).rejects.toMatchObject({ status: 403, message: "The Quoter can only price a line for its staff actor." });
    expect(() => db.from("sales_quote_line_items").select(QUOTER_INSTANT_PRICE_LINE_COLUMNS).eq("id", LINE_ID).eq("quote_id", OTHER_QUOTE_ID).maybeSingle()).toThrow(QuoterServiceAuthError);
    expect(inner.from).not.toHaveBeenCalled();
    expect(inner.rpc).not.toHaveBeenCalled();
  });
});
