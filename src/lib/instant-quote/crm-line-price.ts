import { CrmAuthError } from "@/lib/crm/auth";
import { priceQuote, QuoteError, type QuoteLine } from "./engine";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type InstantLinePriceBody = {
  lineItemId: string;
  variant: string;
  margin: number | null;
  line: Record<string, unknown>;
  expectedRevision: number | null;
  requestId: string;
  save: boolean;
};

/** Strict body parser for POST /api/crm/sales-quotes/[id]/instant-price. */
export function parseInstantLinePriceBody(value: unknown): InstantLinePriceBody {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CrmAuthError(400, "A line to price is required.");
  const body = value as Record<string, unknown>;
  const allowed = ["lineItemId", "variant", "margin", "line", "expectedRevision", "requestId", "save"];
  if (Object.keys(body).some((key) => !allowed.includes(key))) throw new CrmAuthError(400, "Unexpected instant price fields.");
  for (const key of ["lineItemId", "requestId"]) {
    if (typeof body[key] !== "string" || !UUID.test(body[key] as string)) throw new CrmAuthError(400, `${key} is invalid.`);
  }
  if (typeof body.variant !== "string" || !body.variant.trim() || body.variant.length > 80) throw new CrmAuthError(400, "Choose a line design.");
  if (body.margin != null && (typeof body.margin !== "number" || !Number.isFinite(body.margin))) throw new CrmAuthError(400, "Margin is invalid.");
  if (!body.line || typeof body.line !== "object" || Array.isArray(body.line)) throw new CrmAuthError(400, "The line's product and size are required.");
  if (body.expectedRevision != null && (typeof body.expectedRevision !== "number" || !Number.isSafeInteger(body.expectedRevision) || body.expectedRevision < 0)) throw new CrmAuthError(400, "Quote revision is invalid.");
  if (body.save != null && typeof body.save !== "boolean") throw new CrmAuthError(400, "save must be true or false.");
  return {
    lineItemId: body.lineItemId as string,
    variant: body.variant.trim(),
    margin: (body.margin as number | null | undefined) ?? null,
    line: body.line as Record<string, unknown>,
    expectedRevision: (body.expectedRevision as number | null | undefined) ?? null,
    requestId: body.requestId as string,
    save: body.save !== false,
  };
}

export type InstantLinePrice = {
  /** Price handed to the CRM's own line-price save. */
  saveUnitPrice: number;
  /** What the customer pays per window once the CRM has added its own charges. */
  customerUnitPrice: string;
  lineTotal: string;
  description: string;
  audit: string[];
  flags: string[];
  policyVersion: string;
};

/**
 * Price one official quote line with the 805 instant engine.
 *
 * The CRM's line-price save treats the saved number as merchandise for blinds and shades and adds the
 * $25 installation and $14 shipping per unit itself, so those lines save the engine's merchandise price.
 * Shutters get no CRM charge, so they save the engine's unit price, which already carries their $14 per line.
 * The quantity always comes from the saved quote line, never from the caller.
 */
export function instantLinePrice(input: { margin: number | null; line: Record<string, unknown>; quantity: number }): InstantLinePrice {
  const line = { ...input.line, qty: input.quantity } as unknown as QuoteLine;
  const maker = line.kind === "norman_shade" ? "norman" : (line as { maker?: string }).maker;
  if (maker === "polar") {
    throw new CrmAuthError(422, "Polar freight is shared across the whole order, so Polar lines are not priced one line at a time.");
  }
  let priced;
  try {
    priced = priceQuote({ ...(input.margin == null ? {} : { margin: input.margin }), lines: [line] });
  } catch (error) {
    if (error instanceof QuoteError) throw new CrmAuthError(422, `${error.code}: ${error.message}`);
    throw error;
  }
  const result = priced.lines[0];
  const isShutter = line.kind === "shutter";
  const save = isShutter ? result.unitPrice : result.merchandiseUnit;
  if (save == null) throw new CrmAuthError(422, "The engine returned no price for this line.");
  return {
    saveUnitPrice: Number(save),
    customerUnitPrice: result.unitPrice,
    lineTotal: result.lineTotal,
    description: result.description,
    audit: result.audit,
    flags: result.flags,
    policyVersion: priced.policyVersion,
  };
}
