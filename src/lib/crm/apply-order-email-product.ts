import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CrmAuthError } from './auth';
import { objectMeta } from './measure-needed-state';
import { buildOperationsItems, productCompletionSourceLinks, type OperationsItem, type ProductProgress } from './operations-overview';
import { allocatedOrderCost, orderCostKey, productOrderCosts } from './product-order-cost';
import { saveProductOrderCost } from './save-product-order-cost';
import type { CrmDashboardData, CrmOrderCogsEmail } from './types';
import { normalizedProductLabel } from './product-workflow-groups';
import { getProduct } from '@/lib/quote/catalog';

// Imported sales can group two suppliers under the same product label. An
// unlabelled workflow group is not evidence that one supplier covers them all.
function quoteManufacturers(item: OperationsItem): Set<string> {
  const quote = objectMeta(item.source.quote);
  const lines = Array.isArray(quote.lineItems) ? quote.lineItems : [];
  const manufacturers = new Set<string>();
  for (const value of lines) {
    const line = objectMeta(value);
    if (objectMeta(line.meta).deleted_at) continue;
    const designs = Array.isArray(line.designs) ? line.designs.map(objectMeta) : [];
    const selected = designs.find(design => design.id === line.selected_design_id);
    if (!selected) continue;
    const breakdown = objectMeta(selected.price_breakdown);
    const options = objectMeta(breakdown.optionsJson);
    const details = Array.isArray(breakdown.details) ? breakdown.details.map(objectMeta) : [];
    const explicit = [options.catalog_manufacturer, ...details.filter(detail => /^(supplier|manufacturer)$/i.test(String(detail.label))).map(detail => detail.value)]
      .filter((value): value is string => typeof value === 'string' && Boolean(value.trim()));
    // Legacy product_id can be Norman even when the imported supplier is Onyx.
    const values = explicit.length ? explicit : [typeof selected.product_id === 'string' ? getProduct(selected.product_id)?.manufacturer : undefined];
    for (const manufacturer of values) if (manufacturer) manufacturers.add(normalizedProductLabel(manufacturer));
  }
  return manufacturers;
}

/** Never infer an allocation across a mixed-product order from the invoice total. */
export function selectOrderEmailProduct(items: OperationsItem[], email: CrmOrderCogsEmail, manufacturer: string | null | undefined) {
  const matches = items.filter(item => {
    if (!item.sold || item.archived) return false;
    const { row, quote, job } = item.source;
    const quoteId = quote?.id || row?.quoteId;
    const jobId = job?.id || row?.jobId || quote?.job_id;
    if (email.matched_quote_id && email.matched_quote_id !== quoteId) return false;
    if (email.matched_job_id && email.matched_job_id !== jobId) return false;
    if (email.matched_bookkeeping_entry_id && email.matched_bookkeeping_entry_id !== row?.costRecordId && email.matched_bookkeeping_entry_id !== row?.id) return false;
    return Boolean(email.matched_quote_id || email.matched_bookkeeping_entry_id || email.matched_job_id);
  });
  if (matches.length !== 1) throw new CrmAuthError(409, 'Order email needs one exact active sale before COGS can be applied.');
  const item = matches[0];
  const products = item.products.filter(product => !product.manufacturer || normalizedProductLabel(product.manufacturer) === normalizedProductLabel(manufacturer || ''));
  const simple = (product: ProductProgress) => (!product.records.some(record => record.productType) || product.records.every(record => record.id.startsWith("whole-job-") && record.productType)) && !/[,/&+]|\band\b/i.test(product.name);
  const reference = email.extracted_order_number?.trim().toLowerCase();
  const recorded = products.filter(product => {
    const cost = productOrderCosts(costParent(item).meta)[orderCostKey(product.records)];
    return Boolean(reference && cost?.reference.trim().toLowerCase() === reference);
  });
  if (recorded.length > 1) throw new CrmAuthError(409, 'The order is allocated across multiple product groups; review its line items.');
  let product: ProductProgress | undefined = recorded[0];
  if (!product && manufacturer === 'Onyx') {
    const shutters = products.filter(p => simple(p) && /\bshutters?\b/i.test(p.name));
    if (shutters.length === 1) product = shutters[0];
  } else if (!product && products.length === 1 && simple(products[0])) {
    product = products[0];
  }
  if (!product) throw new CrmAuthError(409, 'Allocate this invoice to its product in Job status; the email does not identify one unambiguous product group.');
  if (!product.manufacturer && !recorded.length) {
    const suppliers = quoteManufacturers(item);
    if (suppliers.size > 1 || (suppliers.size === 1 && !suppliers.has(normalizedProductLabel(manufacturer || '')))) {
      throw new CrmAuthError(409, 'The contract supplier does not identify one matching product group. Allocate this invoice in Job status.');
    }
  }
  // A generated job product must not hide multiple product types in the signed contract.
  if (product.records.some(r => r.id.startsWith('job-product-') && !r.productType) && item.headerProducts.length > 1) {
    throw new CrmAuthError(409, 'The signed contract contains multiple products. Allocate the invoice in Job status.');
  }
  const confirmed = objectMeta(email.raw?.orderReceipt).products;
  if (Array.isArray(confirmed) && (confirmed.length !== 1 ||
      objectMeta(confirmed[0]).name !== normalizedProductLabel(product.name))) {
    throw new CrmAuthError(409, 'Invoice allocation and the confirmed product differ. Review in Job status.');
  }
  return { item, product };
}

function costParent(item: OperationsItem) {
  const { row, quote, job } = item.source;
  if (row?.costRecordId) return { meta: row.costMeta, updatedAt: row.costRecordUpdatedAt };
  if (quote) return { meta: quote.meta, updatedAt: quote.updated_at };
  if (row) return { meta: row.costMeta, updatedAt: row.costRecordUpdatedAt };
  return { meta: job?.meta, updatedAt: job?.updated_at };
}

export function orderEmailRequestId(mailbox: string, vendor: string, reference: string, saleId: string) {
  const hex = createHash('sha256').update(JSON.stringify([mailbox.toLowerCase(), vendor.toLowerCase(), reference.toLowerCase(), saleId])).digest('hex');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-8${hex.slice(17,20)}-${hex.slice(20,32)}`;
}

export async function applyOrderEmailProduct(
  db: SupabaseClient, email: CrmOrderCogsEmail, manufacturer: string | null | undefined,
  actor: { email: string; userId?: string },
  loadDashboard?: () => Promise<CrmDashboardData>,
) {
  // Use the same source and grouping rules as the visible Job status screen.
  const load = loadDashboard || (async () => (await import('./backend')).loadCrmDashboardData(db));
  const before = selectOrderEmailProduct(buildOperationsItems(await load()), email, manufacturer);
  const parent = costParent(before.item);
  const amount = Number(email.extracted_order_amount);
  const reference = email.extracted_order_number?.trim();
  if (!manufacturer || !reference || !Number.isFinite(amount) || amount <= 0 || !parent.updatedAt) throw new CrmAuthError(409, 'A verified vendor, order number, amount, and current sale are required.');
  const key = orderCostKey(before.product.records);
  const costs = productOrderCosts(parent.meta);
  const previous = costs[key];
  const sameInvoice = previous && previous.reference.toLowerCase() === reference.toLowerCase() && Math.abs(previous.amount - amount) < .005;
  if (previous && !sameInvoice) throw new CrmAuthError(409, 'This product already has another invoice or amount. Review it before adding or replacing COGS.');
  if (previous && !previous.emailId) throw new CrmAuthError(409, 'This order already has a manual product cost. Reconcile its invoice in Job status.');
  if (!previous && Object.entries(costs).some(([otherKey, cost]) => otherKey !== key && (cost.emailId === email.id || cost.reference.toLowerCase() === reference.toLowerCase()))) {
    throw new CrmAuthError(409, 'This invoice is already allocated to another product. Review the remaining allocation.');
  }
  const meta = objectMeta(parent.meta);
  const included = Boolean(email.applied_at || objectMeta(email.raw).duplicateApplied ||
    (Array.isArray(meta.orderCogsMessageIds) && meta.orderCogsMessageIds.includes(email.gmail_message_id)) ||
    (Array.isArray(meta.orderCogsOrderRefs) && meta.orderCogsOrderRefs.includes(reference)));
  // Historical aggregate costs have no invoice identity. They may already contain
  // this emailed invoice, so unattended intake cannot safely add or allocate it.
  if (!previous && !included && Number(before.item.source.cogs || 0) - allocatedOrderCost(parent.meta) > .005) {
    throw new CrmAuthError(409, 'Existing unassigned COGS may already include this invoice. Reconcile the existing cost in Job status before automatic intake.');
  }
  await saveProductOrderCost(db, {
    step: 'ordered', records: before.product.records.map(record => ({ ...record })),
    ...productCompletionSourceLinks(before.item, before.product),
    costEntryId: before.item.source.row?.costRecordId,
    invoice: { amount, reference, emailId: previous?.emailId || email.id, includedInCogs: included,
      expectedUpdatedAt: parent.updatedAt,
      requestId: previous?.requestId || orderEmailRequestId(email.mailbox_email, manufacturer, reference, before.item.source.id) },
  }, actor);
  const after = selectOrderEmailProduct(buildOperationsItems(await load()), email, manufacturer);
  const saved = productOrderCosts(costParent(after.item).meta)[key];
  if (!after.product.ordered || !saved || Math.abs(saved.amount - amount) > .005 || saved.reference !== reference) {
    throw new CrmAuthError(502, 'Invoice saved, but COGS and the Ordered check could not both be verified. It will be retried.');
  }
  return { addedCogs: previous || included ? 0 : amount, totalCogs: after.item.source.cogs || 0 };
}
