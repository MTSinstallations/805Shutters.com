import type { SupabaseClient } from "@supabase/supabase-js";
import { losAngelesDateString } from "@/lib/booking/availability";
import { loadClosedSalesReport } from "./closed-sales-report";
import { monthlyGrossSales } from "./monthly-sales";
import type { CrmClosedSalesReport } from "./types";

export function soldQuoteSalesTotals(report: CrmClosedSalesReport, quoteId: string) {
  const sale = report.weeks.flatMap(week => week.sales).find(item => item.quoteId === quoteId);
  if (!sale) throw new Error("New contract is not yet in the verified sales ledger");

  // A delayed retry still reports the totals reached by this sale, not sales
  // signed afterward or the next week's/month's totals. The new sale is already
  // in the deduplicated CRM ledger; never add its amount a second time.
  const cutoff = new Date(sale.signedAt).getTime();
  const throughSale = {
    ...report,
    weeks: report.weeks.map(week => {
      const sales = week.sales.filter(item => new Date(item.signedAt).getTime() <= cutoff);
      return { ...week, sales, totalCents: sales.reduce((sum, item) => sum + item.amountCents, 0) };
    }),
  };
  const week = throughSale.weeks.find(item => item.sales.some(item => item.id === sale.id))!;
  const month = monthlyGrossSales(throughSale, losAngelesDateString(new Date(sale.signedAt)))[0];
  if (month?.grossCents == null) throw new Error("Sale month is outside the CRM reporting period");
  return { weeklyCents: week.totalCents, monthlyCents: month.grossCents };
}

/** Share one reporting snapshot between the text and image formats. */
export async function loadSoldQuoteSalesTotals(supabase: SupabaseClient, quoteId: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  try {
    const totals = soldQuoteSalesTotals(await loadClosedSalesReport(supabase, new Date(), controller.signal), quoteId);
    const money = (cents: number) => new Intl.NumberFormat("en-US", {
      style: "currency", currency: "USD",
    }).format(cents / 100);
    return { week: money(totals.weeklyCents), month: money(totals.monthlyCents) };
  } finally {
    clearTimeout(timeout);
  }
}
