import { NextRequest, NextResponse } from "next/server";
import { loadCrmDashboardData } from "@/lib/crm/backend";
import { checkJobCloseOut } from "@/lib/crm/job-closeout-events";
import { getSupabaseServiceClient } from "@/lib/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidOrNull = (value: unknown) => (typeof value === "string" && UUID.test(value) ? value : null);

/** Called by the database when a payment or MTS invoice changes on a job.
 * The secret lives only in Vault; the database checks it. Moves no money. */
export async function POST(request: NextRequest) {
  const provided = request.headers.get("x-job-closeout-secret") || "";
  const db = getSupabaseServiceClient();
  if (!db) return NextResponse.json({ message: "Close-out database unavailable" }, { status: 503 });
  if (!provided) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const auth = await db.rpc("job_closeout_check_secret_matches", { p_secret: provided });
  if (auth.error) return NextResponse.json({ message: "Close-out check unavailable" }, { status: 503 });
  if (auth.data !== true) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  let body: { quote_id?: unknown; entry_id?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON" }, { status: 400 });
  }
  const quoteId = uuidOrNull(body.quote_id), entryId = uuidOrNull(body.entry_id);
  if (!quoteId && !entryId) return NextResponse.json({ message: "Job reference required" }, { status: 400 });
  try {
    const [dashboard, settings] = await Promise.all([
      loadCrmDashboardData(db),
      db.from("crm_settings").select("key,value").like("key", "owner_distribution_%"),
    ]);
    if (settings.error || dashboard.sourceHealth?.some(s => s.state !== "complete"))
      return NextResponse.json({ message: "Close-out evidence is incomplete" }, { status: 503 });
    const values = Object.fromEntries((settings.data || []).map(s => [s.key, Number(s.value)]));
    const policy = values.owner_distribution_policy_confirmed === 1
      ? { payoffPercent: values.owner_distribution_payoff_percent, marketingPercent: values.owner_distribution_marketing_percent }
      : null;
    const result = await checkJobCloseOut(db, dashboard.bookkeepingRows, policy, { quoteId, entryId });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ message: "Close-out check needs review" }, { status: 503 });
  }
}
