import { expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { alertFailedStripePayment } from "./stripe-failure-alert";
import type { RequestRow } from "./stripe-collection";
import { OWNER_ALERT_FROM_PHONE, OWNER_PHONE } from "@/lib/notify/owner-alert-routing";

vi.mock("./owner-payment-alert", () => ({ ownerPaymentAlertGate: () => ({ok:true,to:"+18052985555"}) }));
const request = {id:"r",job_id:"job",quote_id:"q",account_id:"acct",livemode:true,purpose:"deposit",
  amount_cents:1000,status:"processing",payment_intent_id:"pi"} as RequestRow;
const intent = {id:"pi",amount:1000,currency:"usd",livemode:true,metadata:{crm_request_id:"r"},status:"requires_payment_method"};
const event = {id:"e",created:Date.now()/1000,livemode:true,type:"payment_intent.payment_failed",data:{object:intent}};

it.each(["deposit","balance"])("claims one owner-only failure text per %s intent across retries", async purpose => {
  const ids = new Set<string>();
  const insert = vi.fn(async ({id}) => {
    if (ids.has(id)) return {error:{code:"23505"}};
    ids.add(id);
    return {error:null};
  });
  const update = vi.fn(() => ({eq:async () => ({error:null})}));
  const db = {from:(table:string) => {expect(table).toBe("crm_activity_events");return {insert,update};}} as unknown as SupabaseClient;
  const send = vi.fn().mockResolvedValue({sent:true,sid:"mock"});
  const notify = (id:string) => alertFailedStripePayment(db,"acct",{...event,id},intent,{...request,purpose},send);
  expect(await Promise.all([notify("e"),notify("retry")])).toEqual(["accepted","duplicate"]);
  expect(send).toHaveBeenCalledTimes(1);
  expect(OWNER_ALERT_FROM_PHONE).toBe("+18057931853");
  expect(OWNER_PHONE).toBe("+18052985555");
  expect(send).toHaveBeenCalledWith({ownerAlert:true,body:"Payment failed",to:OWNER_PHONE,timeoutMs:10000});
  expect(update).toHaveBeenCalledWith({metadata:expect.objectContaining({sms:"accepted"})});
});

it("ignores stale, cross-account, recovered, mismatched, paid and test failures",async () => {
  const db = {} as SupabaseClient;
  const send = vi.fn();
  for (const change of [{status:"succeeded"},{status:"processing"},{amount:1001},{livemode:false},{id:"other"},{metadata:{}}])
    expect(await alertFailedStripePayment(db,"acct",event,{...intent,...change},request,send)).toBe("ignored");
  for (const change of [{account:"other"},{created:1},{livemode:false},{type:"payment_intent.created"}])
    expect(await alertFailedStripePayment(db,"acct",{...event,...change},intent,request,send)).toBe("ignored");
  expect(await alertFailedStripePayment(db,"acct",event,intent,{...request,status:"paid"},send)).toBe("ignored");
  expect(send).not.toHaveBeenCalled();
});
