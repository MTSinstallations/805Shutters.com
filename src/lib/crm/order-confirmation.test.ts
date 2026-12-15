import { expect, it } from "vitest";
import { applyReceiptEvidence, authenticatedVendor, invoiceVendor, orderReceipt, pendingProducts } from "./order-confirmation";
import { stepComplete, type OperationsItem } from "./operations-overview";
import type { CrmOrderCogsEmail } from "./types";

function sale() {
  const names = ["Drapery", "Roman Shades", "Roller Shades"];
  return { sold: true, archived: false, source: { id: "sale", customerName: "Customer Example",
    signedAt: "2026-12-08", quote: { id: "q", quote_number: "805-ABC" } },
    headerProducts: names.map(name => ({ name, quantity: 2 })),
    products: names.map(name => ({ name, ordered: false })), wholeJob: { ordered: true }
  } as unknown as OperationsItem;
}
const notice = {
  domain: "sundancedecor.com", subject: "Order Acknowledgement #88753, Cust Ref Customer Example 805-ABC",
  sentAt: "2026-12-12", text: "Order Acknowledgement #88753, Cust Ref Customer Example 805-ABC. Roman shades qty 2",
};
function email(proof: ReturnType<typeof orderReceipt>) {
  return { raw: { orderReceipt: proof }, match_status: "needs_review", matched_quote_id: "q" } as unknown as CrmOrderCogsEmail;
}
it("tracks each confirmed type independently of invoice totals and duplicate copies", () => {
  const item = sale();
  const first = email(orderReceipt([item], notice));
  applyReceiptEvidence(item, [first, first]);
  expect(pendingProducts(item).map(p => p.name)).toEqual(["Drapery", "Roller Shades"]);
  expect(stepComplete(item, "ordered")).toBe(false);
  const second = orderReceipt([item], { ...notice, domain: "new-supplier.example", subject: "Sales Order #1324",
    text: "Sales order #1324 PO 805-ABC Roller shades and Drapery" });
  applyReceiptEvidence(item, [email(second)]);
  expect(stepComplete(item, "ordered")).toBe(true);
  expect(invoiceVendor("new-supplier.example", "Norman")).toBe(false);
});
it("ignores superseded and conflicting evidence", () => {
  const item = sale();
  const original = email(orderReceipt([item], notice));
  item.headerProducts[1].quantity = 3;
  applyReceiptEvidence(item, [original]);
  expect(pendingProducts(item)).toHaveLength(3);
  expect(orderReceipt([sale(), sale()], notice)).toBeUndefined();
  expect(orderReceipt([sale()], { ...notice, text: notice.text + " 805-XYZ" })).toBeUndefined();
  expect(orderReceipt([sale()], { ...notice, text: notice.text.replace("qty 2","qty 1") })).toBeUndefined();
  expect(orderReceipt([sale()], { ...notice, sentAt: "2026-12-01" })).toBeUndefined();
  expect(orderReceipt([sale()], { ...notice, domain: "" })).toBeUndefined();
});
it.each(["RE: Order Acknowledgement #1234", "Canceled order confirmation", "Partial order confirmation",
  "Order confirmation pending approval", "Order request", "Online order shipped", "Quote"])("holds %s for review", subject => {
  expect(orderReceipt([sale()], { ...notice, subject })).toBeUndefined();
});
it("requires Google's authentication result to agree with the actual sender", () => {
  const auth = "mx.google.com; dmarc=pass (p=NONE) header.from=sundancedecor.com";
  expect(authenticatedVendor("Service <service@sundancedecor.com>", auth)).toBe("sundancedecor.com");
  expect(authenticatedVendor("service@sundancedecor.com <other@example.com>", auth)).toBe("");
  expect(authenticatedVendor("service@sundancedecor.com", auth.replace("pass", "fail"))).toBe("");
});
it("uses only the shutters on an Onyx order with a matching purchase order", () => {
  const item = sale();
  item.headerProducts[0].name = item.products[0].name = "Shutters";
  const proof = orderReceipt([item], { ...notice, subject: "Online Order# 52611281708", domain: "onyxshutters.com",
    text: "Order No.: 52611281708 PO No.: 805-ABC Thank you for your order." });
  expect(proof?.products.map(p => p.name)).toEqual(["shutters"]);
});
it("accepts an aligned Google-verified forwarded copy and ignores a different original sender", () => {
  const auth = "mx.google.com; arc=pass (i=2 spf=pass spfdomain=normanusa.com dmarc=pass fromdomain=normanusa.com); dmarc=fail header.from=normanusa.com";
  expect(authenticatedVendor("orders@normanusa.com",auth)).toBe("normanusa.com");
  expect(authenticatedVendor("orders@normanusa.com",auth.replace("fromdomain=normanusa.com","fromdomain=other.com"))).toBe("");
});
it("never treats the Sundance lead-time footer as a shutter line", () => {
  const item = sale();
  item.headerProducts[0].name = item.products[0].name = "Shutters";
  const text = notice.text + " **SHUTTERS ARE AT LEAST 6 WEEK LEAD TIME**";
  expect(orderReceipt([item],{...notice,text})?.products.map(p=>p.name)).toEqual(["roman shades"]);
  expect(orderReceipt([item],{...notice,text,productText:"PO 805-ABC Roller Shades"})?.products.map(p=>p.name)).toEqual(["roller shades"]);
});
it("uses an authenticated Norman WO and exact PO only for a sole signed type", () => {
  const item = sale();
  const subject = "Online Order Confirmation: R00743 | WO# 8880996498 | PO#: 805-ABC";
  const order = {...notice,subject,text:subject + " Phone 805-123-4567",domain:"normanusa.com",orderNumber:"8880996498"};
  expect(orderReceipt([item],order)).toBeUndefined();
  item.products.length = item.headerProducts.length = 1;
  expect(orderReceipt([item],order)?.products[0].name).toBe("drapery");
});
