import { type leadSourceOptions, type LeadAttributionSignals, classifyLeadSource } from "@/lib/lead-source";
import type { MetaSource } from "@/lib/meta-booking-alert";

export type BookingSource = typeof leadSourceOptions[number] | "Meta" | "Website" | "CRM" | "Phone agent" | "Phone" | "Bing" | "Google";

export const bookingStyles: Record<BookingSource, [string, string]> = {
  Google: ["#235ab8", "G"],
  "Google Search": ["#2d4579", "G"],
  "Google Ads": ["#126345", "Ad"],
  "Google Maps": ["#087565", "Pin"],
  Yelp: ["#b21e1b", "Y"],
  Nextdoor: ["#28713c", "N"],
  Facebook: ["#1557c9", "f"],
  Instagram: ["#aa226a", "IG"],
  Meta: ["#3548ae", "∞"],
  "AI Chat": ["#6752a3", "AI"],
  "Bing / Other Search": ["#445075", "S"],
  Bing: ["#00637b", "B"],
  Referral: ["#795129", "R"],
  "Repeat Customer": ["#65449b", "RC"],
  "Home Show / Event": ["#9c482b", "HS"],
  "Yard Sign / Truck": ["#596425", "YS"],
  "Flyer / Print": ["#825736", "FP"],
  Other: ["#4c596b", "…"],
  Website: ["#125767", "W"],
  CRM: ["#344762", "C"],
  "Phone agent": ["#5b4085", "PA"],
  Phone: ["#315275", "P"],
};

const sourceNames: Partial<Record<BookingSource, string>> = {
  Website: "website", "Phone agent": "phone agent", Phone: "phone", Referral: "referral",
  "Repeat Customer": "repeat customer", "Home Show / Event": "home show / event",
  "Yard Sign / Truck": "yard sign / truck", "Flyer / Print": "flyer / print",
  "Bing / Other Search": "search engine", "AI Chat": "AI chat",
};

export function bookingTitle(source: BookingSource) {
  if (source === "Other") return "New booking · Other source";
  return "New " + (sourceNames[source] || source) + " booking";
}

export function bookingSource(raw?: string | null, fallback: BookingSource = "CRM"): BookingSource {
  const key = raw?.trim().toLowerCase();
  if (!key) return fallback;
  if (key === "facebook/instagram" || key === "meta") return "Meta";
  if (key === "agent") return "Phone agent";
  if (key === "ig") return "Instagram";
  if (key === "fb") return "Facebook";
  return (Object.keys(bookingStyles) as BookingSource[]).find(label => label.toLowerCase() === key) ?? "Other";
}

export function websiteBookingSource(signals: LeadAttributionSignals, meta?: MetaSource | null): BookingSource {
  // Explicit ad clicks and named non-Meta campaigns outweigh a browser's embedded app.
  const tag = signals.utmSource?.trim().toLowerCase() || "";
  const campaign = classifyLeadSource({ ...signals, referrer: null });
  if (campaign === "Google Search" && tag === "google" && !signals.utmMedium?.trim()) return "Google";
  if (campaign === "Bing / Other Search" && /^bing(?:$|[-_ ])/.test(tag)) return "Bing";
  if (campaign && campaign !== "Facebook" && campaign !== "Instagram") return bookingSource(campaign);
  if (meta) return bookingSource(meta);
  if (tag && !campaign) {
    const known = bookingSource(tag.replace(/[-_]+/g, " "));
    if (known !== "Other") return known;
  }
  let host = "";
  try { host = new URL(signals.referrer || "").hostname.toLowerCase(); } catch { /* Optional referrer */ }
  if (host === "bing.com" || host.endsWith(".bing.com")) return "Bing";
  if (host === "maps.google.com") return "Google Maps";
  return bookingSource(classifyLeadSource(signals), tag ? "Other" : "Website");
}
