import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { OWNER_PHONE } from "@/lib/notify/owner-alert-routing";
import { openReceipt } from "@/lib/notify/owner-receipt";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({ from: vi.fn(), send: vi.fn() }));
vi.mock("@/lib/supabase-server", () => ({ getSupabaseServiceClient: () => ({ from: mocks.from }) }));
vi.mock("@/lib/notify/twilio", async () => ({ ...await import("@/lib/notify/phone"), sendSms: mocks.send }));
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it.each([
  ["ig", "instagram", "Instagram"], ["instagram", "instagram", "Instagram"],
  ["fb", "facebook", "Facebook"], ["FACEBOOK", "facebook", "Facebook"],
  [undefined, "meta", "Meta"], ["unknown", "meta", "Meta"],
])("labels %s leads without confusing inquiries with bookings", async (platform, kind, label) => {
  vi.stubEnv("META_APP_SECRET", "test");
  vi.stubEnv("META_PAGE_ACCESS_TOKEN", "fixture");
  vi.stubEnv("MIKE_805_SALES_SMS_NUMBER", OWNER_PHONE);
  vi.stubEnv("CRM_APPOINTMENT_ALERT_SMS_NUMBERS", OWNER_PHONE);
  vi.stubEnv("OWNER_RECEIPTS_ENABLED", "true");
  vi.stubEnv("OWNER_RECEIPT_KEY", "c".repeat(64));
  const fetch = vi.fn(async (url: URL) => {
    expect(url.searchParams.get("fields")?.split(",")).toContain("platform");
    return Response.json({ platform, field_data: [
      { name: "full_name", values: ["Sample Home"] },
      { name: "phone_number", values: ["+18055550121"] },
      { name: "city", values: ["Ventura"] },
    ] });
  });
  vi.stubGlobal("fetch", fetch);
  const insert = vi.fn(() => ({ select: () => ({ single: async () => ({ data: { id: "test" } }) }) }));
  mocks.from.mockReturnValue({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: insert.mock.calls.length ? { id: "test" } : null }) }) }),
    insert,
  });
  mocks.send.mockResolvedValue({ sent: true, sid: "test" });
  const body = JSON.stringify({ entry: [{ changes: [{ field: "leadgen", value: { leadgen_id: "123" } }] }] });
  const request = () => new NextRequest("https://example.test/api/meta-leads/", { body, method: "POST",
    headers: { "x-hub-signature-256": "sha256=" + createHmac("sha256", "test").update(body).digest("hex") } });
  await POST(request());
  await POST(request());
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({
    source: kind + "_lead_form", lead_source: kind === "meta" ? null : label,
  }));
  expect(mocks.send).toHaveBeenCalledTimes(3);
  const [customer, staff, owner] = mocks.send.mock.calls.map(([m]) => m);
  expect(customer.mediaUrls).toBeUndefined();
  expect(staff.body).toContain("New " + label + " lead");
  expect(staff.mediaUrls).toBeUndefined();
  expect(owner.to).toBe(OWNER_PHONE);
  expect(openReceipt(new URL(owner.mediaUrls[0]).searchParams.get("v")!)).toMatchObject({ kind, city: "Ventura" });
});
