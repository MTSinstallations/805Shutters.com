import { openReceipt } from "@/lib/notify/owner-receipt";
import { renderReceipt } from "@/lib/notify/render-receipt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

export async function GET(request: Request) {
  const receipt = openReceipt(new URL(request.url).searchParams.get("v") || "");
  if (!receipt) return new Response(null, { status: 404, headers });
  try {
    const data = await renderReceipt(receipt);
    return new Response(new Uint8Array(data), {
      headers: { ...headers, "Content-Type": "image/png", "Content-Length": String(data.length) },
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
