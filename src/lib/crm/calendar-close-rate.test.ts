import { describe, expect, it } from "vitest";
import { calendarEventCloseRateLabel, calendarEventCountsTowardCloseRate, calendarMonthCloseRates } from "./calendar-close-rate";
import type { CrmCalendarEvent } from "./types";

const now = new Date("2026-12-16T18:00:00Z");
let next = 0;
function event(overrides: Partial<CrmCalendarEvent>): CrmCalendarEvent {
  next += 1;
  return {
    id: `event-${next}`, created_at: "", updated_at: "", job_id: `job-${next}`, title: "", event_type: "sales_consult",
    status: "scheduled", assigned_to: "Jessica", start_at: "2026-12-10T18:00:00Z", end_at: "2026-12-10T19:00:00Z",
    location: null, notes: null, customer_name: `Customer ${next}`, quoteStatus: "sent", ...overrides
  };
}

describe("calendar monthly closing rate", () => {
  it("divides customers who bought by customers seen in the month", () => {
    const rates = calendarMonthCloseRates([
      event({ quoteStatus: "sold" }), event({ quoteStatus: "sent" }), event({ quoteStatus: "unsent" }), event({ quoteStatus: null })
    ], now);
    expect(rates.months["2026-12"]).toEqual({ month: "2026-12", sold: 1, total: 4, rate: 25 });
  });

  it("counts a customer once however many appointments they had", () => {
    const rates = calendarMonthCloseRates([
      event({ job_id: "a", customer_name: "Cara Kiff", customer_email: "cara@mail.com", quoteStatus: "sent" }),
      event({ job_id: "b", customer_name: "Cara  Kiff", customer_email: "CARA@mail.com", quoteStatus: "sold", start_at: "2026-12-14T18:00:00Z" }),
      event({ job_id: "c", customer_name: "Ann Jacocks", quoteStatus: "sent" }),
      event({ job_id: "c", customer_name: "Ann Jacocks", quoteStatus: "sent", status: "rescheduled" })
    ], now);
    expect(rates.months["2026-12"]).toMatchObject({ sold: 1, total: 2, rate: 50 });
  });

  it("leaves out blocks, canceled, non-sales and not-yet-held appointments", () => {
    const upcoming = event({ start_at: "2026-12-20T18:00:00Z" });
    const rates = calendarMonthCloseRates([
      event({ quoteStatus: "sold" }), event({ event_type: "block", job_id: null }), event({ status: "canceled" }),
      event({ event_type: "measure" }), upcoming
    ], now);
    expect(rates.months["2026-12"]).toMatchObject({ sold: 1, total: 1, rate: 100 });
    expect(calendarEventCountsTowardCloseRate(upcoming, now)).toBe(false);
    expect(calendarEventCountsTowardCloseRate({ ...upcoming, quoteStatus: "sold" }, now)).toBe(true);
  });

  it("keeps each Pacific month separate", () => {
    const rates = calendarMonthCloseRates([
      event({ start_at: "2026-12-01T07:30:00Z", quoteStatus: "sold" }), // Nov 30, 11:30 PM Pacific
      event({ start_at: "2026-12-01T18:00:00Z", quoteStatus: "sent" })
    ], now);
    expect(rates.months["2026-11"]).toMatchObject({ sold: 1, total: 1, rate: 100 });
    expect(rates.months["2026-12"]).toMatchObject({ sold: 0, total: 1, rate: 0 });
  });

  it("freezes each sold card at the rate as of that sale", () => {
    const at = (day: number) => `2026-12-${String(day).padStart(2, "0")}T18:00:00Z`;
    const first = event({ start_at: at(1), quoteStatus: "sold" });
    const unsold = [2, 3, 4].map((day) => event({ start_at: at(day) }));
    // One sale in the first four customers.
    let rates = calendarMonthCloseRates([first, ...unsold], now);
    expect(calendarEventCloseRateLabel(first, rates)).toBe("25%");
    expect(calendarEventCloseRateLabel(unsold[0], rates)).toBeNull();

    // A later sale leaves the first card alone and shows the new rate itself.
    const second = event({ start_at: at(5), quoteStatus: "sold" });
    const later = event({ start_at: at(6) });
    rates = calendarMonthCloseRates([first, ...unsold, second], now);
    expect(calendarEventCloseRateLabel(first, rates)).toBe("25%");
    expect(calendarEventCloseRateLabel(second, rates)).toBe("40%");

    // Only the latest sold card keeps moving as more customers are seen.
    rates = calendarMonthCloseRates([first, ...unsold, second, later], now);
    expect(calendarEventCloseRateLabel(first, rates)).toBe("25%");
    expect(calendarEventCloseRateLabel(second, rates)).toBe("33%");
    expect(rates.months["2026-12"]).toMatchObject({ sold: 2, total: 6, rate: 33 });
  });

  it("labels nothing without rates or for appointments not yet held", () => {
    const sold = event({ quoteStatus: "sold" });
    const upcoming = event({ start_at: "2026-12-20T18:00:00Z" });
    const rates = calendarMonthCloseRates([sold, event({}), upcoming], now);
    expect(calendarEventCloseRateLabel(sold, rates)).toBe("50%");
    expect(calendarEventCloseRateLabel(upcoming, rates)).toBeNull();
    expect(calendarEventCloseRateLabel(sold, null)).toBeNull();
  });
});
