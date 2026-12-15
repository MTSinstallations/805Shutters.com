import { afterEach, expect, it, vi } from "vitest";
import { loadCompleteCrmTable } from "./pagination";
import { processingDeposits } from "./stripe-processing";
import type { SupabaseClient } from "@supabase/supabase-js";
vi.mock("./pagination", () => ({loadCompleteCrmTable:vi.fn()}));
afterEach(() => vi.unstubAllEnvs());
it("requires matching production request, payment, and submission time", async () => {
  const db = {} as SupabaseClient;
  vi.stubEnv("VERCEL_ENV","production");
  vi.stubEnv("STRIPE_ENV","live");
  vi.stubEnv("STRIPE_ACCOUNT_ID","acct_fixture");
  const request = {job_id:"job",quote_id:"q",bookkeeping_entry_id:null,id:"r",payment_intent_id:"pi"};
  const read = vi.mocked(loadCompleteCrmTable);
  read.mockResolvedValueOnce({data:[request,{...request,id:"wrong"},{...request,payment_intent_id:"unknown"}],error:null})
    .mockResolvedValueOnce({data:[{id:"pi",details:{request_id:"r",submitted_at:10}},
      {id:"unknown",details:{request_id:"r"}}],error:null});
  expect(await processingDeposits(db)).toEqual([{jobId:"job",quoteId:"q",entryId:null,initiatedAt:10000}]);
  expect(read.mock.calls[0][5]).toContainEqual({column:"purpose",value:"deposit"});
  for (const call of read.mock.calls) expect(call[5]).toEqual(expect.arrayContaining([
    {column:"account_id",value:"acct_fixture"},{column:"livemode",value:"true"},{column:"status",value:"processing"}
  ]));
});
