import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { exactCents } from "@/lib/finance/mercury";
import { loadCrmDashboardData } from "./backend";
import { buildOperationsItems, type OperationsItem } from "./operations-overview";
import { insertReceivedPayment } from "./received-payment";
import { getBrokeredGmailAccessToken } from "./installation-invoices";
import { classifyBankCredit } from "./mercury-credit-matching";
import { gmailFetch, headerValue, collectText, type PeerPaymentGmailMessage } from "./peer-payment-emails";
import { sendOwnerFailure } from "./stripe-failure-alert";

// Keep existing historical exceptions and manual payment decisions untouched.
export const start = Date.parse("2026-12-15T03:00:00Z");
const day = (at:number) => new Intl.DateTimeFormat("en-CA", {timeZone:"America/Los_Angeles",
  year:"numeric",month:"2-digit",day:"2-digit"}).format(at);

type Receipt = {kind:"check"|"zelle"|"denied"|"review"; id:string; cents:number; at:number; payer?:string};

function stableId(value:string) {
  const h = createHash("sha256").update("805-bank:"+value).digest("hex");
  return [h.slice(0,8),h.slice(8,12),"5"+h.slice(13,16),"a"+h.slice(17,20),h.slice(20,32)].join("-");
}

export function bankMail(m:PeerPaymentGmailMessage):Receipt|null {
  const from = headerValue(m,"from").toLowerCase();
  const sender = from.match(/<([^<>\s]+)>$/)?.[1] || from;
  const isZelle = sender==="bank@firstib.com";
  if (!isZelle && sender!=="hello@mercury.com") return null;
  const auth = headerValue(m,"authentication-results");
  if (!/^mx\.google\.com\s*;/i.test(auth) || !auth.split(";").some(v=>{
    const domain = v.match(/header\.(?:i|d)=@?([^\s;]+)/i)?.[1]?.toLowerCase();
    return /\bdkim=pass\b/i.test(v) && (isZelle ? domain==="firstib.com" :
      domain==="mg.mercury.com" || domain==="mercury.com");
  })) return null;
  const at=Number(m.internalDate);
  if(!m.id || !Number.isFinite(at) || at<start || at>Date.now()+300000) return null;
  const subject=headerValue(m,"subject");
  const body=collectText(m.payload).join(" ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi," ")
    .replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&rsquo;|&#39;|’/gi,"'");
  const text=(subject+" "+body).replace(/\s+/g," ").trim();
  if (/^(?:fwd?|re):/i.test(subject)) return null;
  const amounts=[...text.matchAll(/\$\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)(?![\d,]|\.\d)/g)]
    .map(m=>exactCents(m[1].replace(/,/g,"")));
  const cents=amounts[0];
  const only=cents && cents>0 && amounts.every(n=>n===cents) ? cents : 0;
  if (isZelle) {
    if (!/\bzelle\b/i.test(text) || /\byou (?:sent|paid)\b|\byour payment to\b|\bpayment sent to\b/i.test(text)) return null;
    const received=/\b(?:you(?:'ve| have)? received|sent you|(?:payment|money|transfer) received|has been deposited (?:in|into) your account)\b/i;
    if(!received.test(subject) && !/\b(?:zelle|payment|money|transfer)\b/i.test(subject)) return null;
    if(!amounts.length && !received.test(subject)) return null;
    const hold=/\b(?:pending|declined|canceled|cancelled|failed|reversed|returned|request(?:ed)?|scheduled|not received|unable to|enroll to receive)\b/i;
    // Require explicit incoming wording and exactly one monetary value.
    const kind=only && (received.test(subject) || (/\bzelle\b/i.test(subject) && /\byou(?:'ve| have)? received\s+\$/i.test(body))) && !hold.test(text) ? "zelle" : "review";
    return {kind,id:m.id,cents:only,at};
  }
  if(!/\bcheck(?: deposit)?\b/i.test(subject))return null;
  const denied=/\b(?:denied|declined|rejected|returned|reversed|failed|didn['’]t go through|could not be processed)\b/i.test(subject);
  if(!denied && !/action (?:needed|required)|missing endorsement/i.test(subject))return null;
  return {kind:denied?"denied":"review",id:m.id,cents:only,at};
}

// Only the current unpaid installment on a signed active sale is eligible.
// A check must also agree with the payer on Mercury's deposit record.
export function findOpenSale(receipt:Receipt,items:OperationsItem[]) {
  if(!receipt.cents || !["zelle","check"].includes(receipt.kind))return null;
  const matches=items.flatMap(item=>{
    const s=item.source, q=s.quote;
    if (!item.sold || item.archived || item.paid || !q?.job_id || !s.signedAt || !s.total ||
      !(Date.parse(s.signedAt)<=receipt.at) || q.meta?.is_test || s.job?.meta?.is_test ||
      /\b(test|dummy|fake|codex|placeholder)\b/i.test(s.customerName) ||
      ["lost","canceled","cancelled","archived"].includes(s.job?.status||"") ||
      s.depositOutstanding==null || s.balanceOutstanding==null) return [];
    const deposit=s.depositOutstanding>0.005;
    if (exactCents(deposit?s.depositOutstanding:s.balanceOutstanding)!==receipt.cents)return [];
    return [{s,quote:q,deposit}];
  });
  if(matches.length!==1)return null;
  const {s,quote,deposit}=matches[0];
  if(receipt.kind==="check"){
    const tokens=(name:string)=>name.toLowerCase().split(/[^a-z]+/).filter(v=>v.length>=3);
    const names=tokens(s.customerName);
    if(!tokens(receipt.payer||"").some(t=>names.includes(t)))return null;
  }
  return {quoteId:quote.id,jobId:quote.job_id,deposit,total:s.total!,expectedBalance:s.balanceOutstanding!};
}

async function record(db:SupabaseClient,r:Receipt) {
  const id=stableId((r.kind==="check"?"mercury:":"mail:")+r.id);
  const metadata={source:r.kind,receipt:r.id,cents:r.cents,received:day(r.at)};
  const prior=await db.from("crm_activity_events").select("id").eq("id",id).maybeSingle();
  if(prior.error)throw new Error("Receipt history unavailable.");
  if(prior.data)return;
  const claim=async(action:string,detail:Record<string,unknown>={})=>{
    const res=await db.from("crm_activity_events").insert({
      id,entity_type:"system",actor_email:"805-bank-intake",action,metadata:{...metadata,...detail}
    });
    if(res.error?.code==="23505")return false;
    if(res.error)throw new Error("Bank intake audit unavailable.");
    return true;
  };
  if(r.kind==="denied"){
    if(await claim("mercury.check_denied"))await sendOwnerFailure(db,id,metadata);
    return;
  }
  if(r.kind==="review"){await claim("bank_receipt.needs_review");return;}
  const paymentId=stableId("payment:"+r.kind+":"+r.id);
  const history=await db.from("crm_quote_bookkeeping_payments")
    .select("id,quote_id,paid_at,payment_type,external_source,external_id").eq("amount",r.cents/100);
  if(history.error)throw new Error("Receipt history unavailable.");
  const existing=history.data.find(p=>p.id===paymentId);
  if(existing && (existing.payment_type!==r.kind || existing.external_id!==r.id)){
    throw new Error("Bank receipt identity conflict.");
  }
  let quoteId=existing?.quote_id;
  if(!existing){
    // Never treat a duplicate notice or an already keyed check as the next installment.
    const duplicate=history.data.some(p=>p.payment_type===r.kind &&
      (p.external_id===r.id || p.paid_at===day(r.at) ||
       (r.kind==="check" && Math.abs(Date.parse(p.paid_at)-r.at)<30*86400000)));
    if(duplicate){await claim("bank_receipt.needs_review",{reason:"possible_duplicate"});return;}
    const data=await loadCrmDashboardData(db,{activeOnly:true});
    const match=findOpenSale(r,buildOperationsItems(data));
    if(!match || data.processingDeposits?.some(p=>p.quoteId===match.quoteId) ||
      data.sourceHealth?.some(h=>h.source==="processing deposits"&&h.state!=="complete")){
      await claim("bank_receipt.needs_review",{reason:"no_unique_open_target"});return;
    }
    quoteId=match.quoteId;
    await insertReceivedPayment(db,{
      job_id:match.jobId,quote_id:quoteId,source:"crm_quote",paid_at:day(r.at),payment_type:r.kind,
      payment_label:match.deposit?"Deposit payment":"Balance payment",amount:r.cents/100,notes:null,
      external_source:r.kind==="check"?"mercury_check":"zelle_email",external_id:r.id,
      meta:r.kind==="check"?{mercury_transaction_id:r.id}:{gmail_message_id:r.id,bank:"firstib"},
    },paymentId,"Could not save bank receipt.",{total:match.total,expectedBalance:match.expectedBalance});
  }
  if(r.kind==="check"){
    const linked=await db.from("crm_bank_credits").update({match_status:"matched",matched_quote_id:quoteId,
      matched_payment_id:paymentId,matched_at:new Date().toISOString()})
      .eq("mercury_transaction_id",r.id).eq("match_status","unmatched").select("id");
    if(linked.error || !linked.data?.length)throw new Error("Review check link.");
  }
  await claim("bank_receipt.recorded",{quoteId,paymentId});
}

async function readBankMail(db:SupabaseClient){
  const token=await getBrokeredGmailAccessToken("805@805shutters.com");
  if(!token)throw new Error("805 bank inbox unavailable.");
  const q="newer_than:3d {from:bank@firstib.com from:hello@mercury.com} {zelle check}";
  const list=await gmailFetch<{messages?:Array<{id:string}>}>(token,
    "messages?"+new URLSearchParams({q,maxResults:"100"}));
  let errors=0;
  for(const message of (list.messages||[]).reverse()){
    try{
      const mail=await gmailFetch<PeerPaymentGmailMessage>(token,"messages/"+encodeURIComponent(message.id)+"?format=full");
      const receipt=bankMail(mail);
      if(receipt)await record(db,receipt);
    }catch{errors++;}
  }
  if(errors)throw new Error("Bank email intake needs review.");
}

async function readChecks(db:SupabaseClient){
  const since=new Date(Math.max(start,Date.now()-7*86400000)).toISOString();
  const rows=await db.from("crm_bank_credits").select("mercury_transaction_id,amount,status,created_at,raw")
    .gte("created_at",since).eq("match_status","unmatched").in("status",["pending","sent","posted","completed"])
    .order("created_at");
  if(rows.error)throw new Error("Check evidence unavailable.");
  let errors=0;
  for(const row of rows.data){
    const check=classifyBankCredit(row.raw?.bankDescription);
    const cents=exactCents(row.amount);
    if(check.kind!=="check_deposit" || !check.payer || !cents || cents<1 || !row.mercury_transaction_id)continue;
    try{await record(db,{kind:"check",id:row.mercury_transaction_id,cents,at:Date.parse(row.created_at),payer:check.payer});}
    catch{errors++;}
  }
  if(errors)throw new Error("Check intake needs review.");
}

// The existing ten-minute service cron supplies the authenticated 805 client.
// No money movement, customer messaging, mailbox edits or historical backfill.
export async function processBankReceipts(db:SupabaseClient){
  if(process.env.VERCEL_ENV!=="production")return;
  let failed=false;
  for(const read of [readChecks,readBankMail]){
    try{await read(db);}catch{failed=true;}
  }
  if(failed)throw new Error("805 bank intake needs review.");
}
