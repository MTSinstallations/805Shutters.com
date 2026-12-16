import { businessDate } from "./business-date";
import type { CrmCalendarEvent } from "./types";

export type CalendarMonthCloseRate = {
  /** Pacific calendar month, YYYY-MM. */
  month: string;
  /** Customers with a counted appointment in the month who bought. */
  sold: number;
  /** Customers with a counted appointment in the month. */
  total: number;
  /** Whole-number percentage, or null when no customer counts yet. */
  rate: number | null;
};

export type CalendarCloseRates = {
  /** Current closing rate per Pacific month. */
  months: Record<string, CalendarMonthCloseRate>;
  /**
   * Closing rate shown on each sold appointment, by event id: the month's rate
   * as of that sale. It keeps moving with later appointments until the next
   * sale (or today), then stays put.
   */
  cards: Record<string, number>;
};

type CloseRateEvent = Pick<
  CrmCalendarEvent,
  "id" | "job_id" | "event_type" | "status" | "start_at" | "customer_name" | "customer_email" | "customer_phone" | "quoteStatus"
>;

/** The Pacific month an appointment belongs to, or null for an unreadable date. */
export function calendarEventMonth(event: Pick<CrmCalendarEvent, "start_at">): string | null {
  const date = businessDate(event.start_at);
  return date ? date.slice(0, 7) : null;
}

/**
 * Whether an appointment is part of the monthly closing rate. Only sales
 * appointments count; canceled ones never do. An appointment that has not
 * started yet is not a lost sale, so it waits until it starts unless the
 * customer has already bought.
 */
export function calendarEventCountsTowardCloseRate(event: CloseRateEvent, now: Date = new Date()): boolean {
  if (event.event_type !== "sales_consult" || event.status === "canceled") return false;
  if (!calendarEventMonth(event)) return false;
  if (event.quoteStatus === "sold") return true;
  return Date.parse(event.start_at) <= now.getTime();
}

function customerKeys(event: CloseRateEvent): string[] {
  const keys: string[] = [];
  if (event.job_id) keys.push(`job:${event.job_id}`);
  const name = (event.customer_name || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (name) {
    const email = (event.customer_email || "").trim().toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) keys.push(`name-email:${name}:${email}`);
    const digits = (event.customer_phone || "").replace(/\D/g, "");
    // Never merge on phone alone: household and business numbers are shared.
    if (digits.length >= 10) keys.push(`name-phone:${name}:${digits.slice(-10)}`);
  }
  return keys.length ? keys : [`event:${event.id}`];
}

/**
 * Closing rate per Pacific month: customers who bought divided by customers
 * seen. A customer counts once per month however many appointments they had,
 * at their first appointment of the month.
 *
 * Each sold customer's card carries the running rate from their appointment up
 * to the next sold customer's appointment (or now): with one sale in the first
 * four customers the card reads 25%, and keeps reading 25% after a later sale,
 * whose own card shows the new, higher rate.
 */
export function calendarMonthCloseRates(events: CloseRateEvent[], now: Date = new Date()): CalendarCloseRates {
  const byMonth = new Map<string, CloseRateEvent[]>();
  for (const event of events) {
    if (!calendarEventCountsTowardCloseRate(event, now)) continue;
    const month = calendarEventMonth(event)!;
    byMonth.set(month, [...(byMonth.get(month) || []), event]);
  }

  const rates: CalendarCloseRates = { months: {}, cards: {} };
  for (const [month, monthEvents] of byMonth) {
    // Group appointments that share any identity key into one customer.
    const parent = new Map<string, string>();
    const find = (key: string): string => {
      let root = key;
      while (parent.get(root) !== root) root = parent.get(root)!;
      parent.set(key, root);
      return root;
    };
    for (const event of monthEvents) {
      const keys = customerKeys(event);
      for (const key of keys) if (!parent.has(key)) parent.set(key, key);
      for (const key of keys.slice(1)) parent.set(find(key), find(keys[0]));
    }

    const customers = new Map<string, { sold: boolean; eventIds: string[] }>();
    const ordered = [...monthEvents].sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at) || a.id.localeCompare(b.id));
    for (const event of ordered) {
      const key = find(customerKeys(event)[0]);
      const customer = customers.get(key) || { sold: false, eventIds: [] };
      customer.sold = customer.sold || event.quoteStatus === "sold";
      customer.eventIds.push(event.id);
      customers.set(key, customer);
    }

    // Map keeps customers in order of their first appointment of the month.
    const sequence = [...customers.values()];
    const total = sequence.length;
    const sold = sequence.filter((customer) => customer.sold).length;
    rates.months[month] = { month, sold, total, rate: total ? Math.round((sold / total) * 100) : null };

    let soldSoFar = 0;
    sequence.forEach((customer, index) => {
      if (!customer.sold) return;
      soldSoFar += 1;
      const nextSale = sequence.findIndex((later, laterIndex) => laterIndex > index && later.sold);
      const seen = nextSale === -1 ? total : nextSale;
      const rate = Math.round((soldSoFar / seen) * 100);
      for (const id of customer.eventIds) rates.cards[id] = rate;
    });
  }
  return rates;
}

/** The marker text for one appointment card; only sold appointments carry one. */
export function calendarEventCloseRateLabel(
  event: Pick<CrmCalendarEvent, "id">,
  rates: CalendarCloseRates | null | undefined
): string | null {
  const rate = rates?.cards?.[event.id];
  return rate == null ? null : `${rate}%`;
}
