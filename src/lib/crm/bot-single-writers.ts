import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isQuoterInstantPriceRoute, QUOTER_FRONT_DOOR_ROUTES } from "@/lib/crm/quoter-service-auth";
import { getSupabaseServiceClient } from "@/lib/supabase-server";

/**
 * HTTP scope for the three 805 CRM bots.
 * The Writer token is EMAIL_INTAKE_BOT_TOKEN.
 * The Quote Builder token is the existing QUOTER_SERVICE_TOKEN.
 * The Fetch token is FETCH_BOT_TOKEN.
 * A missing or blank value does not match. Two bots sharing one secret fail closed.
 * Staff sessions, cron secrets, and the staff-alert token are not these tokens.
 */

export const CRM_WRITER_TOKEN_ENV = "EMAIL_INTAKE_BOT_TOKEN";
export const QUOTE_BUILDER_TOKEN_ENV = "QUOTER_SERVICE_TOKEN";
export const FETCH_BOT_TOKEN_ENV = "FETCH_BOT_TOKEN";

export const BOT_SCOPE_DENIED_MESSAGE = "This bot token cannot call that route.";

/** Job tables the Writer may insert and update. Fetch and the Builder may only select. */
export const JOB_TABLES = [
  "crm_jobs",
  "crm_calendar_events",
  "crm_shipping_notices",
  "crm_job_mts_install_links",
  "sales_805_appointments",
] as const;

/** Quote, line, and item tables the Builder may insert and update. Writer and Fetch may only select. */
export const QUOTE_TABLES = [
  "crm_quotes",
  "crm_quote_line_items",
  "crm_quote_designs",
  "sales_quotes",
  "sales_quote_line_items",
  "sales_quote_designs",
  "sales_quote_media",
  "mobile_quote_photos",
] as const;

/** The only route the Writer token may call. POST only. */
export const CRM_WRITER_JOB_ROUTES = ["/api/crm/email-intake"] as const;

/** The only route the Fetch token may call. GET only. */
export const FETCH_READ_ROUTES = ["/api/crm/fetch"] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const FETCH_READ_COLUMNS = {
  crm_jobs: {
    columns: "id,status,customer_name,phone,email,address,city,sales_owner,next_action,appointment_start,appointment_end,updated_at",
    filters: ["id"],
  },
  crm_calendar_events: {
    columns: "id,job_id,title,event_type,status,assigned_to,start_at,end_at,location,updated_at",
    filters: ["id", "job_id"],
  },
  crm_quotes: {
    columns: "id,job_id,quote_number,status,customer_name,customer_phone,customer_email,quote_total,updated_at",
    filters: ["id", "job_id"],
  },
  crm_quote_line_items: {
    columns: "id,quote_id,room,quantity,sort_order,updated_at",
    filters: ["id", "quote_id"],
  },
  crm_quote_designs: {
    columns: "id,line_item_id,sort_order,updated_at",
    filters: ["id", "line_item_id"],
  },
  sales_quotes: {
    columns: "id,quote_number,status,customer_name,customer_phone,customer_email,sales_owner,created_job_id,updated_at",
    filters: ["id", "created_job_id"],
  },
  sales_quote_line_items: {
    columns: "id,quote_id,room_name,product_type,quantity,sort_order,width_whole,height_whole",
    filters: ["id", "quote_id"],
  },
  sales_quote_designs: {
    columns: "id,line_item_id,variant,product_type,supplier,material",
    filters: ["id", "line_item_id"],
  },
} as const;

export type FetchReadTable = keyof typeof FETCH_READ_COLUMNS;

type BotId = "crm_writer" | "quote_builder" | "fetch";

type Env = Record<string, string | undefined>;

const TOKEN_ENVS: Array<[BotId, string]> = [
  ["crm_writer", CRM_WRITER_TOKEN_ENV],
  ["quote_builder", QUOTE_BUILDER_TOKEN_ENV],
  ["fetch", FETCH_BOT_TOKEN_ENV],
];

export type BotFetchQuery = {
  eq(column: string, value: string): BotFetchQuery;
  limit(count: number): PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;
};

export type BotFetchDb = {
  from(table: string): {
    select(columns: string): BotFetchQuery;
  };
};

const privateJson = { "Cache-Control": "private, no-store" };

export function normalizeBotPath(pathname: string) {
  const path = pathname.split("?")[0]?.split("#")[0] ?? "";
  if (path.length > 1 && path.endsWith("/")) return path.replace(/\/+$/, "");
  return path;
}

export function identifyBotToken(presented: string, env: Env = process.env): BotId | "ambiguous" | null {
  if (!presented) return null;
  const actual = createHash("sha256").update(presented, "utf8").digest();
  const matches: BotId[] = [];
  for (const [bot, name] of TOKEN_ENVS) {
    const expected = configuredDigest(env, name);
    if (expected && expected.length === actual.length && timingSafeEqual(expected, actual)) matches.push(bot);
  }
  if (matches.length > 1) return "ambiguous";
  return matches[0] ?? null;
}

export function botAllowsRoute(bot: BotId, method: string, pathname: string) {
  const path = normalizeBotPath(pathname);
  const verb = method.toUpperCase();
  if (bot === "crm_writer") {
    return verb === "POST" && (CRM_WRITER_JOB_ROUTES as readonly string[]).includes(path);
  }
  if (bot === "quote_builder") {
    return (QUOTER_FRONT_DOOR_ROUTES as readonly string[]).includes(path) || isQuoterInstantPriceRoute(path);
  }
  return verb === "GET" && (FETCH_READ_ROUTES as readonly string[]).includes(path);
}

export function bearerToken(header: string | null) {
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header || "");
  return match?.[1] ?? null;
}

/** Rejects a recognized bot token outside its routes. Other callers pass through. */
export function botSingleWriterGuard(request: NextRequest, env: Env = process.env) {
  const token = bearerToken(request.headers.get("authorization"));
  if (!token) return null;
  const bot = identifyBotToken(token, env);
  if (!bot) return null;
  if (bot !== "ambiguous" && botAllowsRoute(bot, request.method, request.nextUrl.pathname)) return null;
  return NextResponse.json({ message: BOT_SCOPE_DENIED_MESSAGE }, { status: 403, headers: privateJson });
}

export async function handleBotFetch(
  request: NextRequest,
  db: BotFetchDb | null = getSupabaseServiceClient() as BotFetchDb | null,
  env: Env = process.env,
) {
  if (request.method !== "GET") {
    return NextResponse.json({ message: BOT_SCOPE_DENIED_MESSAGE }, { status: 403, headers: privateJson });
  }
  const token = bearerToken(request.headers.get("authorization"));
  const bot = token ? identifyBotToken(token, env) : null;
  if (bot === "ambiguous" || (bot && bot !== "fetch")) {
    return NextResponse.json({ message: BOT_SCOPE_DENIED_MESSAGE }, { status: 403, headers: privateJson });
  }
  if (!configuredDigest(env, FETCH_BOT_TOKEN_ENV)) {
    return NextResponse.json({ message: "Fetch token is not configured." }, { status: 503, headers: privateJson });
  }
  if (bot !== "fetch") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: privateJson });
  }
  const table = request.nextUrl.searchParams.get("table")?.trim() ?? "";
  if (!isFetchTable(table)) {
    return NextResponse.json({ message: "That table is not on the Fetch read list." }, { status: 400, headers: privateJson });
  }
  const allowed = new Set<string>(["table", ...FETCH_READ_COLUMNS[table].filters]);
  for (const key of request.nextUrl.searchParams.keys()) {
    if (!allowed.has(key)) {
      return NextResponse.json({ message: "That filter is not allowed." }, { status: 400, headers: privateJson });
    }
  }
  const filters = FETCH_READ_COLUMNS[table].filters.flatMap((column) => {
    const value = request.nextUrl.searchParams.get(column)?.trim() ?? "";
    return value ? [{ column, value }] : [];
  });
  if (filters.length !== 1 || !UUID.test(filters[0].value)) {
    return NextResponse.json({ message: "One id filter is required." }, { status: 400, headers: privateJson });
  }
  if (!db) {
    return NextResponse.json({ message: "Fetch read is unavailable." }, { status: 503, headers: privateJson });
  }
  const spec = FETCH_READ_COLUMNS[table];
  const { data, error } = await db.from(table).select(spec.columns).eq(filters[0].column, filters[0].value).limit(20);
  if (error) {
    console.warn("[bot-fetch] read failed");
    return NextResponse.json({ message: "Fetch read failed." }, { status: 503, headers: privateJson });
  }
  return NextResponse.json(
    { table, rows: Array.isArray(data) ? data : [] },
    { status: 200, headers: privateJson },
  );
}

function isFetchTable(table: string): table is FetchReadTable {
  return Object.prototype.hasOwnProperty.call(FETCH_READ_COLUMNS, table);
}

function configuredDigest(env: Env, name: string) {
  const raw = env[name];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return createHash("sha256").update(trimmed, "utf8").digest();
}
