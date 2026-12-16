import { describe, expect, it } from "vitest";
import { instantLinePrice, parseInstantLinePriceBody } from "./crm-line-price";

const ids = { lineItemId: "11111111-1111-4111-8111-111111111111", requestId: "22222222-2222-4222-8222-222222222222" };
const status = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as { status?: number }).status ?? String(e); } return 200; };

describe("instant line price for the official quote", () => {
  it("saves blind and shade merchandise so the CRM adds its own $25 + $14 once", () => {
    const price = instantLinePrice({ margin: 2, quantity: 3, line: { kind: "shade", maker: "norman", product: "faux_wood", program: "faux_wood_2in_and_2_1_2in_slats_cordless", widthIn: 30, heightIn: 40, qty: 99 } });
    // list 228 x 0.30 x 2 = 136.80 saved; the customer pays 136.80 + 39 = 175.80 per window
    expect(price.saveUnitPrice).toBe(136.8);
    expect(price.customerUnitPrice).toBe("175.80");
    // quantity comes from the saved quote line (3), not the caller's 99
    expect(price.lineTotal).toBe("527.40");
  });

  it("saves the full shutter unit price because the CRM adds no shutter charge", () => {
    const price = instantLinePrice({ margin: null, quantity: 1, line: { kind: "shutter", maker: "onyx", series: "wood_stained", widthIn: 30, heightIn: 48, measure: "frame" } });
    // 10 sq ft x 41 = 410 + 14 shipping per line
    expect(price.saveUnitPrice).toBe(424);
    expect(price.customerUnitPrice).toBe("424.00");
  });

  it("refuses what the engine refuses, and Polar lines", () => {
    expect(status(() => instantLinePrice({ margin: 2, quantity: 1, line: { kind: "shade", maker: "norman", product: "roller", program: "nope", widthIn: 30, heightIn: 40 } }))).toBe(422);
    expect(status(() => instantLinePrice({ margin: 2.2, quantity: 1, line: { kind: "shade", maker: "norman", product: "faux_wood", program: "faux_wood_2in_and_2_1_2in_slats_cordless", widthIn: 30, heightIn: 40 } }))).toBe(422);
    expect(status(() => instantLinePrice({ margin: 2, quantity: 1, line: { kind: "shade", maker: "polar", product: "polar_interior_roller", program: "x", widthIn: 30, heightIn: 40 } }))).toBe(422);
  });

  it("parses only the expected request fields", () => {
    const body = parseInstantLinePriceBody({ ...ids, variant: " A ", margin: 2, line: { kind: "shutter" }, expectedRevision: 4 });
    expect(body).toMatchObject({ variant: "A", margin: 2, expectedRevision: 4, save: true });
    expect(status(() => parseInstantLinePriceBody({ ...ids, variant: "A", line: {}, unitPrice: 5 }))).toBe(400);
    expect(status(() => parseInstantLinePriceBody({ ...ids, lineItemId: "x", variant: "A", line: {} }))).toBe(400);
  });
});
