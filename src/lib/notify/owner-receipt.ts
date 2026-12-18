import { bookingTitle, bookingSource, type BookingSource } from "./booking-source";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { toE164 } from "./phone";
import { OWNER_PHONE } from "./owner-alert-routing";

export type SoldReceipt = {
  name: string; total: number; deposit: number;
  reference?: string | null; customerPhone?: string | null; customerAddress?: string | null;
};
type Booking = {
  action?: "created" | "rescheduled" | "canceled";
  previousStartAt?: string | null; previousEndAt?: string | null;
  source?: BookingSource;
  service?: string | null;
  kind: "booking"; name: string; startAt: string; endAt?: string;
  phone?: string | null; address?: string | null; details: string[];
};
export type ReminderCard = {
  kind: "reminders"; page?: number; pages?: number; date: string; total: number; rows: [string, string][];
};
export type OwnerReceipt = ReminderCard
  | { kind: "facebook" | "instagram" | "meta"; name: string; phone?: string | null; city?: string | null }
  | { kind: "question"; name: string; phone: string; question: string; page?: string | null }
  | { kind: "weekly"; period: string; totalCents: number; monthCents: number; count: number; review: number }
  | Booking | (SoldReceipt & {
  kind: "sold"; signed: boolean; week: string; month: string;
}) | {
  kind: "stripe"; purpose: string; name: string; amountCents: number;
  balanceCents: number | null; totalCents: number | null; reference?: string | null;
};

const origin = "https://www.805shutters.com/api/owner-receipt/";
const lifetime = 30 * 60_000;
const context = Buffer.from("805-owner-receipt-v1");

function key() {
  const secret = process.env.OWNER_RECEIPT_KEY || "";
  if (process.env.OWNER_RECEIPTS_ENABLED !== "true" || !/^[a-f0-9]{64}$/i.test(secret)) return null;
  return Buffer.from(secret, "hex");
}

// A private snapshot avoids a public bucket or a second ledger read at media-fetch time.
// Never store the bearer URL in the CRM, a callback or a provider error.
export function ownerMessage(to: string | null, body: string, receipt?: OwnerReceipt): { body: string; mediaUrls?: string[] } {
  const titled = receipt?.kind === "booking" && receipt.source && (!receipt.action || receipt.action === "created")
    && process.env.OWNER_RECEIPTS_ENABLED === "true" && toE164(to) === OWNER_PHONE;
  const fallback = { body: titled ? bookingTitle(bookingSource(receipt.source)) + "\n\n" + body : body };
  try {
    const secret = key();
    if (!secret || !receipt || toE164(to) !== OWNER_PHONE) return fallback;
    if (receipt.kind === "booking" && !Number.isFinite(Date.parse(receipt.startAt))) return fallback;
    if (receipt.kind === "booking" && receipt.action === "rescheduled" &&
      !Number.isFinite(Date.parse(receipt.previousStartAt || ""))) return fallback;
    if (receipt.kind === "reminders" && (!receipt.rows.length || receipt.rows.length > 24)) return fallback;
    if (receipt.kind === "sold" && ![receipt.total, receipt.deposit].every(Number.isFinite)) return fallback;
    // Use the original text if a long or unsupported field could be clipped by the image.
    const lines = receipt.kind === "booking" ? [receipt.name, receipt.address, receipt.service, ...receipt.details]
      : receipt.kind === "sold" ? [receipt.name, receipt.customerAddress]
      : receipt.kind === "question" ? [receipt.name, receipt.question, receipt.page]
      : receipt.kind === "weekly" ? [receipt.period]
      : receipt.kind === "facebook" || receipt.kind === "instagram" || receipt.kind === "meta" ? [receipt.name, receipt.city]
      : receipt.kind === "reminders" ? receipt.rows.flat() : [receipt.name];
    const limit = receipt.kind === "reminders" ? 800 : 360;
    if (lines.join("").length > limit || !(receipt.kind === "reminders" && receipt.page) && lines.some(line => line && /[^\x20-\x7E\s\u00A0-\u00FF\u2010-\u2027]/u.test(line))) return fallback;
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", secret, iv);
    cipher.setAAD(context);
    const data = JSON.stringify({ expires: Date.now() + lifetime, receipt });
    const token = Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()]).toString("base64url");
    if (token.length > 1400) return fallback;
    // A number inside a picture cannot be tapped, so a sold contract repeats it as text under the image.
    const digits = receipt.kind === "sold" ? (toE164(receipt.customerPhone) || "").replace(/^\+1(?=\d{10}$)/, "") : "";
    const dial = /^\d{10}$/.test(digits) ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : "";
    return { body: dial, mediaUrls: [origin + "?v=" + token] };
  } catch {
    return fallback;
  }
}

export function openReceipt(token: string): OwnerReceipt | null {
  const secret = key();
  if (!secret || !/^[a-zA-Z0-9_-]{40,1400}$/.test(token)) return null;
  try {
    const bytes = Buffer.from(token, "base64url");
    if (bytes.toString("base64url") !== token) return null;
    const decipher = createDecipheriv("aes-256-gcm", secret, bytes.subarray(0, 12));
    decipher.setAAD(context);
    decipher.setAuthTag(bytes.subarray(-16));
    const { receipt, expires } = JSON.parse(Buffer.concat([
      decipher.update(bytes.subarray(12, -16)), decipher.final(),
    ]).toString("utf8"));
    return expires > Date.now() && expires <= Date.now() + lifetime + 60_000 ? receipt : null;
  } catch {
    return null;
  }
}
