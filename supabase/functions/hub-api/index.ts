// The gateway JWT check is off only for this endpoint. hub.dispatch verifies the
// SHA-256 digest against active project-local agents before processing any action.
import postgres from "npm:postgres@3.4.8";

const db = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  prepare: false,
  max: 1,
  idle_timeout: 5,
  connect_timeout: 8,
});
const headers = {
  "cache-control": "no-store",
  "content-type": "application/json",
};
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const sections = ["rules", "decisions", "open_work", "agent_status"];
const agents = ["claude_duet", "grokbot", "hermes", "meta_muse", "any"];
type Fields = Record<string, unknown>;
const object = (v: unknown): v is Fields =>
  !!v && typeof v === "object" && !Array.isArray(v);
const string = (v: unknown, n: number) =>
  typeof v === "string" && v.length <= n;
const required = (v: unknown, n: number) => string(v, n) && !!String(v).trim();

async function body(req: Request): Promise<Fields> {
  if (
    !req.headers.get("content-type")?.toLowerCase().startsWith(
      "application/json",
    )
  ) throw Error();
  const reader = req.body?.getReader();
  if (!reader) throw Error();
  const buf = new Uint8Array(32768);
  let used = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (used + value.length > buf.length) {
      await reader.cancel();
      throw Error();
    }
    buf.set(value, used);
    used += value.length;
  }
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(
    buf.subarray(0, used),
  );
  const args = JSON.parse(raw);
  if (!object(args) || raw.includes("\\u0000")) throw Error();
  return args;
}

async function parse(req: Request): Promise<[string, Fields]> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/hub-api(?=\/)/, "");
  if (req.method === "GET" && path === "/briefing") return ["read", {}];
  if (req.method === "GET" && path === "/inbox") {
    const offset = url.searchParams.get("offset") ?? "0";
    if (/^\d{1,7}$/.test(offset)) return ["inbox", { offset: Number(offset) }];
    throw Error();
  }
  const args = await body(req);
  const only = (...keys: string[]) =>
    Object.keys(args).every((k) => keys.includes(k));
  const [, resource, id, action, ...extra] = path.split("/");
  if (
    req.method === "PUT" && resource === "briefing" && sections.includes(id) &&
    action === undefined && only("body", "revision") &&
    string(args.body, 16000) &&
    Number.isSafeInteger(args.revision) && Number(args.revision) > 0
  ) {
    return ["update", { section: id, ...args }];
  }
  if (
    req.method === "POST" && path === "/handoffs" &&
    only("title", "body", "to_agent", "payload", "priority", "needs_mike") &&
    typeof args.to_agent === "string" && agents.includes(args.to_agent) &&
    required(args.title, 200) &&
    (args.body === undefined || string(args.body, 8000)) &&
    (args.payload === undefined || object(args.payload)) &&
    (args.needs_mike === undefined || typeof args.needs_mike === "boolean") &&
    (args.priority === undefined ||
      (Number.isInteger(args.priority) && Number(args.priority) >= 0 &&
        Number(args.priority) <= 5))
  ) {
    return ["create", args];
  }
  if (
    req.method === "POST" && resource === "handoffs" && uuid.test(id) &&
    !extra.length
  ) {
    if (action === "claim" && only()) return ["claim", { id }];
    if (
      ["done", "failed"].includes(action) && only("claim_id", "result") &&
      typeof args.claim_id === "string" && uuid.test(args.claim_id) &&
      required(args.result, 8000)
    ) {
      return [action, { id, ...args }];
    }
  }
  throw Error();
}

Deno.serve(async (req) => {
  try {
    const key = /^Bearer (hub_[a-f0-9]{64})$/i.exec(
      req.headers.get("authorization") ?? "",
    )?.[1];
    let hash: string | null = null;
    let op = "invalid";
    let args: Fields = {};
    if (key) {
      const bytes = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(key),
      );
      hash = Array.from(
        new Uint8Array(bytes),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      try {
        [op, args] = await parse(req);
      } catch { /* Still log rejected calls. */ }
    }
    const [row] = await db`select hub.dispatch(${hash}::text,${op}::text,${
      JSON.stringify(args)
    }::text::jsonb) as reply`;
    const { code, data } = row.reply;
    const value = code < 300 ? data : {
      error: code === 401
        ? "unauthorized"
        : code === 409
        ? "conflict"
        : code === 429
        ? "rate limited"
        : "invalid request",
    };
    return Response.json(value, { status: code, headers });
  } catch {
    // Never serialize database errors, SQL parameters or request headers.
    return Response.json({ error: "unavailable" }, { status: 503, headers });
  }
});
