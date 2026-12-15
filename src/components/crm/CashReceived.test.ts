// @vitest-environment happy-dom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { JobTrackingWorkspace } from "./JobTrackingWorkspace";
import { buildJobTrackingView, type JobTrackingViewItem } from "@/lib/crm/job-tracking-view";
vi.mock("@/lib/crm/job-tracking-view",async importOriginal=>({
  ...await importOriginal<typeof import("@/lib/crm/job-tracking-view")>(),
  buildJobTrackingView:vi.fn(), filterJobTrackingView:(v:unknown)=>v, focusJobTrackingView:(v:unknown)=>v
}));
it.each([[150,"deposit"],[0,"balance"],[0,"paid"]] as const)("reviews cash on the customer file before recording %s %s",async (deposit,purpose)=>{
  vi.stubGlobal("React",React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const item = {id:"job:1",customerName:"Sample",project:"Shutters",job:{id:"j"},quote:{id:"q"},isSale:true,
    balanceOutstanding:purpose==="paid"?0:300,depositOutstanding:deposit,squareBalanceOutstanding:0,
    total:300,stageId:"scheduled",progress:{installation:"unverified",blockers:[],conflicts:[],identity:{quoteId:"q"}},contracts:[],
    installEmails:[],pendingQuotes:[],orderEmails:[],depositReceived:0,depositRequired:150,cogs:null,
  } as unknown as JobTrackingViewItem;
  vi.mocked(buildJobTrackingView).mockReturnValue([item]);
  const onSave=vi.fn(async()=>true),onSendSquare=vi.fn();
  const div=document.createElement("div");
  document.body.append(div);
  const root=createRoot(div);
  try {
    await act(()=>root.render(React.createElement(JobTrackingWorkspace,{focusedItemId:item.id,
      jobs:[],quotes:[],rows:[],files:[],orderCogsEmails:[],installationInvoiceEmails:[],busy:false,onSave,
      onStage:vi.fn(),onSendSquare,onOpenCustomer:vi.fn(),onPullInstallInvoices:vi.fn()})));
    const button=[...div.querySelectorAll("button")].find(b=>b.textContent==="Cash received")!;
    expect(button.disabled).toBe(purpose==="paid");
    if(purpose==="paid")return;
    await act(()=>button.click());
    expect(onSave).not.toHaveBeenCalled();
    const form=document.querySelector("form")!;
    const values=new FormData(form);
    expect(values.get("payment_type")).toBe("cash");
    expect(values.get("payment_label")).toBe(purpose);
    expect(Number(values.get("amount"))).toBe(deposit||300);
    await act(()=>{form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(item,expect.objectContaining({quote:expect.objectContaining({
      payment_type:"cash",payment_amount:deposit||300,payment_request_id:expect.any(String),payment_expected_balance:300
    })}));
    expect(onSendSquare).not.toHaveBeenCalled();
  } finally {
    await act(()=>root.unmount());
    div.remove();
    vi.unstubAllGlobals();
  }
});
