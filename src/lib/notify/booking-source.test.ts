import { afterEach, expect, it, vi } from "vitest";
import { leadSourceOptions } from "@/lib/lead-source";
import { metaAttributionSource } from "@/lib/meta-booking-alert";
import { bookingSource, bookingStyles, bookingTitle, websiteBookingSource, type BookingSource } from "./booking-source";
import { ownerMessage, openReceipt } from "./owner-receipt";
import { OWNER_PHONE } from "./owner-alert-routing";
import { bookingLabels, renderReceipt } from "./render-receipt";

afterEach(() => vi.unstubAllEnvs());
const sources = Object.keys(bookingStyles) as BookingSource[];

const booking = { kind: "booking" as const, name: "Elena Jones", startAt: "2026-12-15T22:00:00Z",
  endAt: "2026-12-15T23:00:00Z", details: ["Assigned to Jessica"] };

it("keeps the event, source and service separate from assignment notes and formats Pacific hours", () => {
  expect(bookingLabels({ ...booking, source: "Repeat Customer", service: " honeycomb  shades " })).toEqual({
    title: "New Booking", source: "Repeat Customer", subtitle: "Repeat customer · Honeycomb shades",
    day: "Tuesday, Dec 15", hours: "2:00–3:00 PM",
  });
  expect(bookingLabels({ ...booking, source: "Website", service: " ", endAt: undefined }))
    .toMatchObject({ subtitle: "Website", hours: "2:00 PM" });
  expect(bookingLabels({ ...booking, startAt: "2026-12-15T19:00:00Z", endAt: "2026-12-15T20:00:00Z" }))
    .toMatchObject({ subtitle: "CRM", hours: "11:00 AM–12:00 PM" });
});

it("expands the card for a long service and address without losing the phone footer", async () => {
  const short = await renderReceipt(booking);
  const long = await renderReceipt({ ...booking, source: "Home Show / Event",
    service: "Custom wood shutters, roman shades and motorized roller shades",
    address: "814 Sample Lane, Suite 140, San Luis Obispo, CA 93401, USA" });
  expect(long.readUInt32BE(20)).toBeGreaterThan(short.readUInt32BE(20) + 100);
  expect(long.length).toBeLessThan(500000);
});

it("gives all CRM options and booking channels unique titles", () => {
  expect(new Set(sources.map(bookingTitle)).size).toBe(sources.length);
  for (const label of leadSourceOptions) expect(bookingSource(label)).toBe(label);
  expect(bookingTitle("Instagram")).toBe("New Instagram booking");
  expect(bookingTitle("Website")).toBe("New website booking");
  expect(bookingSource("Not a known channel")).toBe("Other");
  expect(bookingSource(null)).toBe("CRM");
});

it.each([
  [{ utmSource: "instagram" }, "Instagram"],
  [{ utmSource: "facebook" }, "Meta"],
  [{ utmSource: "facebook", referrer: "https://l.instagram.com/" }, "Instagram"],
  [{ referrer: "https://m.facebook.com/" }, "Facebook"],
  [{ gclid: "click", referrer: "https://m.facebook.com/" }, "Google Ads"],
  [{ utmSource: "google", utmMedium: "cpc" }, "Google Ads"],
  [{ utmSource: "google" }, "Google"],
  [{ referrer: "https://www.google.com/search" }, "Google Search"],
  [{ referrer: "https://maps.google.com/" }, "Google Maps"],
  [{ utmSource: "gbp" }, "Google Maps"],
  [{ utmSource: "yelp" }, "Yelp"],
  [{ utmSource: "bing" }, "Bing"],
  [{ referrer: "https://www.bing.com/search" }, "Bing"],
  [{ referrer: "https://duckduckgo.com/" }, "Bing / Other Search"],
  [{ utmSource: "referral" }, "Referral"],
  [{}, "Website"],
] as const)("uses attribution %j for %s", (signals, expected) => {
  expect(websiteBookingSource(signals, metaAttributionSource(signals))).toBe(expected);
});

it.each(sources)("renders a protected %s booking and keeps the source in the fallback", async source => {
  expect(bookingLabels({ ...booking, source, service: "Shades" })).toMatchObject({
    title: "New Booking", subtitle: (source === "Repeat Customer" ? "Repeat customer" : source) + " · Shades",
  });
  vi.stubEnv("OWNER_RECEIPTS_ENABLED", "true");
  const card = { kind: "booking", source, startAt: "2030-05-12T18:00:00Z", name: "Sample", details: [] } as const;
  vi.stubEnv("OWNER_RECEIPT_KEY", "");
  expect(ownerMessage(OWNER_PHONE, "text", { ...card, details: [] }).body).toBe(bookingTitle(source) + "\n\ntext");
  vi.stubEnv("OWNER_RECEIPT_KEY", "b".repeat(64));
  const message = ownerMessage(OWNER_PHONE, "text", { ...card, details: [] });
  const receipt = openReceipt(new URL(message.mediaUrls![0]).searchParams.get("v")!);
  expect(receipt).toEqual(card);
  expect((await renderReceipt(receipt!)).length).toBeLessThan(500000);
});
