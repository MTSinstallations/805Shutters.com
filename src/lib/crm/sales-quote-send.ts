import { assertContractArtworkReady } from './contract-artwork-readiness';
import { selectedDeliveryQuoteIds, selectDeliveryQuotes } from "./quote-delivery-selection";
import { incompleteQuoteLineIds } from "@/lib/quote/quote-completeness";
import { authoritativeDesignPriceIssue } from "@mts/lib/quotePricingDisplay";
import { isQuotePriceLocked } from "@mts/lib/quotePriceLock";
import { assertCurrentNormanLegacyPricing, type NormanQuotePricingState } from "./sales-quote-norman-price";
import { assertLegacyLotusDeliveryAllowed } from "./lotus-legacy-delivery";
import { storedCustomerCharges } from "@/lib/quote/customer-charges";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { SupabaseClient } from "@supabase/supabase-js";
import { CrmAuthError } from "@/lib/crm/auth";
import { markMeasureNotNeededForJob, requestMeasureNeededForJob } from "@/lib/crm/measure-needed";
import { ensureTechnicalMeasureForm } from "@/lib/crm/technical-measures";
import { requiresTechnicalMeasure } from "@/lib/crm/technical-measure-requirement";
import {
  getMeasureNeededMeta,
  isTechnicalMeasureDecision,
  MEASURE_NEEDED_META_KEY,
  type TechnicalMeasureDecision,
} from "@/lib/crm/measure-needed-state";
import { sendQuotePaymentLinkToCustomer, sendQuoteToCustomer } from "@/lib/crm/public-quote";
import { ensureSoldQuoteInstallerDelivery } from "@/lib/crm/sold-installer-delivery";
import { advanceQuoteStatus } from "@/lib/crm/quote-builder";
import { saveQuoteDesignRecord } from "@/lib/crm/quote-design-writes";
import { recordCrmActivity } from "@/lib/crm/backend";
import {
  isServerMarkedV2SalesQuote,
  assertHistoricalSalesQuoteMutationAllowed,
  isNativeV2SalesQuote,
  guardV2SalesQuoteBeforeLegacySend,
} from "@/lib/crm/sales-quote-v2-send-guard";
import {
  prepareV2CustomerSendPayloadFromDatabase,
  type PreparedV2CustomerQuote,
  V2SendPreparationError,
} from "@/lib/crm/sales-quote-v2-send";
import { loadHistoricalSalesQuoteMirrorPricing } from "@/lib/crm/historical-sales-quote-pricing";
import { legacyShareTokenPatch } from "@/lib/crm/legacy-share-token";
import {
  build805SoldQuoteSmsMessageForRecipient, soldDepositAmount,
} from "@mts/lib/quoteSoldNotification";
import { sendSoldQuoteSmsNotifications } from "@/lib/crm/sold-quote-notifications";
import { getQuoteDesignDetails } from "@mts/lib/quoteDesignDetails";
import { isInvisibleTiltPanelSelectionMissing } from "@mts/lib/shutterOptionSurcharges";
import type { SalesQuote, SalesQuoteDesign } from "@mts/types/quote";

import { getQuoteType } from "@mts/lib/quoteType";

type CrmSupabaseClient = SupabaseClient;
type AnyRow = Record<string, any>;
type CrmActor = { email: string; userId?: string };

export type SendSalesQuoteOptions = {
  selectedQuoteIds?: string[];
  selectedQuoteRevisions?: Record<string, number>;
  multipleQuotesApproved?: boolean;
  expectedRevision?: number;
  idempotencyKey?: string;
  deliveryMode?: "resend";
  previousDeliveryKey?: string;
  channels?: { email?: boolean; sms?: boolean };
  emails?: string[];
  phone?: string | null;
  note?: string | null;
  emailType?: "quote_only" | "sold_contract";
  bypassHours?: boolean;
  measureDecision?: TechnicalMeasureDecision;
  sendAsIs?: boolean;
};

export type SalesQuoteCustomerWorkflow = "v1" | "v2";

/**
 * Customer-facing quotes and contracts are intentionally routed through the
 * historical V1 records. Keep the V2 implementation and stored data intact,
 * but do not select it based on quote_v2_backend: historical restores also
 * carry that marker. Native V2 creation receipts are checked separately before
 * any historical mutation; a V1 route choice is not permission to mirror V2.
 */
export function resolveSalesQuoteCustomerWorkflow(
  _quote: AnyRow,
): SalesQuoteCustomerWorkflow {
  return "v1";
}

export async function markSalesQuoteSold(
  supabase: CrmSupabaseClient,
  salesQuoteId: string,
  actor: CrmActor,
  options: { measureDecision?: unknown; expectedRevision?: number; acknowledgedTotal?: number } = {},
) {
  const measureDecision = requireTechnicalMeasureDecision(options.measureDecision);
  const original = await loadSalesQuote(supabase, salesQuoteId);
  const native = await isNativeV2SalesQuote(supabase, original);
  let crmQuoteId: string;
  let soldSource: AnyRow;
  if (native) {
    const { markNativeSalesQuoteSold } = await import("./native-quote-delivery");
    crmQuoteId = await markNativeSalesQuoteSold(supabase, original, actor, {
      measureDecision, expectedRevision: options.expectedRevision, acknowledgedTotal: options.acknowledgedTotal,
      idempotencyKey: `staff-sold:${salesQuoteId}:${options.expectedRevision}`,
    });
    soldSource = withTechnicalMeasureDecision(await loadSalesQuote(supabase, salesQuoteId), measureDecision, actor, "in_home_sold");
  } else {
    await assertHistoricalSalesQuoteMutationAllowed(supabase, original);
    await assertLegacyLotusDeliveryAllowed(supabase, original);
    if (resolveSalesQuoteCustomerWorkflow(original) === "v2") await guardV2SalesQuoteBeforeLegacySend(supabase, original);
    const signedAt = original.signed_at || new Date().toISOString();
    const { error } = await supabase.from("sales_quotes").update({ status: "sold", signed_at: signedAt }).eq("id", salesQuoteId);
    if (error) throw new CrmAuthError(502, "The contract could not be marked sold.");
    soldSource = withTechnicalMeasureDecision({ ...original, status: "sold", signed_at: signedAt }, measureDecision, actor, "in_home_sold");
    crmQuoteId = await mirrorSalesQuoteForCustomerSend(supabase, soldSource);
  }
  // Defer delivery until the technical-measure decision is persisted below;
  // otherwise the same sold action could send once without the final handoff
  // package and again after that package is prepared.
  const crmQuote = await advanceQuoteStatus(
    supabase,
    crmQuoteId,
    "sold",
    actor,
    { deferInstallerDelivery: true },
  );
  await syncTechnicalMeasureDecisionForSoldCrmQuote(supabase, crmQuote, actor, measureDecision, "in_home_sold");
  if (typeof crmQuote.job_id === "string") {
    const { data: measuredJob, error: measuredJobError } = await supabase
      .from("crm_jobs")
      .select("meta")
      .eq("id", crmQuote.job_id)
      .maybeSingle();
    if (measuredJobError) throw new CrmAuthError(502, "The sold job could not be checked for a technical measure.");
    if (requiresTechnicalMeasure(measuredJob)) {
      await ensureTechnicalMeasureForm(supabase, { jobId: crmQuote.job_id, quoteId: crmQuote.id }, actor);
    }
  }
  const installerForm = await ensureSoldQuoteInstallerDelivery(supabase, crmQuote);

  const contractUrl = soldSource.share_token
    ? `https://805shutters.com/quote/${encodeURIComponent(String(soldSource.share_token))}`
    : null;
  const notifications = await sendSoldQuoteSmsNotifications(supabase, {
    quoteId: crmQuote.id,
    source: "in_home_sold",
    receipt: {
      name: soldSource.customer_name || "Unknown customer", reference: crmQuote.quote_number,
      total: Number(soldSource.total_amount), deposit: soldDepositAmount({
        deposit_paid: soldSource.deposit_paid, total_amount: soldSource.total_amount,
      }),
      customerPhone: soldSource.customer_phone, customerAddress: soldSource.customer_address,
    },
    buildMessage: (recipient, isPrimary) =>
      build805SoldQuoteSmsMessageForRecipient(recipient, {
        account_id: soldSource.account_id,
        customer_name: soldSource.customer_name,
        customer_phone: soldSource.customer_phone,
        customer_address: soldSource.customer_address,
        total_amount: soldSource.total_amount,
        deposit_paid: soldSource.deposit_paid,
        share_token: soldSource.share_token,
        technical_measure: measureDecision,
      }, contractUrl, null, isPrimary),
  });

  return { salesQuote: soldSource, crmQuote, notifications, installerForm };
}

const IMPORT_SOURCE = "mts_805_bookkeeping";
const DEFAULT_805_ACCOUNT_ID = "72ccf12a-11c0-4261-8ad0-31af8ad0bbfb";
function requireTechnicalMeasureDecision(_value: unknown): TechnicalMeasureDecision {
  return "not_needed";
}

function technicalMeasureDecisionFromSource(quote: AnyRow): TechnicalMeasureDecision | null {
  const direct = quote.technical_measure_decision;
  if (isTechnicalMeasureDecision(direct)) return direct;
  const status = getMeasureNeededMeta(quote.meta).status;
  return isTechnicalMeasureDecision(status) ? status : null;
}

function withTechnicalMeasureDecision(
  quote: AnyRow,
  decision: TechnicalMeasureDecision,
  actor: CrmActor,
  source: string
): AnyRow {
  return {
    ...quote,
    technical_measure_decision: decision,
    technical_measure_actor: actor.email,
    technical_measure_source: source,
  };
}

function quoteMeasureMeta(quote: AnyRow): Record<string, unknown> {
  const current = quote.meta && typeof quote.meta === "object" && !Array.isArray(quote.meta)
    ? (quote.meta as Record<string, unknown>)
    : {};
  const decision = technicalMeasureDecisionFromSource(quote);
  if (!decision) return current;
  const existing = getMeasureNeededMeta(current);
  return {
    ...current,
    [MEASURE_NEEDED_META_KEY]: {
      ...existing,
      status: decision,
      requested_at: existing.requested_at || new Date().toISOString(),
      requested_by: existing.requested_by || quote.technical_measure_actor || "automation:sales_quote_send",
      request_source: existing.request_source || quote.technical_measure_source || "sales_quote_send",
      measured_at: null,
      measured_by: null,
    },
  };
}

async function syncTechnicalMeasureDecisionForSoldCrmQuote(
  supabase: CrmSupabaseClient,
  crmQuote: AnyRow,
  actor: CrmActor,
  decision: TechnicalMeasureDecision,
  source: string
) {
  const jobId = typeof crmQuote.job_id === "string" ? crmQuote.job_id : null;
  if (!jobId) return;
  if (decision === "needed") {
    await requestMeasureNeededForJob(supabase, jobId, actor, source);
  } else {
    await markMeasureNotNeededForJob(supabase, jobId, actor, source);
  }
}

export async function sendSalesQuoteToCustomer(
  supabase: CrmSupabaseClient,
  salesQuoteId: string,
  actor: CrmActor,
  options: SendSalesQuoteOptions = {},
) {
  const quote = await loadSalesQuote(supabase, salesQuoteId);
  if (await isNativeV2SalesQuote(supabase, quote)) {
    const { sendNativeSalesQuote } = await import("./native-quote-delivery");
    return sendNativeSalesQuote(supabase, quote, actor, options);
  }
  const selectedIds = selectedDeliveryQuoteIds(salesQuoteId, options);
  const groupQuotes = selectDeliveryQuotes(quote, selectedIds.length > 1 ? await loadSalesQuoteGroupForCustomerMirror(supabase, quote) : [], selectedIds);
  for (const groupQuote of groupQuotes) {
    await assertHistoricalSalesQuoteMutationAllowed(supabase, groupQuote);
  }
  for (const groupQuote of groupQuotes) {
    await assertLegacyLotusDeliveryAllowed(supabase, groupQuote);
  }
  if (
    options.sendAsIs !== undefined &&
    typeof options.sendAsIs !== "boolean"
  ) {
    throw new CrmAuthError(400, "Send as is must be a boolean choice.");
  }
  const sendAsIs = options.sendAsIs === true;
  const customerWorkflow = resolveSalesQuoteCustomerWorkflow(quote);
  let preparedV2: PreparedV2CustomerQuote | null = null;
  if (customerWorkflow === "v2" && isServerMarkedV2SalesQuote(quote)) {
    try {
      preparedV2 = await prepareV2CustomerSendPayloadFromDatabase(supabase, quote, {
        sendAsIs,
      });
    } catch (error) {
      if (error instanceof V2SendPreparationError) {
        throw new CrmAuthError(409, `V2 send blocked: ${error.message}`);
      }
      throw error;
    }
  }
  const requestedEmails = uniqueEmails(options.emails);
  const requestedPhone = textOrNull(options.phone);
  const contactPatch: AnyRow = {};

  if (requestedEmails.length) contactPatch.customer_email = requestedEmails[0];
  if (requestedPhone) contactPatch.customer_phone = requestedPhone;

  const quoteForSend = { ...quote, ...contactPatch };
  const measureDecision = options.measureDecision && isTechnicalMeasureDecision(options.measureDecision)
    ? options.measureDecision
    : null;
  const quoteForMirror = measureDecision
    ? withTechnicalMeasureDecision(quoteForSend, measureDecision, actor, "contract_send")
    : quoteForSend;
  if (Object.keys(contactPatch).length) {
    const { error } = await supabase.from("sales_quotes").update(contactPatch).eq("id", salesQuoteId);
    if (error) throw new CrmAuthError(502, "Customer contact could not be saved before sending.");
  }

  const mirroredIds = new Map<string, string>();
  const crmQuoteId = preparedV2
    ? await mirrorSalesQuoteV2ForCustomerSend(supabase, quoteForMirror, preparedV2)
    : await mirrorSalesQuoteGroupForCustomerSend(supabase, quoteForMirror, groupQuotes, mirroredIds);
  const result = await sendQuoteToCustomer(supabase, crmQuoteId, actor, {
    email: options.channels?.email,
    sms: options.channels?.sms,
    emailRecipients: requestedEmails,
    phone: requestedPhone,
    note: options.note,
    measureDecision,
    selectedQuoteIds: groupQuotes.length > 1 ? [...mirroredIds.values()] : [crmQuoteId],
    multipleQuotesApproved: options.multipleQuotesApproved,
  });

  for (const member of groupQuotes) await markSalesQuoteSent(supabase, String(member.id), member, options, result);
  await persistSalesQuotePublicLink(supabase, salesQuoteId, result.url);
  if (sendAsIs && preparedV2) {
    await recordCrmActivity(supabase, actor, {
      entityType: "quote",
      entityId: crmQuoteId,
      action: "quote_v2.send_as_is",
      metadata: {
        sourceSalesQuoteId: salesQuoteId,
        quoteRevision: quote.quote_v2_revision,
        catalogVersion: quote.quote_v2_catalog_version,
        savedCustomerTotal: preparedV2.total,
      },
    });
  }
  return result;
}

/** Prepare the same customer contract used by link signing; never dispatch a message. */
export async function prepareSalesQuoteInPerson(
  supabase: CrmSupabaseClient, id: string, actor: CrmActor,
  options: Pick<SendSalesQuoteOptions, "expectedRevision" | "idempotencyKey" | "measureDecision">,
) {
  const quote = await loadSalesQuote(supabase, id);
  if (quote.deleted_at || quote.archived_at || ["archived", "lost"].includes(quote.status)) {
    throw new CrmAuthError(409, "This quote is no longer available to sign.");
  }
  if (options.measureDecision != null && !isTechnicalMeasureDecision(options.measureDecision)) {
    throw new CrmAuthError(400, "Choose whether a technical measure is needed.");
  }
  if (await isNativeV2SalesQuote(supabase, quote)) {
    const { prepareNativeInPersonQuote } = await import("./native-quote-delivery");
    return prepareNativeInPersonQuote(supabase, quote, actor, options);
  }
  const group = [quote];
  for (const member of group) {
    await assertHistoricalSalesQuoteMutationAllowed(supabase, member);
    await assertLegacyLotusDeliveryAllowed(supabase, member);
  }
  const source = options.measureDecision
    ? withTechnicalMeasureDecision(quote, options.measureDecision, actor, "in_person_signing") : quote;
  const crmId = await mirrorSalesQuoteGroupForCustomerSend(supabase, source, group);
  const { ensureShareToken, loadPublicQuoteByToken } = await import("./public-quote");
  const { token } = await ensureShareToken(supabase, crmId, actor);
  const pub = await loadPublicQuoteByToken(supabase, token);
  if (!pub || !pub.allPriced || pub.total <= 0) throw new CrmAuthError(409, "Finish pricing the contract before signing.");
  if (!pub.signed) assertContractArtworkReady(pub.lines);
  await persistSalesQuotePublicLink(supabase, id, `https://805shutters.com/quote/${encodeURIComponent(token)}`);
  return { path: `/quote/${encodeURIComponent(token)}`, signed: pub.signed };
}

export function publicQuoteTokenFromUrl(url: string): string | null {
  try {
    const match = new URL(url).pathname.match(/^\/quote\/([^/]+)\/?$/);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

async function persistSalesQuotePublicLink(
  supabase: CrmSupabaseClient,
  salesQuoteId: string,
  url: string,
) {
  const token = publicQuoteTokenFromUrl(url);
  if (!token) throw new CrmAuthError(502, "The quote was sent, but its customer link could not be saved.");
  const { error } = await supabase
    .from("sales_quotes")
    .update({ share_token: token })
    .eq("id", salesQuoteId);
  if (error) throw new CrmAuthError(502, "The quote was sent, but its customer link could not be saved.");
}

export async function restoreSalesQuoteMirrorForPublicLink(
  supabase: CrmSupabaseClient,
  salesQuoteId: string,
): Promise<string> {
  const quote = await loadSalesQuote(supabase, salesQuoteId);
  return mirrorSalesQuoteGroupForCustomerSend(supabase, quote);
}

async function mirrorSalesQuoteV2ForCustomerSend(
  supabase: CrmSupabaseClient,
  quote: AnyRow,
  prepared: PreparedV2CustomerQuote,
): Promise<string> {
  if(prepared.paymentSchedule === "in_house_three_month_v1")throw new CrmAuthError(409,"In-house payment terms require native V2 delivery. Create a native V2 draft before sending.");
  const accountId = quote.account_id || DEFAULT_805_ACCOUNT_ID;
  const importedMeta = quoteMeasureMeta(quote);
  const job = await upsertOne(supabase, "crm_jobs", {
    external_source: IMPORT_SOURCE,
    external_id: `quote:${quote.id}`,
    source: "sales_quote_v2_send",
    status: mapJobStatus(quote.status),
    priority: "normal",
    customer_name: quote.customer_name || "Unknown customer",
    phone: quote.customer_phone || "unknown",
    email: quote.customer_email || null,
    address: quote.customer_address || null,
    city: null,
    product_interest: inferQuoteProduct(
      prepared.lines.map((line) => ({ product_type: line.productType })),
    ),
    sales_owner: titleOwner(quote.sales_owner),
    next_action: nextActionForStatus(quote.status),
    next_action_due: null,
    appointment_start: quote.appointment_date || null,
    appointment_end: null,
    estimated_total: prepared.total,
    deposit_paid: money(quote.deposit_paid),
    notes: quote.installer_notes || null,
    meta: {
      ...importedMeta,
      source_sales_quote_id: quote.id,
      account_id: accountId,
      source: "sales_quote_v2_send",
      quote_v2_backend: true,
      quote_v2_revision: quote.quote_v2_revision,
      quote_v2_catalog_version: quote.quote_v2_catalog_version,
    },
  });

  const importedQuote = await upsertOne(supabase, "crm_quotes", {
    external_source: IMPORT_SOURCE,
    external_id: `quote:${quote.id}`,
    job_id: job.id,
    quote_number: quote.quote_number || null,
    status: mapQuoteStatus(quote.status),
    quote_total: prepared.total,
    materials_cost: money(quote.manufacturer_cost),
    labor_cost: 0,
    discount: 0,
    tax: 0,
    deposit_required: money(prepared.total * 0.5),
    balance_due: money(prepared.total - money(prepared.total * 0.5)),
    sold_by: titleOwner(quote.sales_owner),
    sent_at: quote.sent_at || null,
    approved_at: quote.signed_at || null,
    sold_at: quote.signed_at || null,
    ordered_at: quote.ordered_at || null,
    received_at: quote.received_at || null,
    installed_at: quote.installed_at || null,
    archived_at: quote.archived_at || null,
    manufacturer_name: quote.manufacturer_name || null,
    manufacturer_order_ref: quote.manufacturer_order_ref || null,
    customer_email: quote.customer_email || null,
    customer_phone: quote.customer_phone || null,
    customer_address: quote.customer_address || null,
    customer_signature: quote.customer_signature || null,
    customer_printed_name: quote.customer_printed_name || null,
    signed_at: quote.signed_at || null,
    ...legacyShareTokenPatch(quote.share_token),
    quote_group_id: quote.quote_group_id || null,
    quote_label: quote.quote_letter || null,
    notes: null,
    meta: {
      ...quoteMeasureMeta(quote),
      source: "sales_quote_v2_send",
      ...(getQuoteType(quote) === "commercial" ? { quote_type: "commercial" } : {}),
      source_sales_quote_id: quote.id,
      account_id: accountId,
      quote_v2_backend: true,
      quote_v2_revision: quote.quote_v2_revision,
      quote_v2_catalog_version: quote.quote_v2_catalog_version,
    },
  });

  await upsertPreparedV2QuoteStructure(
    supabase,
    importedQuote.id,
    prepared,
  );
  return importedQuote.id;
}

async function upsertPreparedV2QuoteStructure(
  supabase: CrmSupabaseClient,
  quoteId: string,
  prepared: PreparedV2CustomerQuote,
) {
  const lineIds = prepared.lines.map((line) => line.lineItemId);
  await deleteStaleQuoteLineItems(supabase, quoteId, lineIds);

  for (let index = 0; index < prepared.lines.length; index += 1) {
    const line = prepared.lines[index];
    await upsertOne(
      supabase,
      "crm_quote_line_items",
      {
        id: line.lineItemId,
        quote_id: quoteId,
        room: line.room,
        width_in: line.widthInches,
        height_in: line.heightInches,
        quantity: line.quantity,
        discount_percent: line.price.discountPercent,
        sort_order: index,
        selected_design_id: null,
        notes: line.productType,
      },
      "id",
    );
    await deleteStaleQuoteDesigns(supabase, line.lineItemId, [
      line.selectedDesignId,
    ]);
    await upsertOne(
      supabase,
      "crm_quote_designs",
      {
        id: line.selectedDesignId,
        line_item_id: line.lineItemId,
        label: line.selectedVariant,
        sort_order: 0,
        product_id: line.price.productId,
        program_id: line.price.programId,
        fabric: line.price.programName,
        surcharges: line.price.surchargeLines.map((surcharge) => ({
          id: surcharge.id,
          amount: surcharge.amount,
        })),
        motorization: [],
        unit_price: line.price.unitPrice,
        price_breakdown: line.price,
        price_status: "ok",
        priced_at: new Date().toISOString(),
        notes: null,
        details: {
          quote_v2_customer_configuration: line.configuration,
        },
      },
      "id",
    );
    const { error } = await supabase
      .from("crm_quote_line_items")
      .update({ selected_design_id: line.selectedDesignId })
      .eq("id", line.lineItemId);
    if (error) {
      throw new CrmAuthError(
        502,
        "The selected V2 customer design could not be saved.",
      );
    }
  }
}

async function loadSalesQuoteGroupForCustomerMirror(
  supabase: CrmSupabaseClient,
  activeQuote: AnyRow,
): Promise<AnyRow[]> {
  let groupQuotes: AnyRow[] = [];
  if (activeQuote.quote_group_id) {
    const { data, error } = await supabase
      .from("sales_quotes")
      .select("*")
      .eq("quote_group_id", activeQuote.quote_group_id);
    if (error) throw new CrmAuthError(502, "Quote options could not be loaded before sending.");
    groupQuotes = (data || []) as AnyRow[];
  }

  return salesQuotesToMirror(activeQuote, groupQuotes);
}

async function mirrorSalesQuoteGroupForCustomerSend(
  supabase: CrmSupabaseClient,
  activeQuote: AnyRow,
  loadedGroup?: AnyRow[],
  mirroredIds?: Map<string, string>,
): Promise<string> {
  const groupQuotes = loadedGroup ?? [activeQuote];
  const decision = technicalMeasureDecisionFromSource(activeQuote);
  const quotes = salesQuotesToMirror(activeQuote, groupQuotes).map((quote) =>
    decision
      ? {
          ...quote,
          technical_measure_decision: decision,
          technical_measure_actor: activeQuote.technical_measure_actor,
          technical_measure_source: activeQuote.technical_measure_source,
        }
      : quote
  );
  // Check every sibling before writing any customer mirror. A historical
  // option must not partially replace its group before a native sibling fails.
  for (const quote of quotes) {
    await assertHistoricalSalesQuoteMutationAllowed(supabase, quote);
  }
  let activeCrmQuoteId = "";
  for (const quote of quotes) {
    const crmQuoteId = await mirrorSalesQuoteForCustomerSend(supabase, quote);
    mirroredIds?.set(String(quote.id), crmQuoteId);
    if (quote.id === activeQuote.id) activeCrmQuoteId = crmQuoteId;
  }
  if (!activeCrmQuoteId) throw new CrmAuthError(502, "The selected quote option could not be prepared for sending.");
  return activeCrmQuoteId;
}

export function salesQuotesToMirror(activeQuote: AnyRow, groupQuotes: AnyRow[]): AnyRow[] {
  const byId = new Map<string, AnyRow>();
  for (const quote of groupQuotes) {
    if (quote?.id) byId.set(String(quote.id), quote);
  }
  byId.set(String(activeQuote.id), activeQuote);
  return [...byId.values()].sort((a, b) =>
    String(a.quote_letter || "A").localeCompare(String(b.quote_letter || "A")),
  );
}

export async function sendSalesQuotePaymentLinkToCustomer(
  supabase: CrmSupabaseClient,
  salesQuoteId: string,
  actor: CrmActor,
  options: SendSalesQuoteOptions = {},
) {
  const quote = await loadSalesQuote(supabase, salesQuoteId);
  if (await isNativeV2SalesQuote(supabase, quote)) {
    if (!quote.signed_at || !quote.quote_v2_accepted_selection) throw new CrmAuthError(409, "The customer must sign the frozen contract before a payment link is sent.");
    const { data: receipt, error } = await supabase.from("sales_quote_v2_deliveries").select("crm_quote_id").eq("quote_id", salesQuoteId).maybeSingle();
    if (error) throw new CrmAuthError(502, "Native contract could not be checked.");
    if (!receipt?.crm_quote_id || !quote.signed_at || !quote.quote_v2_accepted_selection) throw new CrmAuthError(409, "The customer must sign the frozen contract before a payment link is sent.");
    return sendQuotePaymentLinkToCustomer(supabase, receipt.crm_quote_id, actor, {
      email: options.channels?.email, sms: options.channels?.sms, emailRecipients: options.emails,
      phone: options.phone, note: options.note,
    });
  }
  await assertHistoricalSalesQuoteMutationAllowed(supabase, quote);
  if (resolveSalesQuoteCustomerWorkflow(quote) === "v2") {
    await guardV2SalesQuoteBeforeLegacySend(supabase, quote);
  }
  const requestedEmails = uniqueEmails(options.emails);
  const requestedPhone = textOrNull(options.phone);
  const contactPatch: AnyRow = {};

  if (requestedEmails.length) contactPatch.customer_email = requestedEmails[0];
  if (requestedPhone) contactPatch.customer_phone = requestedPhone;

  const quoteForSend = { ...quote, ...contactPatch };
  if (Object.keys(contactPatch).length) {
    const { error } = await supabase.from("sales_quotes").update(contactPatch).eq("id", salesQuoteId);
    if (error) throw new CrmAuthError(502, "Customer contact could not be saved before sending the payment link.");
  }

  const crmQuoteId = await mirrorSalesQuoteForCustomerSend(supabase, quoteForSend);
  return sendQuotePaymentLinkToCustomer(supabase, crmQuoteId, actor, {
    email: options.channels?.email,
    sms: options.channels?.sms,
    emailRecipients: requestedEmails,
    phone: requestedPhone,
    note: options.note,
  });
}

async function loadSalesQuote(supabase: CrmSupabaseClient, salesQuoteId: string) {
  const { data, error } = await supabase.from("sales_quotes").select("*").eq("id", salesQuoteId).maybeSingle();
  if (error) throw new CrmAuthError(502, "Quote could not be loaded.");
  if (!data) throw new CrmAuthError(404, "Quote was not found.");
  return data as AnyRow;
}

/** Materialize the existing 805 contract for the communication hub; sends nothing. */
export async function prepareSalesQuoteForCommunication(supabase: CrmSupabaseClient, id: string): Promise<string> {
  const quote = await loadSalesQuote(supabase, id);
  if (quote.account_id !== DEFAULT_805_ACCOUNT_ID || quote.status !== "sent" || quote.signed_at || quote.customer_signature) {
    throw new CrmAuthError(409, "Only unsigned sent 805 quotes can open a new conversation.");
  }
  if (await isNativeV2SalesQuote(supabase, quote)) {
    const { data: receipt, error } = await supabase.from("sales_quote_v2_deliveries").select("crm_quote_id,share_token").eq("quote_id", id).maybeSingle();
    if (error || !receipt?.crm_quote_id || receipt.share_token !== quote.share_token) throw new CrmAuthError(502, "The native customer contract receipt could not be verified.");
    const { data: contract, error: contractError } = await supabase.from("crm_quotes").select("id,share_token,meta").eq("id", receipt.crm_quote_id).maybeSingle();
    if (contractError || !contract || contract.share_token !== receipt.share_token || !contract.meta?.native_delivery_id) throw new CrmAuthError(502, "The frozen customer contract could not be verified.");
    return contract.id;
  }
  return mirrorSalesQuoteForCustomerSend(supabase, quote);
}

async function mirrorSalesQuoteForCustomerSend(supabase: CrmSupabaseClient, quote: AnyRow): Promise<string> {
  await assertHistoricalSalesQuoteMutationAllowed(supabase, quote);
  await assertLegacyLotusDeliveryAllowed(supabase, quote);
  const { data: lineItems, error: lineError } = await supabase
    .from("sales_quote_line_items")
    .select("*").is("archived_at", null)
    .eq("quote_id", quote.id)
    .order("sort_order", { ascending: true });
  if (lineError) throw new CrmAuthError(502, "Quote line items could not be loaded.");

  const lineRows = (lineItems || []) as AnyRow[];
  const lineIds = lineRows.map((item) => item.id).filter(Boolean);
  const { data: designs, error: designError } = lineIds.length
    ? await supabase.from("sales_quote_designs").select("*").in("line_item_id", lineIds)
    : { data: [], error: null };
  if (designError) throw new CrmAuthError(502, "Quote design options could not be loaded.");

  const incompleteInvisibleTiltDesign = ((designs || []) as AnyRow[]).find((design) =>
    isInvisibleTiltPanelSelectionMissing(design as SalesQuoteDesign)
  );
  if (incompleteInvisibleTiltDesign) {
    const line = lineRows.find((item) => item.id === incompleteInvisibleTiltDesign.line_item_id);
    const room = textOrNull(line?.room_name);
    throw new CrmAuthError(
      400,
      `${room ? `${room}: ` : ""}Panel configuration is required for invisible tilt pricing.`
    );
  }

  let designsByLineItemId = groupBy((designs || []) as AnyRow[], "line_item_id");
  const historicalPricing = await loadHistoricalSalesQuoteMirrorPricing(
    supabase,
    quote,
    lineRows,
    designsByLineItemId,
  );
  if (historicalPricing) {
    designsByLineItemId = historicalPricing.designsByLineItemId;
  }
  const pricing = historicalPricing ||
    calculateSalesQuoteMirrorPricing(quote, lineRows, designsByLineItemId);
  const quoteForMirror: AnyRow = { ...quote, total_amount: pricing.total };
  if (pricing.shouldSyncSourceTotal) {
    const { error } = await supabase
      .from("sales_quotes")
      .update({ total_amount: pricing.total })
      .eq("id", quote.id);
    if (error) throw new CrmAuthError(502, "Quote total could not be reconciled before sending.");
  }

  const accountId = quote.account_id || DEFAULT_805_ACCOUNT_ID;
  const importedMeta = quoteMeasureMeta(quoteForMirror);
  const job = await upsertOne(supabase, "crm_jobs", {
    external_source: IMPORT_SOURCE,
    external_id: `quote:${quote.id}`,
    source: "sales_quote_send",
    status: mapJobStatus(quote.status),
    priority: "normal",
    customer_name: quote.customer_name || "Unknown customer",
    phone: quote.customer_phone || "unknown",
    email: quote.customer_email || null,
    address: quote.customer_address || null,
    city: null,
    product_interest: inferQuoteProduct(lineRows),
    sales_owner: titleOwner(quote.sales_owner),
    next_action: nextActionForStatus(quote.status),
    next_action_due: null,
    appointment_start: quote.appointment_date || null,
    appointment_end: null,
    estimated_total: money(quoteForMirror.total_amount),
    deposit_paid: money(quote.deposit_paid),
    notes: quote.installer_notes || null,
    meta: { ...importedMeta, mts_quote_id: quote.id, account_id: accountId, source: "sales_quote_send" },
  });

  const importedQuote = await upsertOne(supabase, "crm_quotes", {
    external_source: IMPORT_SOURCE,
    external_id: `quote:${quote.id}`,
    job_id: job.id,
    quote_number: quote.quote_number || null,
    status: mapQuoteStatus(quote.status),
    quote_total: money(quoteForMirror.total_amount),
    materials_cost: money(quote.manufacturer_cost),
    labor_cost: 0,
    discount: 0,
    tax: 0,
    deposit_required: legacyContractDepositDue(quoteForMirror),
    balance_due: legacyContractBalanceDue(quoteForMirror),
    sold_by: titleOwner(quote.sales_owner),
    sent_at: quote.sent_at || null,
    approved_at: quote.signed_at || null,
    sold_at: quote.signed_at || null,
    ordered_at: quote.ordered_at || null,
    received_at: quote.received_at || null,
    installed_at: quote.installed_at || null,
    archived_at: quote.archived_at || null,
    manufacturer_name: quote.manufacturer_name || null,
    manufacturer_order_ref: quote.manufacturer_order_ref || null,
    customer_email: quote.customer_email || null,
    customer_phone: quote.customer_phone || null,
    customer_address: quote.customer_address || null,
    customer_signature: quote.customer_signature || null,
    customer_printed_name: quote.customer_printed_name || null,
    signed_at: quote.signed_at || null,
    ...legacyShareTokenPatch(quote.share_token),
    quote_group_id: quote.quote_group_id || null,
    quote_label: quote.quote_letter || null,
    notes: quote.installer_notes || null,
    meta: {
      ...buildImportedQuoteMeta(quoteForMirror, pricing.subtotal, accountId),
      ...quoteMeasureMeta(quoteForMirror),
    },
  });

  await upsertImportedQuoteStructure(supabase, importedQuote.id, lineRows, designsByLineItemId);
  return importedQuote.id;
}

/**
 * Rebuild the CRM/customer-facing mirror for an existing sales quote without
 * sending another email or SMS. Historical price-lock repair uses this after
 * restoring the legacy source rows so the customer's existing share token is
 * updated in place.
 */
export async function resyncSalesQuoteCustomerMirror(
  supabase: CrmSupabaseClient,
  salesQuoteId: string,
): Promise<string> {
  return mirrorSalesQuoteForCustomerSend(
    supabase,
    await loadSalesQuote(supabase, salesQuoteId),
  );
}

async function upsertImportedQuoteStructure(
  supabase: CrmSupabaseClient,
  quoteId: string,
  quoteLineItems: AnyRow[],
  designsByLineItemId: Map<string, AnyRow[]>,
) {
  await deleteStaleQuoteLineItems(supabase, quoteId, quoteLineItems.map((item) => item.id));
  const selectedDesignByLineId = new Map<string, string | null>();

  for (const lineItem of quoteLineItems.sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))) {
    const itemDesigns = [...(designsByLineItemId.get(lineItem.id) || [])].sort(compareLegacyDesigns);
    const selectedDesign = itemDesigns.find((design) => design.id === lineItem.selected_design_id);
    selectedDesignByLineId.set(lineItem.id, selectedDesign?.id || itemDesigns[0]?.id || null);
    await upsertOne(
      supabase,
      "crm_quote_line_items",
      {
        id: lineItem.id,
        quote_id: quoteId,
        room: lineItem.room_name || null,
        width_in: decimalMeasurement(lineItem.width_whole, lineItem.width_fraction),
        height_in: decimalMeasurement(lineItem.height_whole, lineItem.height_fraction),
        quantity: normalizeQuantity(lineItem.quantity),
        discount_percent: 0,
        sort_order: Number(lineItem.sort_order) || 0,
        selected_design_id: null,
        notes: lineItem.product_type || null,
      },
      "id",
    );

    await deleteStaleQuoteDesigns(supabase, lineItem.id, itemDesigns.map((design) => design.id));
    const usedLabels = new Set<string>();
    for (let index = 0; index < itemDesigns.length; index += 1) {
      const design = itemDesigns[index];
      const label = uniqueDesignLabel(design.variant, usedLabels, index);
      await upsertOne(
        supabase,
        "crm_quote_designs",
        {
          id: design.id,
          line_item_id: lineItem.id,
          label,
          sort_order: designSortOrder(label, index),
          product_id: mapLegacyProductId(design.product_type || lineItem.product_type),
          program_id: null,
          fabric: design.fabric || design.material || design.shade_type || design.louver_size || null,
          surcharges: [],
          motorization: legacyMotorizationSelections(design),
          unit_price: money(design.unit_price),
          price_breakdown: legacyDesignBreakdown(lineItem, design, label),
          price_status: "ok",
          priced_at: design.created_at || null,
          notes: design.notes || null,
        },
        "id",
      );
    }
  }

  for (const [lineItemId, selectedDesignId] of selectedDesignByLineId) {
    if (!selectedDesignId) continue;
    const { error } = await supabase.from("crm_quote_line_items").update({ selected_design_id: selectedDesignId }).eq("id", lineItemId);
    if (error) throw new CrmAuthError(502, "Quote design selection could not be saved.");
  }
}

export async function markSalesQuoteSent(
  supabase: CrmSupabaseClient,
  salesQuoteId: string,
  quote: AnyRow,
  options: SendSalesQuoteOptions,
  delivery: { email: { sent: boolean }; sms: { sent: boolean } },
) {
  const now = new Date().toISOString();
  const sentVia = delivery.email.sent && delivery.sms.sent ? "both" : delivery.email.sent ? "email" : delivery.sms.sent ? "sms" : null;
  if (!sentVia) return;
  const patch: AnyRow = {
    sent_at: now,
    sent_via: sentVia,
  };

  if (quote.status === "draft") patch.status = "sent";
  if (
    resolveSalesQuoteCustomerWorkflow(quote) === "v2" &&
    isServerMarkedV2SalesQuote(quote)
  ) {
    patch.quote_v2_status = "sent";
  }
  const requestedEmails = uniqueEmails(options.emails);
  const requestedPhone = textOrNull(options.phone);
  if (requestedEmails.length) patch.customer_email = requestedEmails[0];
  if (requestedPhone) patch.customer_phone = requestedPhone;

  const { error } = await supabase.from("sales_quotes").update(patch).eq("id", salesQuoteId);
  if (error) throw new CrmAuthError(502, "Quote was sent, but the sales quote status could not be updated.");
}

async function deleteStaleQuoteLineItems(supabase: CrmSupabaseClient, quoteId: string, keepIds: string[]) {
  let query = supabase.from("crm_quote_line_items").delete().eq("quote_id", quoteId);
  if (keepIds.length) query = query.not("id", "in", `(${keepIds.join(",")})`);
  const { error } = await query;
  if (error) throw new CrmAuthError(502, "Stale quote line items could not be removed.");
}

async function deleteStaleQuoteDesigns(supabase: CrmSupabaseClient, lineItemId: string, keepIds: string[]) {
  let query = supabase.from("crm_quote_designs").delete().eq("line_item_id", lineItemId);
  if (keepIds.length) query = query.not("id", "in", `(${keepIds.join(",")})`);
  const { error } = await query;
  if (error) throw new CrmAuthError(502, "Stale quote designs could not be removed.");
}

export async function upsertSalesQuoteMirrorRow(
  supabase: CrmSupabaseClient,
  table: string,
  row: AnyRow,
  onConflict = "external_source,external_id",
) {
  const write = (nextRow: Record<string, unknown>) =>
    supabase.from(table).upsert(nextRow, { onConflict }).select("*").single();

  if (table === "crm_quote_designs") {
    return saveQuoteDesignRecord<AnyRow>(
      row,
      write,
      `Failed to save ${table}`,
    );
  }

  const { data, error } = await write(row);
  if (error) throw new CrmAuthError(502, `Failed to save ${table}: ${error.message}`);
  return data as AnyRow;
}

const upsertOne = upsertSalesQuoteMirrorRow;

function uniqueEmails(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const emails: string[] = [];
  for (const value of values) {
    const email = String(value || "").trim();
    const key = email.toLowerCase();
    if (!email || seen.has(key)) continue;
    seen.add(key);
    emails.push(email);
  }
  return emails;
}

function buildImportedQuoteMeta(quote: AnyRow, legacySubtotal: number, accountId: string) {
  const adjustments = legacyQuoteAdjustments(quote.installer_notes);
  const calculatedTotal = computeLegacyTotal(legacySubtotal, adjustments);
  const sourceTotal = money(quote.total_amount);
  const sourceTotalAdjustment =
    sourceTotal > 0 && Math.abs(sourceTotal - calculatedTotal) >= 0.01
      ? money(sourceTotal - calculatedTotal)
      : 0;
  return {
    mts_quote_id: quote.id,
    ...(getQuoteType(quote) === "commercial" ? { quote_type: "commercial" } : {}),
    account_id: accountId,
    importedFrom: "MTS 805 quote send",
    legacy_quote_system: "mts_sales_quote",
    legacy_total_mode: "sum_all_design_options",
    legacy_design_subtotal: legacySubtotal,
    legacy_source_total: sourceTotal,
    legacy_source_total_adjustment: sourceTotalAdjustment,
    legacy_deposit_paid: money(quote.deposit_paid),
    legacy_balance_paid: money(quote.balance_paid),
    legacy_actual_open_balance: legacyActualOpenBalance(quote),
    legacy_contract_deposit_due: legacyContractDepositDue(quote),
    legacy_contract_balance_due: legacyContractBalanceDue(quote),
    adjustments,
  };
}

export function calculateSalesQuoteMirrorPricing(
  quote: AnyRow,
  quoteLineItems: AnyRow[],
  designsByLineItemId: Map<string, AnyRow[]>,
) {
  assertCurrentNormanLegacyPricing({
    quote,
    lines: quoteLineItems,
    designs: [...designsByLineItemId.values()].flat(),
  } as NormanQuotePricingState);
  for (const line of quoteLineItems) {
    const designs = designsByLineItemId.get(line.id) ?? [];
    const selected = designs.find(design => design.id === line.selected_design_id);
    if (quote.status === "draft" && !isQuotePriceLocked(quote as SalesQuote) && !line.archived_at) {
      const billed = selected ? [selected] : designs;
      if (!billed.length || (line.selected_design_id && !selected) || billed.some(design =>
        incompleteQuoteLineIds([{ id: line.id }], [{ ...design, line_item_id: line.id }], false).length > 0)) {
        throw new CrmAuthError(409, `${textOrNull(line.room_name) || "Quote line"}: Finish pricing by completing the selections or saving an explicit custom price before sending.`);
      }
    }
    for (const design of selected ? [selected] : designs) {
      if (design.options_json?.norman_grid_pricing !== true || design.options_json?.manual_price_override === true ||
        design.options_json?.sent_price_snapshot || design.options_json?.custom_mode === true || design.options_json?.custom_pricing_mode === true ||
        (quote.status && isQuotePriceLocked(quote as SalesQuote))) continue;
      const issue = authoritativeDesignPriceIssue(design);
      if (issue) throw new CrmAuthError(409, `${textOrNull(line.room_name) || "Norman line"}: ${issue}`);
    }
  }
  const subtotal = legacyQuoteSubtotal(quoteLineItems, designsByLineItemId);
  const adjustments = legacyQuoteAdjustments(quote.installer_notes);
  const fixedCharges = quoteLineItems.reduce((sum, line) => {
    const designs = designsByLineItemId.get(line.id) ?? [];
    const selected = designs.find(design => design.id === line.selected_design_id);
    return sum + (selected ? [selected] : designs).reduce((amount, design) =>
      amount + (storedCustomerCharges(design.options_json)?.perWindowTotal ?? 0) * normalizeQuantity(line.quantity), 0);
  }, 0);
  const calculatedTotal = computeLegacyTotal(subtotal, adjustments, fixedCharges);
  const storedTotal = money(quote.total_amount);
  // Zero is an intentional manual selling price. An editable quote
  // containing that override must not resurrect its previous nonzero total.
  // Keep historical/V2 fallback behavior unchanged.
  const hasManualZero = quote.status === "draft" && quote.quote_v2_backend !== true &&
    !isQuotePriceLocked(quote as SalesQuote) && quoteLineItems.some(line => {
      if (line.archived_at) return false;
      const designs = designsByLineItemId.get(line.id) ?? [];
      const selected = designs.find(design => design.id === line.selected_design_id);
      return (selected ? [selected] : designs).some(design =>
        design.options_json?.manual_price_override === true && !design.options_json?.sent_price_snapshot &&
        design.unit_price !== null && design.unit_price !== undefined && design.unit_price !== "" && Number(design.unit_price) === 0);
    });
  const hasLineItemTotal = quoteLineItems.length > 0 && (subtotal > 0 || hasManualZero);
  const total = hasLineItemTotal ? calculatedTotal : storedTotal;

  return {
    subtotal,
    total,
    shouldSyncSourceTotal: hasLineItemTotal && Math.abs(storedTotal - total) >= 0.01,
  };
}

function legacyContractDepositDue(quote: AnyRow) {
  return money(money(quote.total_amount) * 0.5);
}

function legacyContractBalanceDue(quote: AnyRow) {
  return money(Math.max(money(quote.total_amount) - legacyContractDepositDue(quote), 0));
}

function legacyActualOpenBalance(quote: AnyRow) {
  return money(Math.max(money(quote.total_amount) - money(quote.deposit_paid) - money(quote.balance_paid), 0));
}

function legacyQuoteAdjustments(installerNotes: unknown) {
  const controls = parseLegacyAdminControls(installerNotes);
  const extraFees = controls?.showExtras && Array.isArray(controls.extraFees)
    ? controls.extraFees
        .map((fee: AnyRow, index: number) => ({ name: String(fee?.name || `Extra fee ${index + 1}`).slice(0, 80), amount: money(fee?.amount) }))
        .filter((fee: { amount: number }) => fee.amount > 0)
    : [];
  return {
    discountPercent: controls?.showDiscount === true ? money(controls.discountPercent) : 0,
    discountFlat: 0,
    taxPercent: controls?.showTax === true ? money(controls.taxPercent) : 0,
    depositPercent: controls && Number.isFinite(Number(controls.depositPercent)) ? money(controls.depositPercent) : 50,
    fees: extraFees,
  };
}

function parseLegacyAdminControls(installerNotes: unknown): AnyRow | null {
  if (!installerNotes || typeof installerNotes !== "string") return null;
  try {
    const parsed = JSON.parse(installerNotes) as AnyRow;
    return parsed && typeof parsed === "object" ? (parsed.__adminControls as AnyRow) || null : null;
  } catch {
    return null;
  }
}

function computeLegacyTotal(subtotal: number, adjustments: AnyRow, fixedCharges = 0) {
  const fees = Array.isArray(adjustments?.fees) ? adjustments.fees.reduce((sum: number, fee: AnyRow) => sum + money(fee.amount), 0) : 0;
  const preDiscount = money(subtotal + fees);
  const discount = money(Math.max(0, preDiscount - fixedCharges) * (money(adjustments?.discountPercent) / 100) + money(adjustments?.discountFlat));
  const taxableBase = money(Math.max(preDiscount - discount, 0));
  const tax = money(taxableBase * (money(adjustments?.taxPercent) / 100));
  return money(taxableBase + tax);
}

function legacyQuoteSubtotal(quoteLineItems: AnyRow[], designsByLineItemId: Map<string, AnyRow[]>) {
  return money(
    quoteLineItems.reduce((quoteSum, lineItem) => {
      const designs = designsByLineItemId.get(lineItem.id) || [];
      const selected = designs.find((design) => design.id === lineItem.selected_design_id);
      const designTotal = (selected ? [selected] : designs).reduce((designSum, design) =>
        designSum + money(design.unit_price) * normalizeQuantity(lineItem.quantity) + normanGridOnceTotal(design), 0);
      return quoteSum + designTotal;
    }, 0),
  );
}

function normanGridOnceTotal(design: AnyRow): number {
  const options = design.options_json;
  return options?.norman_grid_pricing === true && options.manual_price_override !== true
    ? money(options.authoritative_once_total) : 0;
}

export function legacyDesignBreakdown(lineItem: AnyRow, design: AnyRow, label: string) {
  return {
    source: "mts_805_bookkeeping",
    pricingMethod: "legacy_mts_snapshot",
    ...(design.options_json?.norman_grid_pricing === true
      ? { onceTotal: normanGridOnceTotal(design) } : {}),
    legacyTotalMode: "sum_all_design_options",
    mtsLineItemId: lineItem.id,
    mtsDesignId: design.id,
    label,
    productType: design.product_type || lineItem.product_type || null,
    details: legacyDesignDetails(design),
    optionsJson: design.options_json || null,
  };
}

function legacyDesignDetails(design: AnyRow) {
  return getQuoteDesignDetails(design as SalesQuoteDesign);
}

function compareLegacyDesigns(a: AnyRow, b: AnyRow) {
  const aRank = designSortOrder(normalizeDesignLabel(a.variant), 0);
  const bRank = designSortOrder(normalizeDesignLabel(b.variant), 0);
  if (aRank !== bRank) return aRank - bRank;
  return String(a.created_at || "").localeCompare(String(b.created_at || ""));
}

function uniqueDesignLabel(rawLabel: unknown, usedLabels: Set<string>, index: number) {
  const base = normalizeDesignLabel(rawLabel) || String.fromCharCode(65 + Math.min(index, 25));
  let label = base;
  let suffix = 2;
  while (usedLabels.has(label)) {
    label = `${base}${suffix}`;
    suffix += 1;
  }
  usedLabels.add(label);
  return label;
}

function normalizeDesignLabel(rawLabel: unknown) {
  const value = String(rawLabel || "").trim().toUpperCase();
  return value || "A";
}

function designSortOrder(label: unknown, fallback: number) {
  const first = String(label || "").trim().toUpperCase().charCodeAt(0);
  if (first >= 65 && first <= 90) return first - 65;
  return fallback;
}

function mapLegacyProductId(productType: unknown) {
  const lower = String(productType || "").toLowerCase();
  if (lower.includes("roller") || lower.includes("solar") || lower.includes("blackout")) return "roller";
  if (lower.includes("roman")) return "roman";
  if (lower.includes("honeycomb") || lower.includes("cellular")) return "honeycomb";
  if (lower.includes("sheer")) return "perfectsheer";
  if (lower.includes("smart drape") || lower.includes("smartdrape")) return "smartdrape";
  if (lower.includes("vertical")) return "synchrony_vertical";
  if (lower.includes("faux")) return "faux_wood";
  if (lower.includes("wood blind")) return "wood_blinds";
  if (lower.includes("shutter")) return "norman_shutters";
  return "roller";
}

function legacyMotorizationSelections(design: AnyRow) {
  const motor = design.motor_type || stringOption(design.options_json, "motor_type");
  if (!motor) return [];
  return [{ groupId: "legacy_mts_motorization", optionId: String(motor), units: 1 }];
}

function inferQuoteProduct(items: AnyRow[]) {
  const unique = Array.from(new Set(items.map((item) => item.product_type).filter(Boolean)));
  return unique.length ? unique.join(", ").toLowerCase() : "window treatments";
}

function mapQuoteStatus(status: unknown) {
  if (status === "received") return "received";
  if (status === "archived") return "archived";
  return String(status || "draft");
}

function mapJobStatus(status: unknown) {
  if (status === "draft" || status === "sent") return "quoted";
  if (status === "sold") return "sold";
  if (status === "received") return "ordered";
  if (status === "installed") return "installed";
  if (status === "archived") return "closed";
  return String(status || "quoted");
}

function nextActionForStatus(status: unknown) {
  if (status === "sold") return "Order product";
  if (status === "ordered") return "Confirm product received";
  if (status === "received") return "Schedule installation";
  if (status === "installed") return "Review bookkeeping";
  return "Follow up";
}

function titleOwner(value: unknown) {
  const lower = String(value || "").toLowerCase();
  if (lower === "jessica") return "Jessica";
  if (lower === "mike") return "Mike";
  return "Unassigned";
}

function money(value: unknown) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0;
}

function decimalMeasurement(whole: unknown, fraction: unknown) {
  const base = Number(whole) || 0;
  const frac = fractionToDecimal(fraction);
  const total = base + frac;
  return total > 0 ? Math.round(total * 1000) / 1000 : null;
}

function fractionToDecimal(fraction: unknown) {
  const value = String(fraction || "").trim();
  if (!value || value === "0") return 0;
  if (value.includes("/")) {
    const [num, den] = value.split("/").map(Number);
    return Number.isFinite(num) && Number.isFinite(den) && den !== 0 ? num / den : 0;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeQuantity(value: unknown) {
  const parsed = Math.floor(Number(value) || 1);
  return parsed > 0 ? parsed : 1;
}

function stringOption(options: unknown, key: string) {
  if (!options || typeof options !== "object") return null;
  const value = (options as AnyRow)[key];
  return typeof value === "string" ? value : null;
}

function textOrNull(value: unknown) {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text || null;
}

function groupBy(rows: AnyRow[], key: string) {
  const map = new Map<string, AnyRow[]>();
  for (const row of rows) {
    const value = String(row[key] || "");
    if (!map.has(value)) map.set(value, []);
    map.get(value)?.push(row);
  }
  return map;
}
