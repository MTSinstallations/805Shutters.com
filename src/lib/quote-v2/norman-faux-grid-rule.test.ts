import { describe, expect, it } from "vitest";
import { prepareSalesQuoteV2PricingBatch } from "@/lib/crm/sales-quote-v2-price-save";
import { instantLinePrice } from "@/lib/instant-quote/crm-line-price";
import policy from "@/lib/instant-quote/805-pricing-policy.json";
import { NORMAN_BLIND_GRID_DEALER_FACTOR, NORMAN_BLIND_GRID_SCREEN_MARGIN } from "./engine";

// Owner rule, Mike 2026-12-16: Norman faux wood and SmartPrivacy price from the grid like every other
// Norman blind: list x 0.30 x margin, plus $25 installation and $14 shipping per blind.
const PRODUCTS = {
  faux_wood: { program: "faux_wood_2in_and_2_1_2in_slats_cordless", line: "Ultimate" },
  smartprivacy_faux: { program: "smartprivacy_faux_2in_and_2_1_2in_slats_cordless", line: "SmartPrivacy" },
} as const;
type ProductId = keyof typeof PRODUCTS;

/** A faux wood line saved the way the CRM quote builder saves it. */
function screenPrice(productId: ProductId, width: number, height: number, quantity = 1) {
  const { program, line: productLine } = PRODUCTS[productId];
  const line = {
    id: "line", quote_id: "quote", room_name: "Living", product_type: "Faux Wood Blinds",
    width_whole: width, width_fraction: "0", height_whole: height, height_fraction: "0",
    quantity, sort_order: 1, created_at: "2026-12-18T00:00:00Z", selected_design_id: "design", archived_at: null,
  };
  const design = {
    id: "design", line_item_id: "line", variant: "A", product_type: "Faux Wood Blinds", supplier: "Norman",
    material: '2" & 2 1/2" Slats Cordless', louver_size: null, tilt_type: null, hinge_color: null, panel_config: null,
    mount_type: "Inside Mount", shade_type: null, lift_system: "Cordless", valance: "None", fabric: null,
    motor_type: null, remote_type: null, hard_surface_install: false, ladder_over_15ft: false, requires_takedown: false,
    unit_price: 0, notes: null, created_at: "2026-12-18T00:00:00Z",
    options_json: {
      quote_v2_backend: true, product_line: productLine, slat_size: '2"', finish_type: "Smooth", faux_blind_count: 1,
      faux_configuration_version: "faux-wood-v2", color: "P001 - Pure White | Solid - Smooth",
      fabric_color_code: "P001", fabric_color_name: "Pure White", fabric_color_type: "Solid - Smooth",
      fabric_product_id: productId, fabric_program_id: program, catalog_product_id: productId, catalog_program_id: program,
      quote_lab_product_id: productId, quote_lab_program_id: program,
      catalog_manufacturer: "Norman", catalog_product_type: "Faux Wood Blinds",
    },
  };
  const batch = prepareSalesQuoteV2PricingBatch({
    lines: [line] as never, selectedDesigns: [design] as never, serverDate: "2026-12-18",
  });
  const prepared = batch.prepared[0];
  expect(prepared.priceStatus, JSON.stringify(prepared.customerPrice)).toBe("authoritative");
  return (prepared.rpcResult.authoritativeSnapshot as { retail: Record<string, number> }).retail;
}

describe("Norman faux wood and SmartPrivacy quote-screen price", () => {
  it("uses the shared dealer factor and an allowed margin", () => {
    expect(NORMAN_BLIND_GRID_DEALER_FACTOR).toBe(0.3);
    expect(policy.margins.allowed).toContain(NORMAN_BLIND_GRID_SCREEN_MARGIN);
  });

  it.each([
    ["faux_wood", 22, 46], ["faux_wood", 32, 58], ["faux_wood", 30, 40], ["faux_wood", 72, 72],
    ["smartprivacy_faux", 22, 47], ["smartprivacy_faux", 36, 48], ["smartprivacy_faux", 60, 84],
  ] as const)("%s %ix%i matches the 805 instant engine to the cent", (productId, width, height) => {
    const instant = instantLinePrice({
      margin: NORMAN_BLIND_GRID_SCREEN_MARGIN, quantity: 1,
      line: { kind: "shade", maker: "norman", product: productId, program: PRODUCTS[productId].program, widthIn: width, heightIn: height },
    });
    const screen = screenPrice(productId, width, height);
    expect(screen.base).toBe(instant.saveUnitPrice);
    expect(screen.unitPrice.toFixed(2)).toBe(instant.customerUnitPrice);
  });

  it("prices list $206 x 0.30 x 2.5 = $154.50, plus $39 install and shipping", () => {
    expect(screenPrice("faux_wood", 22, 46)).toMatchObject({ base: 154.5, unitPrice: 193.5, total: 193.5, onceTotal: 0 });
  });

  it.each([2, 3, 7])("charges each of %i blinds on a line the single-blind price", (quantity) => {
    const single = screenPrice("faux_wood", 32, 58);
    const many = screenPrice("faux_wood", 32, 58, quantity);
    expect(many.unitPrice).toBe(single.unitPrice);
    expect(many.onceTotal).toBe(0);
    expect(many.total).toBeCloseTo(single.unitPrice * quantity, 2);
  });

  it("never prices a larger blind below a smaller one", () => {
    expect(screenPrice("faux_wood", 32, 58, 3).unitPrice).toBeGreaterThan(screenPrice("faux_wood", 22, 46).unitPrice);
  });
});
