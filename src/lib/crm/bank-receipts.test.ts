import { afterEach, expect, it, vi } from "vitest";
import { bankMail, findOpenSale, processBankReceipts, start } from "./bank-receipts";
import { getBrokeredGmailAccessToken } from "./installation-invoices";
import { gmailFetch } from "./peer-payment-emails";
import { sendOwnerFailure } from "./stripe-failure-alert";
import { loadCrmDashboardData } from "./backend";
import { buildOperationsItems, type OperationsItem } from "./operations-overview";
import { insertReceivedPayment } from "./received-payment";

vi.mock("./installation-invoices",()=>({getBrokeredGmailAccessToken:vi.fn()}));
vi.mock("./peer-payment-emails",async importOriginal=>({
  ...await importOriginal<typeof import("./peer-payment-emails")>(), gmailFetch:vi.fn()
}));
vi.mock("./backend",()=>({loadCrmDashboardData:vi.fn()}));
vi.mock("./operations-overview",()=>({buildOperationsItems:vi.fn()}));
vi.mock("./received-payment",()=>({insertReceivedPayment:vi.fn()}));
vi.mock("./stripe-failure-alert",()=>({sendOwnerFailure:vi.fn()}));
afterEach(()=>{vi.useRealTimers();vi.unstubAllEnvs();vi.clearAllMocks();});
function mail(subject:string,body="Zelle",mercury=false) {
  vi.setSystemTime(start+10000);
  const sender=mercury?"hello@mercury.com":"bank@firstib.com";
  return {id:"message",internalDate:String(start+10),payload:{
    headers:[{name:"From",value:"Bank <"+sender+">"},{name:"Subject",value:subject},
      {name:"Authentication-Results",value:"mx.google.com; dkim=pass header.i=@"+(mercury?"mg.mercury.com":"firstib.com")}],
    body:{data:Buffer.from(body).toString("base64url")}}};
}
const sale=(deposit:number,balance:number)=>({sold:true,source:{signedAt:new Date(start-1000).toISOString(),
  quote:{id:"q",job_id:"j"},customerName:"Sample Taylor",total:2000,depositOutstanding:deposit,balanceOutstanding:balance}} as unknown as OperationsItem);
it("matches the sole exact open deposit or balance without a payer name",()=>{
  const r=bankMail(mail("You've received $1,000.00 with Zelle"))!;
  expect(r).toMatchObject({kind:"zelle",cents:100000});
  expect(findOpenSale(r,[sale(1000,2000)])?.deposit).toBe(true);
  expect(findOpenSale(r,[sale(0,1000)])?.deposit).toBe(false);
  expect(findOpenSale(r,[sale(0,1000),sale(1000,2000)])).toBeNull();
  expect(findOpenSale(r,[sale(0,1000.01)])).toBeNull();
  expect(findOpenSale({...r,kind:"check",payer:"Other"},[sale(0,1000)])).toBeNull();
  expect(findOpenSale({...r,kind:"check",payer:"Taylor"},[sale(0,1000)])?.deposit).toBe(false);
});
it("does not credit unsigned, pending, conflicting, outgoing or unauthenticated notices",()=>{
  for(const subject of ["You sent $1,000.00","You received $1,000.00 pending","Payment request received $1,000.00",
    "You received $1,000.00 and $20.00","Zelle registration confirmed"]){
    expect(bankMail(mail(subject))?.kind).not.toBe("zelle");
  }
  const forged=mail("You received $1,000.00");
  forged.payload.headers[2].value="mx.google.com; dkim=fail header.i=@firstib.com";
  expect(bankMail(forged)).toBeNull();
  const r=bankMail(mail("You received $1,000.00"))!;
  expect(findOpenSale({...r,at:start-2000},[sale(0,1000)])).toBeNull();
});
it("distinguishes endorsement issues and historical notices from new check denials",()=>{
  expect(bankMail(mail("Action needed on your check deposit","Missing endorsement",true))?.kind).toBe("review");
  const m=mail("Your check didn't go through","Check deposit for $791.00.",true);
  expect(bankMail(m)?.kind).toBe("denied");
  expect(bankMail({...m,internalDate:String(start-1)})).toBeNull();
});
function fixture(checks:unknown[]=[]){
  vi.stubEnv("VERCEL_ENV","production");
  vi.mocked(getBrokeredGmailAccessToken).mockResolvedValue("fixture");
  const ids=new Set<string>();
  const db={from:(table:string)=>{
    const q:any={select:()=>q,gte:()=>q,eq:(_:string,id:string)=>{q.id=id;return q;},in:()=>q,order:()=>({data:checks}),update:()=>{q.linking=true;return q;},
      maybeSingle:()=>({data:ids.has(q.id)?{id:q.id}:null}),then:(resolve:any)=>resolve({data:q.linking?[{id:"linked"}]:[]}),
      insert:({id}:{id:string})=>{expect(table).toBe("crm_activity_events");ids.add(id);return {error:null};}};
    return q;
  }};
  return db as never;
}
it.each([true,false])("processes one signed bank message twice without repeating a text or posting twice (denied=%s)",async denied=>{
  const db=fixture();
  const m=denied?mail("Your check was denied","Check deposit for $1,000.00.",true):mail("You received $1,000.00");
  vi.mocked(gmailFetch).mockResolvedValueOnce({messages:[{id:m.id}]}).mockResolvedValueOnce(m)
    .mockResolvedValueOnce({messages:[{id:m.id}]}).mockResolvedValueOnce(m);
  vi.mocked(loadCrmDashboardData).mockResolvedValue({} as never);
  vi.mocked(buildOperationsItems).mockReturnValue([sale(1000,2000)]);
  await processBankReceipts(db);await processBankReceipts(db);
  expect(sendOwnerFailure).toHaveBeenCalledTimes(denied?1:0);
  expect(insertReceivedPayment).toHaveBeenCalledTimes(denied?0:1);
  if(!denied)expect(insertReceivedPayment).toHaveBeenCalledWith(db,expect.objectContaining({
    amount:1000,quote_id:"q",payment_type:"zelle",payment_label:"Deposit payment"
  }),expect.any(String),expect.any(String),{total:2000,expectedBalance:2000});
});
it("links an incoming pending Mercury check once, excludes unrelated credits and skips a second receipt",async()=>{
  const credit={amount:"1000.00",created_at:new Date(start+200).toISOString(),mercury_transaction_id:"check",
    raw:{bankDescription:"Check Deposit From TAYLOR"}};
  const db=fixture([credit,{...credit,mercury_transaction_id:"ach",raw:{bankDescription:"ACH Transfer"}}]);
  vi.mocked(gmailFetch).mockResolvedValue({messages:[]});
  vi.mocked(loadCrmDashboardData).mockResolvedValue({} as never);
  vi.mocked(buildOperationsItems).mockReturnValue([sale(0,1000)]);
  await processBankReceipts(db);await processBankReceipts(db);
  expect(insertReceivedPayment).toHaveBeenCalledTimes(1);
  expect(insertReceivedPayment).toHaveBeenCalledWith(db,expect.objectContaining({
    payment_type:"check",payment_label:"Balance payment",external_id:"check",amount:1000
  }),expect.any(String),expect.any(String),{total:2000,expectedBalance:1000});
  expect(sendOwnerFailure).not.toHaveBeenCalled();
});
