import { afterEach, expect, it, vi } from "vitest";
import { leadSourceOptions } from "@/lib/lead-source";
import { metaAttributionSource } from "@/lib/meta-booking-alert";
import { bookingSource, bookingStyles, bookingTitle, websiteBookingSource, type BookingSource } from "./booking-source";
import { ownerMessage, openReceipt } from "./owner-receipt";
import { OWNER_PHONE } from "./owner-alert-routing";
import { renderReceipt } from "./render-receipt";

afterEach(() => vi.unstubAllEnvs());
const sources = Object.keys(bookingStyles) as BookingSource[];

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
