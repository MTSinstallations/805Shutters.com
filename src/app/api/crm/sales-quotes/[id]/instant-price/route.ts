import { NextRequest, NextResponse } from "next/server";
import { CrmAuthError, crmAuthErrorResponse, requireSalesQuoteInstantPriceActor } from "@/lib/crm/auth";
import { QUOTER_INSTANT_PRICE_LINE_COLUMNS } from "@/lib/crm/quoter-service-auth";
import { instantLinePrice, parseInstantLinePriceBody } from "@/lib/instant-quote/crm-line-price";

export const runtime = "nodejs";

/**
 * Price one line of an official 805 quote with the instant engine (grid x dealer factor x margin) and save
 * it through the same line-price save the quote builder already uses. Nothing about the quote, its contract
 * or its artwork changes: only the number comes from the engine instead of being typed.
 *
 * `save: false` returns the price without touching the quote.
 *
 * A staff CRM session still calls this the same way. The Quoter service token is also accepted,
 * and it can only read this quote's line and save that instant price for its staff actor.
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, user } = await requireSalesQuoteInstantPriceActor(request);
    const body = parseInstantLinePriceBody(await request.json().catch(() => {
      throw new CrmAuthError(400, "A valid JSON request object is required.");
    }));
    const { id } = await context.params;
    const { data: line, error: lineError } = await supabase
      .from("sales_quote_line_items")
      .select(QUOTER_INSTANT_PRICE_LINE_COLUMNS)
      .eq("id", body.lineItemId)
      .eq("quote_id", id)
      .maybeSingle();
    if (lineError) throw new CrmAuthError(503, "The quote line could not be read.");
    if (!line || line.archived_at) throw new CrmAuthError(404, "Line item not found on this quote.");
    const quantity = Number(line.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) throw new CrmAuthError(409, "The quote line has no valid quantity.");

    const price = instantLinePrice({ margin: body.margin, line: body.line, quantity });
    if (!body.save) return NextResponse.json({ saved: false, price });

    const { data, error } = await supabase.rpc("set_sales_quote_line_price", {
      p_quote_id: id, p_line_item_id: body.lineItemId, p_variant: body.variant,
      p_unit_price: price.saveUnitPrice, p_actor_id: user.id,
      p_expected_revision: body.expectedRevision, p_request_id: body.requestId,
    });
    if (error) throw new CrmAuthError(409, error.message);
    return NextResponse.json({ saved: true, price, quote: data });
  } catch (error) {
    return crmAuthErrorResponse(error);
  }
}
