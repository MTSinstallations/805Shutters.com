import { bearerSecretMatches } from "@/lib/crm/bearer-secret";
import { getSupabaseServiceClient } from "@/lib/supabase-server";
import { loadCrmDashboardData } from "@/lib/crm/backend";
import { runUpdates } from "@/lib/crm/update-needed-delivery";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: Request) {
  if (!bearerSecretMatches(request.headers.get("authorization"), process.env.CRON_SECRET))
    return new Response(null, { status: 401 });
  const db = getSupabaseServiceClient();
  if (!db) return new Response(null, { status: 503 });
  try {
    const result = await runUpdates(db, () => loadCrmDashboardData(db, { activeOnly: true }));
    return Response.json(result, { status: result.failed ? 502 : 200 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
