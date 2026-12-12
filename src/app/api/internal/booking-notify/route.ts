import { createHmac, timingSafeEqual } from "node:crypto";
import { sendBookingNotifications } from "@/lib/crm/booking-notifications";
import { getSupabaseServiceClient } from "@/lib/supabase-server";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(request: Request) {
  const secret = process.env.BOOKING_NOTIFY_SECRET;
  const signature = request.headers.get("x-booking-notify-signature") || "";
  if (!secret?.trim() || !/^[a-f0-9]{64}$/.test(signature)) return new Response(null, { status: 401 });
  const id = (await request.json().catch(() => null))?.event_id;
  if (typeof id !== "string" || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))
    return new Response(null, { status: 400 });
  const mac = createHmac("sha256", secret).update(id).digest();
  if (!timingSafeEqual(mac, Buffer.from(signature, "hex"))) return new Response(null, { status: 401 });

  const db = getSupabaseServiceClient();
  if (!db) return new Response(null, { status: 503 });
  const { data, error } = await db.from("crm_calendar_events").update({ notifications_status: "sending" })
    .eq("id", id).eq("notifications_status", "pending").select("*").maybeSingle();
  if (error) return new Response(null, { status: 503 });
  if (data) {
    const { outcome } = await sendBookingNotifications(db, data);
    if (outcome.notifications_status === "sending" || outcome.notifications_status === "failed")
      return new Response(null, { status: 502 });
  }
  return new Response(null, { status: 204 });
}
