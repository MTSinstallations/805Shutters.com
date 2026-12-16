import { describe, expect, it } from "vitest";
import set from "./fixtures/test-set.json";
import { priceQuote, QuoteError } from "./engine";

// The locked per-product test set from MTSinstallations/805-instant-quoter. Any price change on any of its
// lines fails here, so the CRM copy of the engine can never drift from the engine's own repo unnoticed.
describe("805 instant quote engine (CRM copy)", () => {
  it("covers five lines for every priced product", () => {
    expect(set.quotes.length).toBeGreaterThanOrEqual(45);
    for (const q of set.quotes) expect(q.input.lines.length, q.sheet).toBe(5);
  });

  for (const q of set.quotes as any[]) {
    it(`matches the locked prices: ${q.sheet}`, () => {
      const got = priceQuote(q.input);
      expect(got.lines.map((l: any) => [l.unitPrice, l.lineTotal])).toEqual(q.expected.lines.map((l: any) => [l.unitPrice, l.lineTotal]));
      expect(got.total).toBe(q.expected.total);
    });
  }

  it("prices faux wood from the grid at 0.30 x margin plus install and shipping", () => {
    const q = priceQuote({ margin: 2, lines: [{ kind: "norman_shade", product: "faux_wood", program: "faux_wood_2in_and_2_1_2in_slats_cordless", widthIn: 30, heightIn: 40, qty: 1 }] });
    // 30 x 40 rounds up to 32 x 42: list 228 x 0.30 = 68.40 x 2 = 136.80 + 25 + 14
    expect(q.lines[0].merchandiseUnit).toBe("136.80");
    expect(q.lines[0].unitPrice).toBe("175.80");
  });

  it("rounds shutter square footage up to a whole foot with an 8 sq ft minimum", () => {
    const q = priceQuote({ lines: [
      { kind: "shutter", maker: "onyx", series: "poly", widthIn: 38, heightIn: 50, qty: 1, measure: "frame" },
      { kind: "shutter", maker: "norman", series: "brightwood", widthIn: 24, heightIn: 36, qty: 1, measure: "frame" },
    ] });
    // 1900/144 = 13.19 -> 14 x 31 = 434 + 14; 6 sq ft -> 8 x 38 = 304 + 14
    expect(q.lines[0].unitPrice).toBe("448.00");
    expect(q.lines[1].unitPrice).toBe("318.00");
  });

  it("refuses instead of guessing", () => {
    const code = (fn: () => unknown) => { try { fn(); } catch (e) { return e instanceof QuoteError ? e.code : String(e); } return "no error"; };
    expect(code(() => priceQuote({ margin: 2.2, lines: [{ kind: "norman_shade", product: "roller", program: "roller_cordless_fabric_price_group_1_pg1", widthIn: 30, heightIn: 40, qty: 1 }] }))).not.toBe("no error");
    expect(code(() => priceQuote({ lines: [{ kind: "shutter", maker: "onyx", series: "poly_stained", widthIn: 30, heightIn: 48, qty: 1, measure: "frame" }] }))).toBe("UNKNOWN_SERIES");
  });
});
