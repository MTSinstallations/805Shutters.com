import type { SupabaseClient } from "@supabase/supabase-js";
import { loadCompleteCrmTable } from "./pagination";

export type ProcessingDeposit = {
  quoteId: string | null;
  entryId: string | null;
  jobId: string;
  initiatedAt: number;
};

// The request status comes from the verified Checkout session and intent.
// Only expose an exact CRM target and submission time to the dashboard.
export async function processingDeposits(db: SupabaseClient): Promise<ProcessingDeposit[]> {
  if (process.env.STRIPE_ENV !== "live" || process.env.VERCEL_ENV !== "production") return [];
  const account = process.env.STRIPE_ACCOUNT_ID;
  if (!account) throw new Error("Stripe account unavailable.");
  const filters = [{column:"account_id",value:account},{column:"livemode",value:"true"},{column:"status",value:"processing"}];
  const requests = await loadCompleteCrmTable(db,"crm_stripe_requests","created_at",
    "id,quote_id,bookkeeping_entry_id,job_id,payment_intent_id","id",[...filters,{column:"purpose",value:"deposit"}]);
  if (requests.error) throw new Error("Stripe deposit requests unavailable.");
  if (!requests.data?.length) return [];
  const payments = await loadCompleteCrmTable(db,"crm_stripe_objects","occurred_at",
    "id,details","id",[...filters,{column:"kind",value:"payment"}]);
  if (payments.error) throw new Error("Stripe deposit evidence unavailable.");
  const pending = new Map(payments.data?.map(row => [row.id,row.details as Record<string,unknown> | null]));
  return requests.data.flatMap(row => {
    const details = pending.get(row.payment_intent_id);
    if (!details || details.request_id !== row.id || !row.job_id || !!row.quote_id === !!row.bookkeeping_entry_id) return [];
    const initiatedAt = Number(details.submitted_at) * 1000;
    if (!Number.isFinite(initiatedAt) || initiatedAt <= 0) return [];
    return [{quoteId:row.quote_id as string|null,entryId:row.bookkeeping_entry_id as string|null,
      jobId:String(row.job_id),initiatedAt}];
  });
}
