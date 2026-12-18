import { describe, expect, it } from "vitest";
import { priceDealerNetDesign, priceDesign } from "@/lib/quote/pricing";
import type { SelectionContext, SelectionRecord } from "./core";
import {
  QUOTE_V2_CATALOG_VERSION,
  QUOTE_V2_ROLLER_PREVIEW_VERSION,
} from "./catalog";
import {
  authoritativeAutomaticSurchargeSelections,
  authoritativePriceInputForSelection,
  createImmutablePriceSnapshot,
  priceQuoteV2Selection,
  toCustomerQuotePriceResult,
  type QuoteV2PriceSuccess,
} from "./engine";
import { pruneRollerV2UiSelection } from "./roller-ui-facets";

const POLAR_INTERIOR_MANUAL_CONFIGURATION = {
  fabric_collection: "SunTex 80 25%",
  polar_interior_fabric_orientation: "standard",
  lift_system: "manual_clutch",
} satisfies SelectionRecord;

function selection(
  productId: string,
  programId: string,
  configuration: SelectionRecord = {},
  overrides: Partial<SelectionContext> = {},
): SelectionContext {
  const catalogAsOf = productId === "roller" ? "2026-08-01" : "2026-07-20";
  return {
    manufacturerId: "test",
    productId,
    programId,
    catalogVersion:
      productId === "roller"
        ? QUOTE_V2_ROLLER_PREVIEW_VERSION
        : QUOTE_V2_CATALOG_VERSION,
    catalogAsOf,
    widthInches: 30,
    heightInches: 48,
    quantity: 1,
    configuration,
    options: {},
    ...overrides,
  };
}

describe("Quote V2 authoritative pricing engine", () => {
  it("validates before pricing and never retains a stale amount", () => {
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single",
        lift_system: "Cordless",
        fabric_collection: "Amelia",
        fabric_color_code: "F1484",
        // top treatment and tube intentionally absent
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
      includeInternalCost: true,
    });
    expect(result).toMatchObject({
      ok: false,
      code: "CONFIGURATION_INCOMPLETE",
      validationStatus: "blocked",
      pricedSelectionFingerprint: null,
      pricedCatalogVersion: null,
    });
    expect(result.validationIssues.map((entry) => entry.ruleId)).toEqual(
      expect.arrayContaining(["roller.required.roller_top_treatment", "roller.required.roller_tube"]),
    );
    expect(result).not.toHaveProperty("unitPrice");
  });

  it("applies the owner-approved Lotus x3 retail while preserving dealer cost internally", () => {
    const context = selection(
      "lotus_mini_blinds",
      "lotus_amx_1in_aluminum_custom",
      {},
      {
        manufacturerId: "norman",
        widthInches: 30,
        heightInches: 48,
        quantity: 2,
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        quantity: context.quantity,
      },
      includeInternalCost: true,
    });
    expect(result).toMatchObject({
      ok: true,
      base: 72.9,
      unitPrice: 72.9,
      quantity: 2,
      total: 145.8,
      internalCost: {
        basis: "dealer_net",
        productCostUnit: 24.3,
        productCostTotal: 48.6,
      },
    });
    const customerResult = toCustomerQuotePriceResult(result);
    expect(customerResult).toMatchObject({
      ok: true,
      base: 72.9,
      unitPrice: 72.9,
      total: 145.8,
    });
    expect(JSON.stringify(customerResult)).not.toMatch(
      /dealer(?:[-_\s]?net)?|cost|margin|schedule|factor|0\.33/i,
    );
  });

  it("prices Miguel's three-blind FTX opening from three independent Lotus cells at 2.5x", () => {
    const widths = [31.5, 31.5, 31.5];
    const context = selection(
      "lotus_faux_wood_blinds",
      "lotus_ftx_2in_snow_white_custom",
      {
        mount_type: "Inside Mount",
        lotus_configuration_version: "lotus-faux-v2",
        lotus_program_code: "FTX",
        product_line: "FTX",
        slat_size: '2"',
        color: "Snow White",
        lotus_finish: "Smooth",
        lotus_blind_count: 3,
        lotus_blind_widths_inches: widths,
      },
      {
        manufacturerId: "lotus",
        widthInches: 94.5,
        heightInches: 34.25,
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        componentWidthsInches: widths,
        quantity: 1,
      },
      includeInternalCost: true,
    });

    expect(result).toMatchObject({
      ok: true,
      productId: "lotus_faux_wood_blinds",
      programId: "lotus_ftx_2in_snow_white_custom",
      componentMatchedWidths: [35, 35, 35],
      matchedHeight: 36,
      base: 202.35,
      unitPrice: 202.35,
      wholesaleBase: 80.94,
      wholesaleUnitPrice: 80.94,
      total: 202.35,
      internalCost: {
        basis: "dealer_net",
        productCostUnit: 80.94,
        productCostTotal: 80.94,
      },
    });
  });

  it("prices Norman SmartPrivacy from the grid: list x 0.30 x margin", () => {
    const context = selection(
      "smartprivacy_faux",
      "smartprivacy_faux_2in_and_2_1_2in_slats_cordless",
      {
        mount_type: "Inside Mount",
        product_line: "SmartPrivacy",
        slat_size: '2"',
        color: "Pure White",
        faux_configuration_version: "faux-wood-v2",
        faux_blind_count: 1,
      },
      {
        manufacturerId: "norman",
        widthInches: 30,
        heightInches: 48,
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        quantity: 1,
      },
      includeInternalCost: true,
    });
    expect(result).toMatchObject({
      ok: true,
      productStatus: "documented_limited",
      validationStatus: "valid",
      wholesaleUnitPrice: 61.38,
      // List $186 x 0.30 x 2.5.
      base: 139.5,
      unitPrice: 139.5,
      total: 139.5,
    });
    if (!result.ok) return;
    expect(JSON.stringify(toCustomerQuotePriceResult(result))).not.toMatch(
      /wholesale|margin|profit|cost/i,
    );
  });

  it.each([1, 2, 3])("honors the selected SmartPrivacy discount for quantity %s without discounting installation or cost", (quantity) => {
    const context = selection("smartprivacy_faux", "smartprivacy_faux_2in_and_2_1_2in_slats_cordless", {
      mount_type: "Inside Mount", product_line: "SmartPrivacy", slat_size: '2"',
      color: "Pure White", faux_configuration_version: "faux-wood-v2", faux_blind_count: 1,
    }, { manufacturerId: "norman", widthInches: 30, heightInches: 48, quantity });
    const price = (discountPercent: number) => priceQuoteV2Selection({
      selection: { ...context, options: { discount_percent: discountPercent } },
      priceInput: { productId: context.productId, programId: context.programId!, widthInches: 30, heightInches: 48, quantity, discountPercent },
      includeInternalCost: true, applyCustomerCharges: true,
    });
    const original = price(0), discounted = price(10);
    expect(original.ok).toBe(true);
    expect(discounted.ok).toBe(true);
    if (!original.ok || !discounted.ok) return;
    const amount = Math.round((original.unitPrice - original.customerCharges!.perWindowTotal) * 10) / 100;
    expect(discounted.discountPercent).toBe(10);
    expect(discounted.discountAmount).toBe(amount);
    expect(discounted.unitPrice).toBeCloseTo(original.unitPrice - amount, 2);
    expect(discounted.total).toBeCloseTo(original.total - amount * quantity, 2);
    expect(discounted.customerCharges).toEqual(original.customerCharges);
    expect(discounted.internalCost).toEqual(original.internalCost);
    expect(discounted.total).toBeCloseTo(discounted.unitPrice * quantity + discounted.onceTotal, 2);
    expect(price(0)).toEqual(original);
    expect(price(100)).toMatchObject({ ok: false, code: "CUSTOMER_PRICE_BELOW_COST" });
  });

  it("sums three explicit SmartPrivacy blind grid cells at the grid rule", () => {
    const widths = [23, 48.125, 23];
    const context = selection(
      "smartprivacy_faux",
      "smartprivacy_faux_2in_and_2_1_2in_slats_cordless",
      {
        mount_type: "Inside Mount",
        product_line: "SmartPrivacy",
        slat_size: '2"',
        color: "Pure White",
        faux_configuration_version: "faux-wood-v2",
        faux_blind_count: 3,
        faux_blind_widths_inches: widths,
      },
      {
        manufacturerId: "norman",
        widthInches: 94.125,
        heightInches: 70.25,
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        componentWidthsInches: widths,
        quantity: 1,
      },
      includeInternalCost: true,
    });
    expect(result).toMatchObject({
      ok: true,
      componentMatchedWidths: [24, 54, 24],
      wholesaleUnitPrice: 256.41,
      // List $777 across the three blinds x 0.30 x 2.5.
      unitPrice: 582.75,
      total: 582.75,
    });
  });

  it.skip("retires Polar pricing even when the manufacturer label is forged", () => {
    const context = selection("polar_interior_roller", "group_2", POLAR_INTERIOR_MANUAL_CONFIGURATION, {
      manufacturerId: "norman",
      widthInches: 30,
      heightInches: 48,
    });
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
      includeInternalCost: true,
    });
    expect(result.ok, JSON.stringify(result, null, 2)).toBe(true);
    if (!result.ok) return;
    expect(result).toMatchObject({
      base: 148,
      wholesaleBase: 66.6,
      total: 148,
    });
    expect(result.internalCost).not.toHaveProperty("effectiveDealerFactor");
  });

  it("preserves Norman suggested retail while deriving current dealer cost", () => {
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_1_pg1",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single Shade",
        lift_system: "Cordless",
        fabric_collection: "Brook",
        fabric_color_code: "F1120",
        roller_top_treatment: "No Top Treatment",
        roller_tube: "All Tubes",
      },
      {
        manufacturerId: "typo-supplier",
        widthInches: 24,
        heightInches: 36,
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
      includeInternalCost: true,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.wholesaleBase).toBe(83.82); // $254 list x current portal factor .33
    expect(result.base).toBe(254);
    expect(result.unitPrice).toBe(254);
    expect(result.total).toBe(254);
    expect(result.internalCost?.productCostTotal).toBe(83.82);
    expect(result.internalCost?.effectiveDealerFactor).toBe(0.33);
  });

  it("hard-blocks a present malformed schedule before pricing", () => {
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_1_pg1",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single Shade",
        lift_system: "Cordless",
        fabric_collection: "Brook",
        fabric_color_code: "F1120",
        roller_top_treatment: "No Top Treatment",
        roller_tube: "All Tubes",
      },
      {
        manufacturerId: "anything",
        widthInches: 24,
        heightInches: 36,
        options: { schedule_discount_percent: "" },
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
    });
    expect(result.ok).toBe(false);
    expect(result.validationIssues.map((issue) => issue.ruleId)).toContain(
      "common.dealer_program.unsupported",
    );
    expect(result).not.toHaveProperty("unitPrice");
  });

  it("preserves the deliberate 28.5% Norman slower-schedule cost choice", () => {
    const standard = selection(
      "roller",
      "roller_cordless_fabric_price_group_1_pg1",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single Shade",
        lift_system: "Cordless",
        fabric_collection: "Brook",
        fabric_color_code: "F1120",
        roller_top_treatment: "No Top Treatment",
        roller_tube: "All Tubes",
      },
      { manufacturerId: "norman", widthInches: 24, heightInches: 36 },
    );
    const slower = {
      ...standard,
      options: { schedule_discount_percent: 28.5 },
    };
    const request = (selection: SelectionContext) => ({
      selection,
      priceInput: {
        productId: selection.productId,
        programId: selection.programId ?? undefined,
        widthInches: selection.widthInches,
        heightInches: selection.heightInches,
      },
      includeInternalCost: true,
    });
    const standardResult = priceQuoteV2Selection(request(standard));
    const slowerResult = priceQuoteV2Selection(request(slower));
    expect(standardResult.ok).toBe(true);
    expect(slowerResult.ok).toBe(true);
    if (!standardResult.ok || !slowerResult.ok) return;
    expect(standardResult.wholesaleBase).toBe(83.82);
    expect(slowerResult.wholesaleBase).toBe(75.44);
    expect(standardResult.base).toBe(254);
    expect(slowerResult.base).toBe(254);
    expect(slowerResult.total).toBe(standardResult.total);
  });

  it("matches the live slow-schedule portal rounding groups and allocates every component cent", () => {
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_1_pg1",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single Shade",
        lift_system: "SmartRelease",
        fabric_collection: "Brook",
        fabric_color_code: "F1120",
        roller_top_treatment: "No Top Treatment",
        roller_tube: '1 3/4" (43mm) Tube',
        shim: true,
      },
      {
        manufacturerId: "norman",
        widthInches: 24,
        heightInches: 36,
        options: { schedule_discount_percent: 28.5 },
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        surcharges: [
          { id: "smartrelease" },
          { id: "shim" },
        ],
      },
      includeInternalCost: true,
    });

    expect(result.ok, JSON.stringify(result, null, 2)).toBe(true);
    if (!result.ok) return;
    expect(result.components).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          category: "base_grid",
          catalogAmount: 254,
          wholesaleAmount: 75.44,
          customerAmount: 254,
        }),
        expect.objectContaining({
          id: "operating:smartrelease",
          category: "operating_system",
          catalogAmount: 89,
          wholesaleAmount: 26.43,
          customerAmount: 89,
        }),
        expect.objectContaining({
          id: "accessory:shim",
          category: "accessory",
          catalogAmount: 7,
          wholesaleAmount: 2.08,
          customerAmount: 7,
        }),
      ]),
    );
    expect(
      result.surchargeLines.reduce(
        (total, line) => total + (line.wholesaleAmount ?? 0),
        0,
      ),
    ).toBeCloseTo(28.51, 10);
    expect(result.wholesaleUnitPrice).toBe(103.95);
    expect(result.internalCost).toMatchObject({
      productCostUnit: 103.95,
      effectiveDealerFactor: 0.297,
      dealerPolicyId: "norman-805-dealer-policy-2026-07-21",
      dealerPolicyFixtureId: "norman-805-live-portal-2026-07-21",
    });
    const snapshot = createImmutablePriceSnapshot(result);
    expect(snapshot.dealerPolicy).toMatchObject({
      policyId: "norman-805-dealer-policy-2026-07-21",
      fixtureId: "norman-805-live-portal-2026-07-21",
      effectiveDealerFactor: 0.297,
    });
    expect(snapshot.dealerPolicy?.revision).toContain('"additionalUnit":11');
    expect(snapshot.dealerPolicy?.revision).toContain('"basisPoints":200');
    expect(JSON.stringify(snapshot.retail)).not.toMatch(
      /dealerPolicy|effectiveDealerFactor|basisPoints/i,
    );
    expect(result.componentTotals).toMatchObject({
      wholesalePerWindow: 103.95,
      customerPerWindow: 350,
    });
    expect(result.unitPrice).toBe(350);

    const customer = JSON.stringify(toCustomerQuotePriceResult(result));
    expect(customer).not.toMatch(
      /wholesale|catalogAmount|dealerFactor|effectiveDealerFactor|freight|landedCost|margin/i,
    );
  });

  it("prices the fresh Smart Release portal case after the UI replaces stale All Tubes", () => {
    const uiSelection = pruneRollerV2UiSelection({
      application: "Single Shade",
      topTreatment: "No Top Treatment",
      liftSystem: "Smart Release",
      tubeClass: "All Tubes",
    });
    expect(uiSelection.tubeClass).toBe('1 3/4" (43mm) Tube');

    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_1_pg1",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single Shade",
        lift_system: uiSelection.liftSystem,
        fabric_collection: "Brook",
        fabric_color_code: "F1120",
        roller_top_treatment: "No Top Treatment",
        roller_tube: uiSelection.tubeClass,
        shim: true,
      },
      {
        manufacturerId: "norman",
        widthInches: 24,
        heightInches: 36,
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        surcharges: [{ id: "smartrelease" }, { id: "shim" }],
      },
      includeInternalCost: true,
    });

    expect(result.ok, JSON.stringify(result, null, 2)).toBe(true);
    if (!result.ok) return;
    expect(result.unitPrice).toBe(350);
    expect(result.wholesaleUnitPrice).toBe(115.5);
    expect(result.componentTotals).toMatchObject({
      catalogPerWindow: 350,
      customerPerWindow: 350,
      wholesalePerWindow: 115.5,
    });
  });

  it("fails closed instead of omitting unsupported dealer-net option charges", () => {
    const context = selection("lotus_mini_blinds", "lotus_amx_1in_aluminum_custom");
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        surcharges: [{ id: "unknown-option-cost" }],
      },
    });
    expect(result).toMatchObject({ ok: false, code: "CONFIGURATION_INCOMPLETE" });
  });

  it("fails closed when a selected surcharge is omitted from price input", () => {
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single",
        lift_system: "Cordless",
        fabric_collection: "Amelia",
        fabric_color_code: "F1484",
        roller_top_treatment: "No Top Treatment",
        roller_tube: "All Tubes",
      },
      {
        options: {
          surcharges: [
            { id: "additional_fiberglass_pole", quantity: 2 },
          ],
        },
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
    });
    expect(result.ok).toBe(false);
    expect(result.validationIssues.map((entry) => entry.ruleId)).toContain(
      "engine.surcharge.selection_price_input_mismatch",
    );
  });

  it("derives Roller Dual, Coupled, and LightGuard charges from configuration", () => {
    const base = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
    );
    const automatic = (configuration: SelectionRecord) =>
      authoritativeAutomaticSurchargeSelections({
        ...base,
        configuration,
      });

    expect(automatic({ roller_application: "Dual Roller" })).toEqual([
      { id: "dual_shade", units: 1 },
    ]);
    expect(
      automatic({
        roller_application: "Coupled Shades",
        roller_coupling_count: 3,
      }),
    ).toEqual([{ id: "coupled_shade", units: 2 }]);
    expect(
      automatic({
        roller_application: "LightGuard 360 with T-Post",
        roller_coupling_count: 3,
      }),
    ).toEqual([
      { id: "lightguard_360", units: 3 },
      { id: "t_post_for_lg_360", units: 1 },
    ]);
    expect(automatic({ roller_application: "LightGuard 360" })).toEqual([
      { id: "lightguard_360", units: 1 },
    ]);
  });

  it("canonicalizes Smart Release UI labels for every source-priced product", () => {
    const automatic = (productId: string, configuration: SelectionRecord) =>
      authoritativeAutomaticSurchargeSelections(
        selection(productId, `${productId}-program`, configuration),
      );

    expect(automatic("roller", { lift_system: "Smart Release" })).toEqual([
      { id: "smartrelease", units: 1 },
    ]);
    expect(
      automatic("roller", {
        lift_system: "Continuous Cord Loop",
        cord_loop_release: "Smart Release",
      }),
    ).toEqual([{ id: "smartrelease", units: 1 }]);
    expect(automatic("honeycomb", { lift_system: "Smart Release" })).toEqual([
      { id: "smartrelease", units: 1 },
    ]);
    expect(automatic("roman", { lift_system: "Smart Release" })).toEqual([
      { id: "smartrelease_lift_system", units: 1 },
    ]);
  });

  it.each([
    {
      productId: "honeycomb",
      programId: "honeycomb_3_8in_cordless_single_and_3_4in_single",
      surchargeId: "smartrelease",
      configuration: {
        mount_type: "Inside Mount",
        cell_size: '3/8" Single Cell',
        lift_system: "SmartRelease",
        fabric_collection: "Light Filtering",
        fabric_color_code: "C7015K",
        application: "Standard Horizontal",
      } as SelectionRecord,
    },
    {
      productId: "roman",
      programId: "roman_cordless_usa_price_group_2_pg2",
      surchargeId: "smartrelease_lift_system",
      configuration: {
        mount_type: "Inside Mount",
        shade_type: "Single",
        lift_system: "SmartRelease",
        fold_style: "Flat Fold without Seams",
        fabric_collection: "Alma",
        fabric_color_code: "F1621",
        lining: "Translucent",
        fabric_orientation: "Standard",
        seaming: "No Seams",
      } as SelectionRecord,
    },
  ])(
    "classifies the exact Smart Release UI value as $productId operating cost",
    ({ productId, programId, surchargeId, configuration }) => {
      const context = selection(productId, programId, configuration, {
        manufacturerId: "norman",
      });
      const result = priceQuoteV2Selection({
        selection: context,
        priceInput: {
          productId,
          programId,
          widthInches: context.widthInches,
          heightInches: context.heightInches,
          surcharges: [{ id: surchargeId }],
        },
        includeInternalCost: true,
      });

      expect(result.ok, JSON.stringify(result, null, 2)).toBe(true);
      if (!result.ok) return;
      expect(result.components).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: `operating:${surchargeId}`,
            category: "operating_system",
            priceLineId: surchargeId,
            status: "priced",
          }),
        ]),
      );
      expect(
        result.components.some(
          (component) =>
            component.category === "accessory" &&
            component.priceLineId === surchargeId,
        ),
      ).toBe(false);
    },
  );

  it("preserves compatible exact Roller valances and replaces stale dependent values", () => {
    const base = selection(
      "roller",
      "roller_cordless_fabric_price_group_1_pg1",
    );
    const automatic = (configuration: SelectionRecord) =>
      authoritativeAutomaticSurchargeSelections({
        ...base,
        configuration,
      });
    const expectValance = (
      topTreatment: string,
      valance: string,
      surchargeId: string,
    ) => {
      expect(
        automatic({
          top_treatment_class: topTreatment,
          valance,
        }),
      ).toEqual([{ id: surchargeId, units: 1 }]);
    };

    for (const valance of [
      '3 1/2" Fabric Valance*',
      '4 1/2" Fabric Valance*',
      '6" Fabric Valance*',
    ]) {
      expectValance(
        "Fabric Valance",
        valance,
        "fabric_valance_3_1_2in_4_1_2in_and_6in",
      );
    }
    expectValance(
      "Fabric Valance",
      '8" Fabric Valance*',
      "8in_fabric_valance_and_cassette",
    );
    expectValance(
      "Curved Fascia",
      "Plain Curved Fascia*",
      "fascia_wood_valance_3_1_2in_4_1_2in_and_6in",
    );
    expectValance(
      "Curved Fascia",
      "Curved Fascia with Fabric*",
      "fabric_valance_3_1_2in_4_1_2in_and_6in",
    );
    expectValance(
      "Square Fascia",
      "Square Fascia*",
      "fascia_wood_valance_3_1_2in_4_1_2in_and_6in",
    );
    expectValance(
      "Wood Valance",
      '4 1/2" Modern Wood Valance*',
      "fascia_wood_valance_3_1_2in_4_1_2in_and_6in",
    );
    expectValance(
      "Cassette",
      "Cassette*",
      "8in_fabric_valance_and_cassette",
    );

    // A broad-class change is authoritative: an incompatible exact dependent
    // value is cleared to the new class default before pricing.
    expect(
      automatic({
        roller_top_treatment: "Square Fascia",
        valance: '8" Fabric Valance*',
      }),
    ).toEqual([
      {
        id: "fascia_wood_valance_3_1_2in_4_1_2in_and_6in",
        units: 1,
      },
    ]);
  });

  it("cannot price Dual Roller without its derived two-shade surcharge", () => {
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Dual Roller",
        shade_type: "Dual Rollers",
        lift_system: "Cordless",
        fabric_collection: "Amelia",
        fabric_color_code: "F1484",
        roller_top_treatment: "No Top Treatment",
        roller_tube: "All Tubes",
      },
    );
    const request = (surcharges: Array<{ id: string; units?: number }>) =>
      priceQuoteV2Selection({
        selection: context,
        priceInput: {
          productId: context.productId,
          programId: context.programId ?? undefined,
          widthInches: context.widthInches,
          heightInches: context.heightInches,
          surcharges,
        },
        includeInternalCost: true,
      });

    const omitted = request([]);
    expect(omitted.ok).toBe(false);
    expect(omitted.validationIssues.map((entry) => entry.ruleId)).toContain(
      "engine.surcharge.selection_price_input_mismatch",
    );

    const priced = request([{ id: "dual_shade" }]);
    expect(priced.ok).toBe(true);
    if (!priced.ok) return;
    expect(priced.configurationUnits).toBe(2);
    expect(priced.surchargeLines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "dual_shade" }),
      ]),
    );
  });

  it("rejects extra supported surcharges and automatic/manual collisions", () => {
    const baseConfiguration = {
      mount_type: "Inside Mount",
      roller_region_scope: "ca_ma",
      roller_application: "Single",
      lift_system: "Cordless",
      fabric_collection: "Amelia",
      fabric_color_code: "F1484",
      roller_top_treatment: "No Top Treatment",
      roller_tube: "All Tubes",
    } satisfies SelectionRecord;
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
      baseConfiguration,
    );
    const extra = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        surcharges: [{ id: "additional_fiberglass_pole" }],
      },
    });
    expect(extra.ok).toBe(false);
    expect(extra.validationIssues.map((entry) => entry.ruleId)).toContain(
      "engine.surcharge.selection_price_input_mismatch",
    );

    const collision = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
      { ...baseConfiguration, roller_application: "Dual Roller" },
      {
        options: {
          surcharges: [{ id: "dual_shade", quantity: 1 }],
        },
      },
    );
    const collided = priceQuoteV2Selection({
      selection: collision,
      priceInput: {
        productId: collision.productId,
        programId: collision.programId ?? undefined,
        widthInches: collision.widthInches,
        heightInches: collision.heightInches,
        surcharges: [{ id: "dual_shade" }],
      },
    });
    expect(collided.ok).toBe(false);
    expect(collided.validationIssues.map((entry) => entry.ruleId)).toContain(
      "engine.surcharge.automatic_manual_collision",
    );
  });

  it("fails closed for an unsupported surcharge even when input and selection agree", () => {
    const unsupportedId = "roller-shades-motorization-mystery-accessory";
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single",
        lift_system: "Cordless",
        fabric_collection: "Amelia",
        fabric_color_code: "F1484",
        roller_top_treatment: "No Top Treatment",
        roller_tube: "All Tubes",
      },
      {
        options: {
          surcharges: [{ id: unsupportedId, quantity: 1 }],
        },
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        surcharges: [{ id: unsupportedId, units: 1 }],
      },
    });
    expect(result).toMatchObject({
      ok: false,
      code: "CONFIGURATION_INCOMPLETE",
      validationStatus: "blocked",
      pricedSelectionFingerprint: null,
    });
    expect(result.validationIssues.map((entry) => entry.ruleId)).toContain(
      "engine.surcharge.unsupported",
    );
  });

  it("fails closed when validated selection and price lookup inputs diverge", () => {
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single",
        lift_system: "Cordless",
        fabric_collection: "Amelia",
        fabric_color_code: "F1484",
        roller_top_treatment: "No Top Treatment",
        roller_tube: "All Tubes",
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: "roller_cordless_fabric_price_group_1_pg1",
        widthInches: context.widthInches + 1,
        heightInches: context.heightInches,
      },
    });
    expect(result.ok).toBe(false);
    expect(result.validationIssues.map((entry) => entry.ruleId)).toContain(
      "engine.selection_price_input.mismatch",
    );
  });

  it("requires price input to contain the exact canonical Roller motor BOM", () => {
    const context = selection(
      "roller",
      "roller_cordless_fabric_price_group_2_pg2",
      {
        mount_type: "Inside Mount",
        roller_region_scope: "ca_ma",
        roller_application: "Single",
        lift_system: "Motorized",
        fabric_collection: "Amelia",
        fabric_color_code: "F1484",
        roller_top_treatment: "No Top Treatment",
        roller_tube: '1 3/4" (43mm) Tube',
        roller_power_configuration: "Automate ARC Motor",
        motorization_selections: [
          {
            groupId: "automate_home",
            optionId: "motor_rechargeable_battery_pack",
            role: "base_motor",
            units: 1,
          },
        ],
      },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        motorization: [
          {
            groupId: "automate_home",
            optionId: "low_voltage_dc_motor",
            units: 1,
          },
        ],
      },
    });
    expect(result.ok).toBe(false);
    expect(result.validationIssues.map((entry) => entry.ruleId)).toContain(
      "engine.selection_price_input.mismatch",
    );
  });

  it("requires and prices the complete source-derived Honeycomb Smart motor BOM", () => {
    const motorization = [
      {
        groupId: "smart_motorization",
        optionId: "motor",
        role: "base_motor" as const,
        units: 1,
      },
      {
        groupId: "smart_motorization",
        optionId: "wireless_charging_wand",
        role: "power_supply" as const,
        units: 1,
      },
      {
        groupId: "smart_motorization",
        optionId: "basic_remote_black",
        role: "controller" as const,
        units: 1,
      },
    ];
    const context = selection(
      "honeycomb",
      "honeycomb_3_8in_cordless_single_and_3_4in_single",
      {
        mount_type: "Inside Mount",
        application: "Standard Horizontal",
        lift_system: "Norman Smart Motorized Bottom Up",
        cell_size: '3/8" Single Cell',
        fabric_collection: "Light Filtering",
        fabric_color_code: "C7015K",
        motor_type:
          "Norman Smart Rechargeable Battery with Wireless Charging Wand",
        motor_position: "Right",
        remote_type: "Basic Remote",
        hub_required: false,
        motorization_selections: motorization,
      },
    );

    const omittedWand = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        motorization: [
          { groupId: "smart_motorization", optionId: "motor", units: 1 },
          {
            groupId: "smart_motorization",
            optionId: "basic_remote_black",
            units: 1,
          },
        ],
      },
    });
    expect(omittedWand.ok).toBe(false);
    expect(omittedWand.validationIssues.map((entry) => entry.ruleId)).toContain(
      "engine.selection_price_input.mismatch",
    );

    const priced = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        motorization: motorization.map(({ groupId, optionId, units }) => ({
          groupId,
          optionId,
          units,
        })),
      },
    });
    expect(priced.ok, JSON.stringify(priced, null, 2)).toBe(true);
    if (!priced.ok) return;
    expect(priced.surchargeLines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "motor:smart_motorization:motor",
          amount: 482,
        }),
        expect.objectContaining({
          id: "motor:smart_motorization:wireless_charging_wand",
          amount: 428,
        }),
        expect.objectContaining({
          id: "motor:smart_motorization:basic_remote_black",
          amount: 75,
        }),
      ]),
    );
    expect(priced.components).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          category: "operating_system",
          priceLineId: "motor:smart_motorization:motor",
        }),
        expect.objectContaining({
          category: "accessory",
          priceLineId: "motor:smart_motorization:wireless_charging_wand",
        }),
        expect.objectContaining({
          category: "accessory",
          priceLineId: "motor:smart_motorization:basic_remote_black",
        }),
      ]),
    );
  });

  it("represents Roman AutoWand as the operating charge and its allocated charging kit as included", () => {
    const canonical = [
      {
        groupId: "autowand",
        optionId: "autowand",
        role: "base_motor" as const,
        units: 1,
      },
    ];
    const context = selection(
      "roman",
      "roman_cordless_usa_price_group_2_pg2",
      {
        mount_type: "Inside Mount",
        shade_type: "Single",
        lift_system: "Motorized",
        fold_style: "Flat Fold without Seams",
        fabric_collection: "Alma",
        fabric_color_code: "F1621",
        lining: "Translucent",
        fabric_orientation: "Standard / Non-Railroaded",
        seaming: "No Seams",
        motor_type: "AutoWand",
        motor_position: "Right",
        hub_required: false,
        motorization_selections: canonical,
      },
    );
    const priced = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
        motorization: [
          { groupId: "autowand", optionId: "autowand", units: 1 },
        ],
      },
    });
    expect(priced.ok, JSON.stringify(priced, null, 2)).toBe(true);
    if (!priced.ok) return;
    expect(priced.surchargeLines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "motor:autowand:autowand",
          amount: 166,
        }),
      ]),
    );
    expect(priced.components).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          category: "operating_system",
          priceLineId: "motor:autowand:autowand",
        }),
        expect.objectContaining({
          id: "accessory:autowand_included_charging_kit",
          status: "included",
          customerAmount: 0,
          source: expect.objectContaining({ page: 80 }),
        }),
      ]),
    );
  });

  it("preserves the separate Onyx U.S. Made Vinyl rate but fails closed on incomplete restrictions", () => {
    const context = selection(
      "onyx_shutters",
      "onyx_us_made_vinyl",
      {},
      { widthInches: 24, heightInches: 36 },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
      includeInternalCost: true,
    });
    expect(result).toMatchObject({
      ok: false,
      validationStatus: "blocked",
      productStatus: "restriction_source_incomplete",
    });
    expect(result.validationIssues.map((entry) => entry.ruleId)).toContain(
      "onyx.source.current_effective_revision_missing",
    );
    expect(result.validationIssues.map((entry) => entry.ruleId)).toContain(
      "onyx.price.portal_source_conflict",
    );

    const pinnedRate = priceDealerNetDesign({
      productId: context.productId,
      programId: context.programId ?? undefined,
      widthInches: context.widthInches,
      heightInches: context.heightInches,
    });
    expect(pinnedRate).toMatchObject({
      ok: true,
      billableSqft: 8,
      dealerNetUnitCost: 108.8,
    });
    expect(priceDesign({
      productId: context.productId,
      programId: context.programId ?? undefined,
      widthInches: context.widthInches,
      heightInches: context.heightInches,
    })).toMatchObject({
      ok: true,
      base: 256,
      billableSqft: 8,
    });
  });

  it("keeps measured Onyx dimensions in the selection and derives only the engine price input", () => {
    const context = selection(
      "onyx_shutters",
      "vinyl",
      {
        material: "Vinyl",
        order_type: "standard",
        measurement_basis: "window_size",
        mount_type: "outside",
        frame_type: "Decor Frame 2",
        frame_source_code: "Decor 2",
        frame_sides: 3,
      },
      { widthInches: 30, heightInches: 72 },
    );
    const measuredInput = {
      productId: context.productId,
      programId: context.programId ?? undefined,
      widthInches: context.widthInches,
      heightInches: context.heightInches,
    };

    expect(authoritativePriceInputForSelection(context, measuredInput)).toMatchObject({
      widthInches: 35.5,
      heightInches: 74.75,
    });
    expect(context).toMatchObject({ widthInches: 30, heightInches: 72 });

    const callerExpanded = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        ...measuredInput,
        widthInches: 35.5,
        heightInches: 74.75,
      },
    });
    expect(callerExpanded.ok).toBe(false);
    expect(callerExpanded.validationIssues.map((issue) => issue.ruleId)).toContain(
      "engine.selection_price_input.mismatch",
    );

    const profileDerived = {
      ...context,
      configuration: {
        ...context.configuration,
        mount_type: "inside",
        frame_type: "VZ Fine",
        frame_source_code: "VZ Fine",
      },
    };
    expect(authoritativePriceInputForSelection(profileDerived, measuredInput)).toMatchObject({
      widthInches: 32,
      heightInches: 73,
    });
  });

  it("derives Norman frame-adjusted square footage only inside the pricing engine", () => {
    const context = selection(
      "norman_shutters",
      "woodlore",
      {
        measurement_basis: "window_size",
        mount_type: "inside",
        frame_type: '3" Crown Z Frame',
        frame_sides: 4,
      },
      { widthInches: 30, heightInches: 60 },
    );
    const measuredInput = {
      productId: context.productId,
      programId: context.programId ?? undefined,
      widthInches: context.widthInches,
      heightInches: context.heightInches,
    };

    expect(authoritativePriceInputForSelection(context, measuredInput)).toMatchObject({
      widthInches: 34.5,
      heightInches: 64.5,
    });
    expect(context).toMatchObject({ widthInches: 30, heightInches: 60 });
  });

  it("keeps Polar component pricing customer-safe", () => {
    const context = selection(
      "polar_interior_roller",
      "group_2",
      POLAR_INTERIOR_MANUAL_CONFIGURATION,
      { widthInches: 30, heightInches: 48 },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
      includeInternalCost: true,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const componentTemplate = result.components[0];
    expect(componentTemplate).toBeDefined();
    if (!componentTemplate) return;
    const retailProbe: QuoteV2PriceSuccess = {
      ...result,
      components: [
        {
          ...componentTemplate,
          id: "probe:fixed",
          category: "accessory",
          label: "Fixed option",
          status: "priced",
          basis: "flat",
          selectionBindings: [],
          catalogAmount: 8,
          wholesaleAmount: 4,
          customerAmount: 20,
          units: 1,
          billingScope: "per_window",
          priceLineId: "probe:fixed",
        },
        {
          ...componentTemplate,
          id: "probe:percent",
          category: "accessory",
          label: "Percentage option",
          status: "priced",
          basis: "percent",
          selectionBindings: [],
          catalogAmount: 15,
          wholesaleAmount: 7.5,
          customerAmount: 37.5,
          units: 1,
          billingScope: "per_window",
          priceLineId: "probe:percent",
        },
        {
          ...componentTemplate,
          id: "probe:quantity",
          category: "accessory",
          label: "Multi-unit option",
          status: "priced",
          basis: "flat",
          selectionBindings: [],
          catalogAmount: 14,
          wholesaleAmount: 7,
          customerAmount: 35,
          units: 2,
          billingScope: "per_window",
          priceLineId: "probe:quantity",
        },
      ],
      componentTotals: {
        catalogPerWindow: 37,
        wholesalePerWindow: 18.5,
        customerPerWindow: 92.5,
        catalogOncePerLine: 0,
        wholesaleOncePerLine: 0,
        customerOncePerLine: 0,
      },
      surchargeLines: [
        {
          id: "probe:fixed",
          label: "Fixed option",
          amount: 20,
          wholesaleAmount: 4,
          kind: "flat",
          detail: "$8 fixed source charge",
        },
        {
          id: "probe:percent",
          label: "Percentage option",
          amount: 37.5,
          wholesaleAmount: 7.5,
          kind: "percent",
          detail: "15% of source base ($100)",
        },
        {
          id: "probe:quantity",
          label: "Multi-unit option",
          amount: 35,
          wholesaleAmount: 7,
          kind: "flat",
          detail: "$7 x 2 sides",
        },
      ],
    };

    const customer = toCustomerQuotePriceResult(retailProbe) as {
      base: number;
      unitPrice: number;
      total: number;
      components: Array<Record<string, unknown>>;
      componentTotals: Record<string, number>;
      surchargeLines: Array<Record<string, unknown>>;
    };
    expect(customer).toMatchObject({
      base: result.base,
      unitPrice: result.unitPrice,
      total: result.total,
      componentTotals: {
        customerPerWindow: 92.5,
        customerOncePerLine: 0,
      },
    });
    expect(customer.components).toEqual([
      expect.objectContaining({
        id: "probe:fixed",
        basis: "flat",
        customerAmount: 20,
        units: 1,
      }),
      expect.objectContaining({
        id: "probe:percent",
        basis: "percent",
        customerAmount: 37.5,
        units: 1,
      }),
      expect.objectContaining({
        id: "probe:quantity",
        basis: "flat",
        customerAmount: 35,
        units: 2,
      }),
    ]);
    expect(customer.surchargeLines).toEqual([
      {
        id: "probe:fixed",
        label: "Fixed option",
        amount: 20,
        kind: "flat",
      },
      {
        id: "probe:percent",
        label: "Percentage option",
        amount: 37.5,
        kind: "percent",
      },
      {
        id: "probe:quantity",
        label: "Multi-unit option",
        amount: 35,
        kind: "flat",
      },
    ]);

    const customerJson = JSON.stringify(customer);
    expect(customerJson).not.toContain("$");
    expect(customerJson).not.toMatch(/source (base|charge)/i);
    expect(customer.surchargeLines.every((line) => !("detail" in line))).toBe(
      true,
    );
    expect(retailProbe.surchargeLines.map((line) => line.detail)).toEqual([
      "$8 fixed source charge",
      "15% of source base ($100)",
      "$7 x 2 sides",
    ]);
    expect(JSON.stringify(createImmutablePriceSnapshot(retailProbe))).not.toContain(
      "$",
    );
  });

  it("preserves measured geometry in customer snapshots", () => {
    const context = selection(
      "polar_interior_roller",
      "group_2",
      POLAR_INTERIOR_MANUAL_CONFIGURATION,
      { widthInches: 30, heightInches: 48 },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const onyxProbe: QuoteV2PriceSuccess = {
      ...result,
      productId: "onyx_shutters",
      matchedWidth: 35.5,
      matchedHeight: 74.75,
      measuredWidthInches: 30,
      measuredHeightInches: 72,
      sqft: 18.4184,
      billableSqft: 18.4184,
      validationIssues: [
        ...result.validationIssues,
        {
          severity: "auto_derive",
          ruleId: "onyx.measurement.window_size_pricing_dimensions",
          source: {
            sourceId: "onyx-reference-guide-2020-2021",
            fileName: "OnyxProgramBinder2020 (1).pdf",
            revision: "2017 Reference Menu; PDF modified 2020-11-16",
            effectiveDate: null,
            sha256: "eafb25916b3ff57947596206f05bae4867a7e95d6d46d9c58e2ffd030891f26b",
            page: 13,
          },
          selectedValues: {
            measured_width_inches: 30,
            measured_height_inches: 72,
          },
          explanation: "Test-only source-backed internal pricing derivation.",
          derivedValues: {
            pricing_width_inches: 35.5,
            pricing_height_inches: 74.75,
          },
        },
      ],
    };
    const customer = toCustomerQuotePriceResult(onyxProbe);
    expect(customer).toMatchObject({
      matchedWidth: 30,
      matchedHeight: 72,
    });
    expect(customer).not.toHaveProperty("sqft");
    expect(customer).not.toHaveProperty("billableSqft");
    const snapshot = createImmutablePriceSnapshot(onyxProbe);
    expect(snapshot.pricingDerivations).toMatchObject([
      {
        ruleId: "onyx.measurement.window_size_pricing_dimensions",
        source: { sourceId: "onyx-reference-guide-2020-2021", page: 13 },
        derivedValues: {
          pricing_width_inches: 35.5,
          pricing_height_inches: 74.75,
        },
      },
    ]);
    expect(snapshot.retail).toMatchObject({
      matchedWidth: 30,
      matchedHeight: 72,
    });
    expect(snapshot.retail).not.toHaveProperty("sqft");
    expect(snapshot.retail).not.toHaveProperty("billableSqft");
  });

  it("keeps Polar internal costs out of customer projections and snapshots", () => {
    const context = selection(
      "polar_interior_roller",
      "group_2",
      POLAR_INTERIOR_MANUAL_CONFIGURATION,
      { widthInches: 30, heightInches: 48 },
    );
    const result = priceQuoteV2Selection({
      selection: context,
      priceInput: {
        productId: context.productId,
        programId: context.programId ?? undefined,
        widthInches: context.widthInches,
        heightInches: context.heightInches,
      },
      includeInternalCost: true,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const customer = toCustomerQuotePriceResult(result);
    const serialized = JSON.stringify(customer);
    expect(serialized).not.toMatch(
      /wholesale|internalCost|costStatus|freightAllocated|processingFee|landedCost/i,
    );
    expect(serialized).not.toContain("66.6");
    expect(serialized).not.toContain("2.5");

    const snapshot = createImmutablePriceSnapshot(result);
    expect(snapshot.selectionFingerprint).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(JSON.stringify(snapshot)).not.toMatch(
      /wholesale|internalCost|costStatus|processingFee/i,
    );
    expect(Object.isFrozen(snapshot)).toBe(true);
  });
});
