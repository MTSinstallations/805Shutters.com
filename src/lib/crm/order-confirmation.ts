import { losAngelesTimeString } from "@/lib/booking/availability";
import { objectMeta } from "./measure-needed-state";
import type { OperationsItem, ProductProgress } from "./operations-overview";
import type { CrmOrderCogsEmail } from "./types";
import { normalizedProductLabel as label } from "./product-workflow-groups";

// The shared ten-minute cron also handles shipping and bank events. Only
// its 4 pm Pacific invocation opens order confirmations (including retries).
export function confirmationWindow(now: Date) {
  return losAngelesTimeString(now) === "16:00";
}
export const shippingQuery = 'newer_than:30d {subject:"shipping notification" subject:"Onyx Shipping Notice" subject:"Lotus Blind Order Fulfillment Notification"}';
export const confirmationQuery = 'newer_than:30d -in:sent -in:drafts {subject:"order confirmation" subject:"order confirmed" subject:"order acknowledgement" subject:"order acknowledgment" subject:"order accepted" subject:"order received" subject:"order placed" subject:"sales order" subject:"online order" subject:"purchase confirmation" subject:"confirmation of order" subject:"order has been placed" subject:"order has been confirmed" "your order has been confirmed" "your order has been placed" "confirmation of your order" "we have received your order" "we received your order"}';

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const direct = /\b(?:order (?:confirmation|confirmed|acknowledg(?:e)?ment|accepted|received|placed|has been (?:placed|confirmed))|sales order|online order|purchase confirmation|confirmation of order)\b/i;
const exclude = /^(?:re|fw|fwd)\s*:|\b(?:draft|estimate|quote|request|cancel(?:led|ed|lation)?|rejected|declined|remake|sample|replacement|shipment|shipped|on hold|pending approval|partial|backorder(?:ed)?|not confirmed)\b/i;
export function isConfirmation(subject: string, body = "") {
  const explicit = /\b(?:your order has been (?:confirmed|placed)|confirmation of your order|we (?:have )?received your order)\b/i;
  return (direct.test(subject) || explicit.test(body)) && !exclude.test(subject.trim());
}

export function authenticatedVendor(from: string, authentication: string) {
  const address = (/<([^<>]+)>\s*$/.exec(from)?.[1] || from).trim().toLowerCase();
  const domain = /^[^\s<>@,]+@([a-z0-9.-]+)$/.exec(address)?.[1];
  if (!domain || /^(?:805shutters\.com|gmail\.com|outlook\.com|yahoo\.com)$/.test(domain)) return "";
  const result = authentication.toLowerCase();
  if (!/^\s*mx\.google\.com\s*;/.test(result)) return "";
  const aligned = /\bdmarc=pass\b[^;]*?\bheader\.from=([a-z0-9.-]+)/.exec(result)?.[1];
  const signed = /\bdkim=pass\b[^;]*?\bheader\.(?:i|d)=(?:[^\s;@]*@)?([a-z0-9.-]+)/.exec(result)?.[1];
  // Workspace forwards the original 805 Gmail copy. Trust only Google's
  // verified ARC result with the original DMARC domain still aligned.
  const arc = /\barc=pass\s*\([^)]*\bdmarc=pass\s+fromdomain=([a-z0-9.-]+)(?=[\s)])/i.exec(result)?.[1];
  return aligned === domain || signed === domain || arc === domain ? domain : "";
}

export function invoiceVendor(domain: string, manufacturer?: string | null) {
  return (domain === "onyxshutters.com" && manufacturer === "Onyx") ||
    (domain === "normanusa.com" && manufacturer === "Norman") ||
    (["lotusblind.com", "sent-via.netsuite.com"].includes(domain) && manufacturer === "Lotus");
}

const specific = (name: string) => !/^(?:window treatments?|product type needed|whole job|other|miscellaneous|product)$/i.test(name);
const alias = (name: string) => label(name).replace(/^cordless (faux wood |wood )?blinds$/, "$1blinds");
function equivalent(a: string, b: string) {
  return alias(a) === alias(b);
}

/** Signed scope wins over old lead interests. Keep separate supplier rows
 * and only collapse an older shorthand when the contract is unambiguous. */
export function orderProducts(item: Pick<OperationsItem, "products" | "headerProducts" | "wholeJob">) {
  const expected = item.headerProducts || [];
  if (!item.products.length && !expected.length) return [item.wholeJob];
  if (!expected.length || expected.some(p => !specific(p.name))) {
    const named = item.products.filter(p => p.name && specific(p.name));
    return named.length && expected.length === 1 && !specific(expected[0].name) ? named : item.products;
  }
  return expected.flatMap(h => {
    const matched = item.products.filter(p => label(h.name) === label(p.name));
    // A partial projection must never make every() succeed on an empty list.
    return matched.length ? matched : [{ ...item.wholeJob, name: h.name, quantity: h.quantity,
      ordered: false, shipped: false, installed: false }];
  });
}

type Receipt = {
  sale: string; quoteId: string; signed: string; reference: string; domain: string;
  products: { name: string; quantity: number | null; manufacturer: string }[];
};

type Notice = {
  subject: string; domain: string; text: string; productText?: string; sentAt: string | null; orderNumber?: string | null;
};

export function orderReceipt(items: OperationsItem[], notice: Notice): Receipt | undefined {
  const { subject, domain, text, sentAt } = notice;
  if (!domain || !isConfirmation(subject, text) || !sentAt || /\b(?:order (?:has been |is )?(?:cancelled|canceled|on hold|rejected)|partial order|not (?:an? )?order confirmation|pending (?:your )?approval)\b/i.test(text)) return;
  const refs = new Set(Array.from(text.matchAll(/\b805-[a-z0-9]{3,8}\b(?!-\d)/gi), m => m[0].toUpperCase()));
  if (refs.size > 1) return;
  const reference = (notice.orderNumber && !refs.has(notice.orderNumber.toUpperCase()) ? notice.orderNumber : /\b(?:order(?:\s+(?:confirmation|acknowledg(?:e)?ment))?|wo|confirmation)\s*(?:number|no\.?|#|:)\s*[:#]?\s*([a-z0-9][a-z0-9-]{2,39})\b/i.exec(text)?.[1] || "").trim().toUpperCase();
  if (!/[0-9]/.test(reference) || refs.has(reference)) return;
  const words = " " + normalize(text) + " ";
  const candidates = items.filter(i => {
    const s = i.source;
    if (!i.sold || i.archived || !s.quote?.id || !s.signedAt || !(Date.parse(s.signedAt) <= Date.parse(sentAt))) return false;
    if (refs.size) return refs.has((s.quote.quote_number || s.row?.quoteNumber || "").toUpperCase());
    const name = normalize(s.customerName);
    return name.includes(" ") && words.includes(" " + name + " ");
  });
  if (candidates.length !== 1) return;
  const item = candidates[0];
  const s = item.source;
  const scope = orderProducts(item);
  const products: Receipt["products"] = [];
  for (const p of scope) {
    if (!specific(p.name) || scope.filter(other => equivalent(p.name, other.name)).length !== 1) continue;
    const supplier = normalize(p.manufacturer || "").split(" ")[0];
    if (supplier && !normalize(domain).replaceAll(" ", "").startsWith(supplier) &&
      !(supplier === "lotus" && domain === "sent-via.netsuite.com")) continue;
    const name = normalize(alias(p.name)).replace(/s$/, "");
    if (!name) continue;
    // Do not accept "wood blinds" from a line for "faux wood blinds", or
    // "shutters" from the dealer name in every footer.
    const productText = (notice.productText ?? text)
      .replace(/\bshutters?\s+(?:are|is|have)\s+(?:at least\s+)?\d+[^.\n]{0,50}\blead\b/gi, " ");
    const content = normalize(productText).replace(/\b(?:805|onyx) shutters\b/g, " ").replace(/\bshutters com\b/g, " ");
    const found = new RegExp((name === "wood blind" ? "(?<!faux )" : "") + "\\b" + name + "s?\\b").test(content);
    const norman = domain === "normanusa.com" && ["roller shade","roman shade","honeycomb shade"].includes(name)
      && new RegExp("\\b(?:side mark|po) [a-z0-9 ]{1,65}\\b" + name.split(" ")[0] + "\\b").test(content);
    const onyx = domain === "onyxshutters.com" && name === "shutter" && /^online order\s*#/i.test(subject);
    // Norman's standard WO message often contains only the PO and pricing.
    // It can identify a sole contracted type, never the rest of a mixed order.
    const soleNorman = domain === "normanusa.com" && /^online order confirmation/i.test(subject)
      && /^\d{8,14}$/.test(reference) && refs.size === 1 && scope.length === 1 && item.headerProducts.length === 1
      && !/\b(?:parts?|repairs?|remakes?|replacements?)\b/i.test(subject);
    if (!found && !onyx && !norman && !soleNorman) continue;
    const expected = item.headerProducts.find(h => equivalent(h.name, p.name))?.quantity || p.quantity || null;
    const quantity = new RegExp("\\b(?:qty|quantity)\\s+(\\d+)\\s+(?:x )?" + name + "s?\\b|\\b" + name + "s? (?:qty|quantity) (\\d+)\\b").exec(content);
    if (expected && quantity && Number(quantity[1] || quantity[2]) !== expected) continue;
    products.push({ name: label(p.name), quantity: expected, manufacturer: label(p.manufacturer || "") });
  }
  if (!products.length) return;
  return { sale: s.id, quoteId: s.quote!.id, signed: s.signedAt!, domain, reference, products };
}

// Evidence stays on the source email. A replay, a forwarded copy or two
// mailboxes cannot add quantities or costs. Revalidate against today's sale.
export function applyReceiptEvidence(item: OperationsItem, emails: CrmOrderCogsEmail[]) {
  const s = item.source;
  if (!item.sold || item.archived || !s.signedAt || !s.quote?.id) return;
  for (const mail of emails) {
    const proof = objectMeta(mail.raw?.orderReceipt);
    if (proof.sale !== s.id || proof.quoteId !== s.quote.id || proof.signed !== s.signedAt ||
        !proof.reference || !proof.domain || !Array.isArray(proof.products) || mail.match_status === "error" ||
        (mail.matched_quote_id && mail.matched_quote_id !== s.quote.id)) continue;
    const scope = orderProducts(item);
    for (const entry of proof.products) {
      const evidence = objectMeta(entry);
      const targets = scope.filter(p => label(p.name) === evidence.name && label(p.manufacturer || "") === evidence.manufacturer);
      if (targets.length !== 1) continue;
      const p = targets[0];
      const expected = item.headerProducts.find(h => equivalent(h.name, p.name))?.quantity || p.quantity || null;
      if (evidence.quantity === expected) p.ordered = true;
    }
  }
}

export function pendingProducts(item: OperationsItem): ProductProgress[] {
  return orderProducts(item).filter(p => !p.ordered && !p.shipped && !p.installed);
}
