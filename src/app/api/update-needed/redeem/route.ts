import { getSupabaseServiceClient } from "@/lib/supabase-server";
import { redeem } from "@/lib/crm/update-needed-delivery";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const auth = request.headers.get("x-update-signature");
  if (!auth || Number(request.headers.get("content-length")) > 256) return new Response(null, { status: 403 });
  const input = await request.json().catch(() => null);
  const db = getSupabaseServiceClient();
  const approved = db && typeof input?.id === "string" && typeof input.proof === "string" &&
    await redeem(db, input.id, input.proof, auth);
  return new Response(null, { status: approved ? 204 : 403 });
}
