import { BASE_CONFIGURATION_VERSION } from './base-configuration';
import { withBaseShutterTilt } from './base-shutter-tilt';
import { baseConfigurationIssues, restoreBaseSizeIssues } from './base-configuration-validation';
import { SUNDANCE_RETAIL_PRODUCTS, priceSundanceRetail, sundanceRetailComponentInputs } from "./sundance-retail";
import { SMARTDRAPE_REPLACEMENT } from "../quote/norman-smartdrape-replacement";
import { priceSmartdrapeReplacement } from "./norman-smartdrape-replacement";
import { isRomanAncillary } from "../quote/norman-roman-ancillary";
import { priceRomanAncillary } from "./norman-roman-ancillary";
import { smartfoldHasDocumentedQuotePricingBranch, smartfoldQuotePricingExceptions } from './norman-smartfold-eligibility';
import { onyxPolyH3, withOnyxPolyH3Surcharges, ONYX_POLY_H3_SOURCE, ONYX_POLY_H3_SURCHARGE_ID } from './onyx-poly-h3';
import { rollerLightGuard } from "./norman-roller-light-guard";
import { rollerPoles } from "./norman-roller-poles";
import { rollerAccessories } from "./norman-roller-accessories";
import { rollerMotorizationForSelection } from "./norman-roller-panel";
import { rollerHardware } from "./norman-roller-hardware";
import { romanHardware } from "./norman-roman-hardware";
import { woodComponents, woodValancePriceWidth } from "./norman-wood";
import { citylightsComponents } from "./norman-citylights";
import { ultimateFauxComponents } from "./norman-ultimate-faux";
import instantQuotePolicy from "@/lib/instant-quote/805-pricing-policy.json";
import { smartprivacyComponents } from "./norman-smartprivacy";
import { honeycombHardware } from "./norman-honeycomb-hardware";
import { verticalHoneycombHardware } from "./norman-honeycomb-vertical";
import { smartdrapeVanePacks } from "./norman-smartdrape-vane-packs";
import { honeycombDualFabrics, honeycombFabricHasPremium } from "./norman-honeycomb-dual";
import { findHoneycombColor } from "./catalog";
import { smartdrapeHardware } from "./norman-smartdrape-hardware";
import { perfectsheerValance, perfectsheerCommon, perfectsheerValancePriceWidth } from "./norman-perfectsheer-valance";
import { perfectsheerHardware } from "./norman-perfectsheer-hardware";
import { smartfoldValance, smartfoldCommonValance, smartfoldValancePriceWidth } from "./norman-smartfold-valance";
import { synchronyBracketCount } from "@/lib/quote/norman-synchrony";
import { smartfoldHardware, smartfoldAccessorySelections } from "./norman-smartfold-hardware";
import { CITYLIGHTS_FINISH_BY_CODE, WOOD_DESIGNER_CODES, WOOD_PREMIUM_CODES } from "@/lib/quote/norman-current-assortment";
import { romanComponentWidths } from "./norman-assemblies";
import { calculateCustomerCharges, customerPhysicalUnits, type CustomerCharges } from "@/lib/quote/customer-charges";
import {
  catalog,
  findProductSurcharge,
  getProduct,
  getProgram,
} from "@/lib/quote/catalog";
import type { CatalogProduct, CatalogProgram } from "@/lib/quote/catalog/types";
import {
  priceDealerNetDesign,
  priceDesign,
  type PriceBreakdown,
  type PriceFailure,
  type PriceInput,
  type PriceLine,
  type PriceResult,
  type SurchargeSelection,
} from "@/lib/quote/pricing";
import { deriveAutomaticSurcharges } from "@/lib/quote/automatic-surcharges";
import {
  createSelectionFingerprint,
  hasHardBlock,
  isProductRuleStatusSendable,
  type ISODate,
  type ProductRuleStatus,
  type SelectionContext,
  type SelectionRecord,
  type ValidationIssue,
} from "./core";
import {
  NORMAN_805_DEALER_POLICY,
  normanDealerScheduleForSelection,
} from "./norman-dealer-policy";
import { resolveNormanShutterWindowSizePricing } from "./norman-shutter-pricing-size";
import { resolveOnyxWindowSizePricing } from "./onyx-pricing-size";
import { productRuleStatusForSelection, validateSelection } from "./rules";
import { GRID_OPTION_QUOTING_EFFECTIVE_FROM, quotePricingValidationIssues } from './quote-pricing-policy';
import { sourceProvenance, type SourceManifestId } from "./source-manifest";
import { rollerMotorChargeForPowerConfiguration } from "./roller-motor";
import {
  canonicalMotorizationPriceSelections,
} from "./roller-motor-contract";
import { canonicalNormanShadeMotorizationSelectionsFromConfiguration } from "./norman-shade-motorization";
import { rollerComponentOrderWidthsForPricing } from "./roller-matrix";
import {
  buildAuthoritativePriceComponents,
  type AuthoritativePriceComponent,
  type AuthoritativePriceComponentTotals,
  type PriceComponentBaseline,
  type PriceComponentBasis,
  type PriceComponentOptionInput,
} from "./price-components";

export type QuoteV2ValidationStatus = "valid" | "blocked";

export type QuoteV2InternalProductCost = {
  basis: "catalog_factor" | "dealer_net";
  effectiveDealerFactor?: number;
  dealerPolicyId?: string;
  dealerPolicyFixtureId?: string;
  productCostUnit: number;
  productCostTotal: number;
  freightAllocated: number;
  oversizeAllocated: number;
  processingFeeAllocated: number;
  landedCostTotal: number;
  freightStatus: "published" | "estimated" | "unresolved" | "not_applicable";
};

export type QuoteV2DealerPolicySnapshot = Readonly<{
  policyId: string;
  fixtureId: string;
  effectiveDealerFactor: number;
  /** Deterministic signature of every current cost-policy term. */
  revision: string;
}>;

export type QuoteV2ResultMetadata = {
  catalogVersion: string;
  catalogAsOf: string;
  selectionFingerprint: string;
  /** Customer-opening dimensions, kept distinct from any pricing footprint. */
  measuredWidthInches: number;
  measuredHeightInches: number;
  productStatus: ProductRuleStatus;
  validationStatus: QuoteV2ValidationStatus;
  validationIssues: readonly ValidationIssue[];
  pricedSelectionFingerprint: string | null;
  pricedCatalogVersion: string | null;
  internalCost?: QuoteV2InternalProductCost;
};

export type QuoteV2PriceSuccess = PriceBreakdown &
  QuoteV2ResultMetadata & {
    customerCharges?: CustomerCharges;
    components: readonly AuthoritativePriceComponent[];
    componentTotals: AuthoritativePriceComponentTotals;
  };
export type QuoteV2PriceFailure = PriceFailure & QuoteV2ResultMetadata & {
  /** Set only when live lookup is on and this line has no recorded site or manual price. */
  blocked?: "live_lookup_required" | "no_site_price";
};
export type QuoteV2PriceResult = QuoteV2PriceSuccess | QuoteV2PriceFailure;

export const LIVE_LOOKUP_VENDORS = ["norman", "onyx", "sundance", "lotus"] as const;
export type LiveLookupVendor = (typeof LIVE_LOOKUP_VENDORS)[number];

export type QuoteV2PriceRequest = {
  selection: SelectionContext;
  priceInput: PriceInput;
  includeInternalCost?: boolean;
  /** Quote pricing is independent of fabrication/installation readiness. */
  validationPurpose?: 'quote' | 'order';
  /** Enabled by explicit draft pricing, never by loading a saved quote. */
  applyCustomerCharges?: boolean;
  /** Quote-wide rules already evaluated against exactly one selected design per line. */
  additionalValidationIssues?: readonly ValidationIssue[];
  /**
   * When a vendor switch is on, catalog pricing must not set that vendor's price.
   * Omitted or all-false leaves the catalog result unchanged.
   */
  liveLookup?: {
    switches?: Partial<Record<LiveLookupVendor, boolean>>;
    priceSource?: "live_site" | "manual_no_source" | null;
  };
};

const CUSTOMER_PRICING_FAILURE_MESSAGE =
  "Pricing is currently unavailable for this selection. Please review the configuration or contact us for assistance.";
/**
 * Norman Ultimate faux wood and SmartPrivacy: grid x dealer factor x margin
 * (Mike, 2026-12-16). The factor is the shared 805 pricing policy value. The
 * quote screen has no margin control, so it uses the margin Mike and Jessica
 * set on most quotes; the Quoter's instant-price route takes any allowed margin.
 */
export const NORMAN_BLIND_GRID_DEALER_FACTOR: number =
  instantQuotePolicy.dealerFactors.norman.shadesAndBlinds;
export const NORMAN_BLIND_GRID_SCREEN_MARGIN = 2.5;
const SOURCE_COST_PLUS_PRODUCTS = new Set([
  "faux_wood",
  "smartprivacy_faux",
]);

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function moneyCents(value: number): number {
  return Math.round(value * 100);
}

function moneyFromCents(value: number): number {
  return Math.round(value) / 100;
}

function multiplyMoney(value: number, multiplier: number): number {
  return moneyFromCents(Math.round(moneyCents(value) * multiplier));
}

function sumMoney(values: readonly number[]): number {
  return moneyFromCents(
    values.reduce((total, value) => total + moneyCents(value), 0),
  );
}

function currentNormanDealerPolicyRevision(
  effectiveDealerFactor: number,
): string {
  return JSON.stringify({
    policyId: NORMAN_805_DEALER_POLICY.id,
    verifiedOn: NORMAN_805_DEALER_POLICY.verifiedOn,
    fixtureId: NORMAN_805_DEALER_POLICY.runtimeVerification.fixtureId,
    effectiveDealerFactor,
    freight: NORMAN_805_DEALER_POLICY.freight,
    processingFee: NORMAN_805_DEALER_POLICY.processingFee,
  });
}

export function dealerPolicySnapshotFromPriceResult(
  result: QuoteV2PriceResult,
): QuoteV2DealerPolicySnapshot | null {
  if (!result.ok || !result.internalCost) return null;
  const { dealerPolicyId, dealerPolicyFixtureId, effectiveDealerFactor } =
    result.internalCost;
  if (
    !dealerPolicyId ||
    !dealerPolicyFixtureId ||
    typeof effectiveDealerFactor !== "number" ||
    !Number.isFinite(effectiveDealerFactor)
  ) {
    return null;
  }
  return Object.freeze({
    policyId: dealerPolicyId,
    fixtureId: dealerPolicyFixtureId,
    effectiveDealerFactor,
    revision: currentNormanDealerPolicyRevision(effectiveDealerFactor),
  });
}

/**
 * Allocate one portal-rounded group back to its source lines without losing a
 * penny. Each exact fractional-cent share is floored first; remaining cents go
 * to the largest fractional remainders, with original source order as the
 * stable tie-breaker. The output order always matches the input order.
 */
function allocateRoundedMoneyGroup(
  sourceAmounts: readonly number[],
  multiplier: number,
): number[] {
  if (sourceAmounts.length === 0) return [];
  const scale = 1_000_000;
  const scaledMultiplier = Math.round(multiplier * scale);
  const exactNumerators = sourceAmounts.map(
    (amount) => moneyCents(amount) * scaledMultiplier,
  );
  const allocatedCents = exactNumerators.map((numerator) =>
    Math.floor(numerator / scale),
  );
  const targetCents = Math.round(
    exactNumerators.reduce((total, numerator) => total + numerator, 0) /
      scale,
  );
  let centsRemaining =
    targetCents -
    allocatedCents.reduce((total, amount) => total + amount, 0);
  const priority = exactNumerators
    .map((numerator, index) => ({
      index,
      remainder: numerator % scale,
    }))
    .sort(
      (left, right) =>
        right.remainder - left.remainder || left.index - right.index,
    );
  for (let index = 0; index < centsRemaining; index += 1) {
    allocatedCents[priority[index].index] += 1;
  }
  return allocatedCents.map(moneyFromCents);
}

function catalogLinesWithPortalGroupedRounding(
  lines: readonly PriceLine[],
  product: CatalogProduct,
  effectiveDealerFactor: number,
): PriceLine[] {
  if (lines.length === 0) return [];
  const wholesaleAmounts = Array<number>(lines.length).fill(0);
  const indexesByFactor = new Map<number, number[]>();
  lines.forEach((line, index) => {
    // Published freight and other explicitly factored charges retain their
    // documented factor. Product options and motorization inherit the current
    // account schedule selected through the existing interface.
    const factor =
      findProductSurcharge(product, line.id)?.dealerFactor ??
      effectiveDealerFactor;
    const indexes = indexesByFactor.get(factor) ?? [];
    indexes.push(index);
    indexesByFactor.set(factor, indexes);
  });
  for (const [factor, indexes] of indexesByFactor) {
    const allocation = allocateRoundedMoneyGroup(
      indexes.map((index) => lines[index].amount),
      factor,
    );
    indexes.forEach((lineIndex, allocationIndex) => {
      wholesaleAmounts[lineIndex] = allocation[allocationIndex];
    });
  }

  return lines.map((line, index) => ({
    ...line,
    wholesaleAmount: wholesaleAmounts[index],
  }));
}

function metadata(
  selection: SelectionContext,
  productStatus: ProductRuleStatus,
  issues: readonly ValidationIssue[],
  priced: boolean,
): QuoteV2ResultMetadata {
  const fingerprint = createSelectionFingerprint(selection);
  return {
    catalogVersion: selection.catalogVersion,
    catalogAsOf: selection.catalogAsOf,
    selectionFingerprint: fingerprint,
    measuredWidthInches: selection.widthInches,
    measuredHeightInches: selection.heightInches,
    productStatus,
    validationStatus:
      hasHardBlock(issues) || !isProductRuleStatusSendable(productStatus) ? "blocked" : "valid",
    validationIssues: issues,
    pricedSelectionFingerprint: priced ? fingerprint : null,
    pricedCatalogVersion: priced ? selection.catalogVersion : null,
  };
}

function validationFailure(
  selection: SelectionContext,
  productStatus: ProductRuleStatus,
  issues: readonly ValidationIssue[],
): QuoteV2PriceFailure {
  const firstBlock = issues.find((entry) => entry.severity === "hard_block");
  const statusMessage = !isProductRuleStatusSendable(productStatus)
    ? `Product status '${productStatus}' is not customer-sendable.`
    : null;
  return {
    ok: false,
    code:
      productStatus === "unavailable"
        ? "PRODUCT_UNAVAILABLE"
        : productStatus === "manual_quote_required"
          ? "MANUAL_PRICE_REQUIRED"
          : "CONFIGURATION_INCOMPLETE",
    error:
      firstBlock?.explanation ??
      statusMessage ??
      "This configuration is incomplete or unsupported by the authoritative source.",
    warnings: issues.filter((entry) => entry.severity === "warning").map((entry) => entry.explanation),
    ...metadata(selection, productStatus, issues, false),
  };
}

function contractSourceId(productId: string): SourceManifestId {
  if (productId.startsWith("lotus_")) return "lotus-west-a26-v1";
  if (productId.startsWith("polar_")) {
    return "polar-shades-dealer-book-current-2026-07-18";
  }
  if (productId === "onyx_shutters") return "onyx-reference-guide-2020-2021";
  return "norman-retail-guide-2026-07";
}

type ContractSurchargeSelection = {
  id: string;
  billingScope?: "once_per_line";
  units: number;
};

function positiveWholeUnits(value: unknown): number | null {
  const units = value == null ? 1 : Number(value);
  return Number.isInteger(units) && units > 0 ? units : null;
}

function normalizedAutomaticDetail(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  // The existing Roller interface stores the visible label `Smart Release`,
  // while the source catalog uses the canonical key `smartrelease`. Treat the
  // two spellings as the same configuration so the required operating charge
  // is derived by the backend instead of relying on a manual surcharge.
  return normalized === "smart_release" ? "smartrelease" : normalized;
}

type CanonicalRollerValance =
  | "square_fascia"
  | "plain_curved_fascia"
  | "curved_fascia_with_fabric"
  | "fabric_valance_3_1_2"
  | "fabric_valance_4_1_2"
  | "fabric_valance_6"
  | "fabric_valance_8"
  | "modern_wood_valance_4_1_2"
  | "cassette"
  | "none";

function canonicalRollerValance(value: unknown): CanonicalRollerValance | null {
  const normalized = normalizedAutomaticDetail(value);
  if (typeof normalized !== "string" || !normalized) return null;
  switch (normalized) {
    case "square_fascia":
      return "square_fascia";
    case "curved_fascia":
    case "plain_curved_fascia":
      return "plain_curved_fascia";
    case "curved_fascia_with_fabric":
      return "curved_fascia_with_fabric";
    case "fabric_valance":
    case "3_1_2_fabric_valance":
    case "fabric_valance_3_1_2":
      return "fabric_valance_3_1_2";
    case "4_1_2_fabric_valance":
    case "fabric_valance_4_1_2":
      return "fabric_valance_4_1_2";
    case "6_fabric_valance":
    case "fabric_valance_6":
      return "fabric_valance_6";
    case "8_fabric_valance":
    case "fabric_valance_8":
      return "fabric_valance_8";
    case "wood_valance":
    case "4_1_2_modern_wood_valance":
    case "modern_wood_valance_4_1_2":
      return "modern_wood_valance_4_1_2";
    case "cassette":
      return "cassette";
    case "none":
    case "no_valance":
    case "no_top_treatment":
    case "lightguard_360_housing":
      return "none";
    default:
      return null;
  }
}

function reconciledRollerValance(
  topTreatmentValue: unknown,
  valanceValue: unknown,
): CanonicalRollerValance | null {
  const topTreatment = normalizedAutomaticDetail(topTreatmentValue);
  const selectedValance = canonicalRollerValance(valanceValue);
  if (typeof topTreatment !== "string" || !topTreatment) {
    return selectedValance;
  }

  // The top-treatment class governs which exact dependent options remain
  // valid. Preserve a compatible exact subtype; replace a stale incompatible
  // value with the documented default for the newly selected class.
  switch (topTreatment) {
    case "no_top_treatment":
    case "lightguard_360_housing":
      return "none";
    case "square_fascia":
      return "square_fascia";
    case "curved_fascia":
      return selectedValance === "plain_curved_fascia" ||
        selectedValance === "curved_fascia_with_fabric"
        ? selectedValance
        : "plain_curved_fascia";
    case "fabric_valance":
      return selectedValance === "fabric_valance_3_1_2" ||
        selectedValance === "fabric_valance_4_1_2" ||
        selectedValance === "fabric_valance_6" ||
        selectedValance === "fabric_valance_8"
        ? selectedValance
        : "fabric_valance_3_1_2";
    case "wood_valance":
      return selectedValance === "modern_wood_valance_4_1_2"
        ? selectedValance
        : "modern_wood_valance_4_1_2";
    case "cassette":
      return "cassette";
    default:
      return canonicalRollerValance(topTreatment) ?? selectedValance;
  }
}

/**
 * Derive every configuration-implied surcharge from the same immutable V2
 * selection the rule engine validates. UI adapters may not omit or invent
 * these charges in a separate price payload.
 */
export function authoritativeAutomaticSurchargeSelections(
  selection: SelectionContext,
): SurchargeSelection[] {
  const details: Record<string, unknown> = Object.fromEntries(
    Object.entries(selection.configuration).map(([key, value]) => [
      key,
      normalizedAutomaticDetail(value),
    ]),
  );

  if (selection.productId === "roman" && /norman-roman-mounting-2026-09-20-r[456789]$/.test(selection.catalogVersion)) {
    // The saved configurator uses fold_style. Derive the guide charge from that
    // authoritative selection, superseding stale legacy surcharge aliases.
    delete details.roman_style;
    delete details.decorative_trim;
    if (details.fold_style === "soft_fold") details.roman_style = "soft_fold";
    if (details.fold_style === "edge_banded") details.decorative_trim = "edge_banding_border";
    if (details.fold_style === "ribbon_banded") details.decorative_trim = "ribbon_banding";
  }

  if (selection.productId === "roman" && /norman-roman-mounting-2026-09-20-r[56789]$/.test(selection.catalogVersion) && details.valance === "fabric_valance") {
    details.valance = "fabric";
  }

  if (selection.productId === "roller") {
    const application = String(
      details.roller_application ?? details.shade_type ?? "",
    );
    const componentCount =
      details.roller_coupling_count ??
      details.coupled_shade_count ??
      details.lightguard_360_shade_count;
    if (application === "dual_roller" || application === "dual_rollers") {
      details.shade_type = "dual_rollers";
    } else if (
      application === "coupled_shades" ||
      application === "independently_operated_coupled_shades"
    ) {
      details.shade_type = "coupled_shades";
      details.coupled_shade_count = componentCount;
    } else if (application === "lightguard_360_with_t_post") {
      details.shade_type = "lightguard_360_with_t_post";
      details.lightguard_360_shade_count = componentCount;
    } else if (application === "lightguard_360") {
      details.light_guard = "lightguard_360";
    }

    if (details.light_guard_rails === "yes" && !details.light_guard) {
      details.light_guard = "basic_light_guard";
    }
    if (details.premium_hardware === "yes") {
      details.hardware_type = "premium";
    }

    const valance = reconciledRollerValance(
      details.roller_top_treatment ?? details.top_treatment_class,
      details.valance,
    );
    if (valance) details.valance = valance;
  }

  const colorCode = String(selection.configuration.fabric_color_code ?? "").toUpperCase();
  if (selection.productId === "citylights_aluminum" && colorCode) {
    details.slat_finish = CITYLIGHTS_FINISH_BY_CODE[colorCode] ?? "standard";
    delete details.fabric_surcharge_id;
  }
  if (selection.productId === "wood_blinds" && colorCode) {
    details.color = WOOD_DESIGNER_CODES.some(c => c === colorCode) ? "designer" : WOOD_PREMIUM_CODES.some(c => c === colorCode) ? "premium" : "standard";
    delete details.fabric_surcharge_id;
  }
  if (selection.productId === "wood_blinds" && selection.catalogAsOf >= "2026-09-01") {
    const count = [details.wood_cutout_left_type, details.wood_cutout_right_type]
      .filter(kind => kind === "corner_bottom" || kind === "side_middle").length;
    // Charge measured sides, never a client-provided surcharge count.
    details.cut_out_sides = count === 2 ? "two" : count === 1 ? "one" : "none";
  }
  const vertical = verticalHoneycombHardware(selection);
  if (vertical) {
    delete details.shims; delete details.fabric_surcharge_id;
    details.shim_quantity = vertical.record.shimQuantity;
    details.shim = vertical.record.shimQuantity > 0;
  }
  const perfectsheer = perfectsheerHardware(selection);
  if (perfectsheer) {Object.assign(details,perfectsheer.surchargeDetails);delete details.shims;details.keystone_quantity=perfectsheerValance(selection)?.count??0;details.keystone=Number(details.keystone_quantity)>0;}
  const smartfold = smartfoldHardware(selection);
  if (smartfold) {
    Object.assign(details, smartfoldAccessorySelections(selection));
    details.shim_quantity = smartfold.record.shimQuantity ?? 0;
    details.shim = Number(details.shim_quantity) > 0;
    details.keystone_quantity = smartfoldValance(selection)?.active ? smartfoldValance(selection)?.count ?? 0 : 0;
    details.keystone = Number(details.keystone_quantity) > 0;
    delete details.shims;
  }
  if (selection.productId === "synchrony_vertical" && selection.catalogAsOf >= "2026-09-19" && selection.configuration.vertical_shim_layers != null) {
    const layers = Number(selection.configuration.vertical_shim_layers);
    details.shim_quantity = [0,1,2].includes(layers) ? synchronyBracketCount(selection.widthInches) * layers : 0;
    details.shim = Number(details.shim_quantity) > 0;
  }
  if (selection.productId === "smartdrape") {
    // Manual guide p21 and September motor guide p50 count brackets separately.
    const w = selection.widthInches;
    const motorized = /motor/i.test(String(selection.configuration.control_type ?? selection.configuration.lift_system ?? ""));
    const centerOpening = /center.?opening/i.test(String(selection.configuration.stack_option ?? ""));
    const secondBoundary = motorized ? centerOpening ? 94.25 : 94.5 : 94.375;
    details.aluminum_shim_quantity = w <= 72 ? 2 : w <= secondBoundary ? 3 : w <= 144 ? 4 : w <= 197.875 ? 6 : w <= 286.75 ? 9 : 12;
  }
  const sdHardware=smartdrapeHardware(selection);
  if(sdHardware){
    Object.assign(details,sdHardware.surchargeDetails);
    const pair=selection.configuration.smartdrape_pair_v1;
    if(pair&&typeof pair==="object"&&!Array.isArray(pair)&&(pair as SelectionRecord).chargeCenterKeystone===true){details.keystone_quantity=Number(details.keystone_quantity)+1;details.keystone=true;}
  }
  const sdExtras=smartdrapeVanePacks(selection);
  if(sdExtras)for(const key of Object.keys(details))if(key.startsWith("additional_vanes_pack_of_6_length_")||key==="additional_wand")delete details[key];
  const roller=rollerHardware(selection);
  const rollerExtras=rollerAccessories(selection);
  const rollerPoleExtras=rollerPoles(selection);
  const rollerGuard=rollerLightGuard(selection);
  const roman=romanHardware(selection);
  const romanHardwareIds=new Set(["magnetic_hold_down","pole_attachment_only","cordless_operating_pole","shim"]);
  const wood=woodComponents(selection);
  const woodIds=new Set(["designer_color","premium_color","shim","side_mount_bracket","valance_surcharge_designer_crown","valance_surcharge_contempo","cut_out","keystone"]);
  const citylights=citylightsComponents(selection);
  const citylightsIds=new Set(["shim","side_mount_bracket_available_in_2in_only","metallic_slats_matte_finishes_perforated_slats","2in_slats_smartprivacy_included_textured_slats","privacy","micro_1_2in_slats"]);
  const ultimateFaux = ultimateFauxComponents(selection);
  const ultimateFauxIds = new Set(["printed_color", "shim", "side_mount_bracket", "valance_surcharge", "cut_out", "keystone"]);
  const smartprivacy = smartprivacyComponents(selection);
  const smartprivacyIds = new Set(["printed_colors", "shim", "side_mount_bracket", "valance"]);
  const hcHardware = honeycombHardware(selection);
  const hcHardwareIds = new Set(["side_mount_bracket", "shim", "lightguard_pole_attachment_only", "cut_out_cordless_operating_pole", "magnetic_hold_down"]);
  const currentHoneycomb = ["honeycomb", "vertical_honeycomb"].includes(selection.productId) && selection.catalogAsOf >= "2026-09-19";
  const hcPremiumId = selection.productId === "vertical_honeycomb" ? "room_darkening_sheer_fr_essentials_fabric_surcharge" : "room_darkening";
  const hcDual = honeycombDualFabrics(selection);
  const hcFront = currentHoneycomb ? findHoneycombColor(String(selection.configuration.fabric_collection ?? ""), String(selection.configuration.fabric_color_code ?? "")) : null;
  const hcPremium = hcDual ? hcDual.priceComponents.some(f=>f.premium) : hcFront ? honeycombFabricHasPremium(hcFront.family) : selection.configuration.base_configuration_version === BASE_CONFIGURATION_VERSION && selection.configuration.light_control === 'Room Darkening';
  return withBaseShutterTilt(selection, withOnyxPolyH3Surcharges(selection, [...deriveAutomaticSurcharges(selection.productId, details).filter(entry=>(!rollerGuard||!["basic_light_guard","premium_wood_light_guard"].includes(entry.id))&&(!rollerPoleExtras||!["additional_fiberglass_pole","pole_attachment_only","cordless_operating_pole_premium_hardware"].includes(entry.id))&&(!rollerExtras||entry.id!=="magnetic_hold_down")&&(!roller||!["shim","raceway"].includes(entry.id))&&(!roman||!romanHardwareIds.has(entry.id))&&(!wood||!woodIds.has(entry.id))&&(!citylights||!citylightsIds.has(entry.id))&&(!ultimateFaux||!ultimateFauxIds.has(entry.id))&&(!smartprivacy||!smartprivacyIds.has(entry.id))&&(!hcHardware||!hcHardwareIds.has(entry.id))&&(!currentHoneycomb||entry.id!==hcPremiumId)&&(!sdExtras||!entry.id.startsWith("additional_vanes_pack_of_6_length_")&&entry.id!=="additional_wand")),...(roller?.selections??[]),...(rollerExtras?.selections??[]),...(rollerPoleExtras?.selections??[]),...(rollerGuard?.selections??[]),...(roman?.surchargeSelections??[]),...(wood?.surchargeSelections??[]),...(citylights?.surchargeSelections??[]),...(ultimateFaux?.surchargeSelections??[]),...(smartprivacy?.surchargeSelections??[]),...(sdExtras?.selections??[]),...(hcHardware?.surchargeSelections??[]),...(currentHoneycomb&&hcPremium?[{id:hcPremiumId,units:1}]:[])].filter(entry => {
    const psCommon=perfectsheerCommon(selection);
    if(psCommon && psCommon.chargeSharedOptions !== true && ["wood_valance","3_1_2in_and_4_1_2in_fabric_valance","keystone"].includes(entry.id))return false;
    const common=smartfoldCommonValance(selection);
    return !common || common.chargeSharedOptions === true || !(/^smartfold_.*valance$/.test(entry.id) || entry.id === "basic_light_guard" || entry.id === "keystone");
  }).map(
    (entry) => ({ ...entry, units: entry.units ?? 1 }),
  )));
}

function surchargeContractIssues(
  selection: SelectionContext,
  input: PriceInput,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const source = sourceProvenance(contractSourceId(selection.productId));
  const product = getProduct(selection.productId);
  const automatic = authoritativeAutomaticSurchargeSelections(selection).map(
    (entry) => ({ ...entry, units: positiveWholeUnits(entry.units) ?? 1 }),
  );
  const automaticIds = new Set(automatic.map((entry) => entry.id));
  const actual: ContractSurchargeSelection[] = [];
  const actualIds = new Set<string>();
  const rawActual = input.surcharges as unknown;

  if (rawActual != null && !Array.isArray(rawActual)) {
    issues.push({
      severity: "hard_block",
      ruleId: "engine.surcharge.price_input_invalid",
      source,
      selectedValues: { surcharges: String(rawActual) },
      explanation:
        "The authoritative surcharge price input must be an array of exact catalog IDs and positive whole-number units.",
    });
  } else {
    for (const [index, entry] of (rawActual ?? []).entries()) {
      const id =
        entry && typeof entry === "object" && typeof entry.id === "string"
          ? entry.id.trim()
          : "";
      const units =
        entry && typeof entry === "object"
          ? positiveWholeUnits(entry.units)
          : null;
      if (!id || units === null) {
        issues.push({
          severity: "hard_block",
          ruleId: "engine.surcharge.price_input_invalid",
          source,
          selectedValues: {
            surchargeIndex: index,
            surchargeId: id || null,
            units:
              entry && typeof entry === "object"
                ? String(entry.units ?? 1)
                : null,
          },
          explanation:
            "Every priced surcharge must use one exact catalog ID and a positive whole-number unit count.",
        });
        continue;
      }
      if (actualIds.has(id)) {
        issues.push({
          severity: "hard_block",
          ruleId: "engine.surcharge.duplicate",
          source,
          selectedValues: { surchargeId: id },
          explanation:
            `Surcharge '${id}' was supplied more than once. V2 requires one canonical charge with its complete unit count.`,
        });
      }
      actualIds.add(id);
      actual.push({ id, units, ...(entry.billingScope != null ? {billingScope:entry.billingScope} : {}) });
      if (product && !findProductSurcharge(product, id)) {
        issues.push({
          severity: "hard_block",
          ruleId: "engine.surcharge.unsupported",
          source,
          selectedValues: { surchargeId: id, units },
          explanation:
            `Surcharge '${id}' is not a supported, source-priced option for ${product.name}. It cannot be silently omitted from a V2 quote.`,
        });
      }
    }
  }

  const rawSelected = selection.options.surcharges;
  if (rawSelected != null && !Array.isArray(rawSelected)) {
    issues.push({
      severity: "hard_block",
      ruleId: "engine.surcharge.selection_invalid",
      source,
      selectedValues: { surcharges: String(rawSelected) },
      explanation:
        "The selected V2 surcharges are malformed and cannot be authoritatively priced.",
    });
    return issues;
  }

  const selected: ContractSurchargeSelection[] = [];
  const selectedIds = new Set<string>();
  for (const [index, entry] of (rawSelected ?? []).entries()) {
    const id =
      entry && typeof entry === "object" && !Array.isArray(entry) &&
      typeof entry.id === "string"
        ? entry.id.trim()
        : "";
    const rawUnits =
      entry && typeof entry === "object" && !Array.isArray(entry)
        ? entry.units ?? entry.quantity
        : null;
    const units = positiveWholeUnits(rawUnits);
    if (!id || units === null) {
      issues.push({
        severity: "hard_block",
        ruleId: "engine.surcharge.selection_invalid",
        source,
        selectedValues: {
          surchargeIndex: index,
          surchargeId: id || null,
          units: rawUnits == null ? null : String(rawUnits),
        },
        explanation:
          "Every selected V2 surcharge must use one exact catalog ID and a positive whole-number quantity.",
      });
      continue;
    }
    if (selectedIds.has(id)) {
      issues.push({
        severity: "hard_block",
        ruleId: "engine.surcharge.duplicate",
        source,
        selectedValues: { surchargeId: id },
        explanation:
          `Surcharge '${id}' is selected more than once. V2 cannot merge duplicate option charges implicitly.`,
      });
    }
    selectedIds.add(id);
    selected.push({ id, units });
    if (automaticIds.has(id)) {
      issues.push({
        severity: "hard_block",
        ruleId: "engine.surcharge.automatic_manual_collision",
        source,
        selectedValues: { surchargeId: id, units },
        explanation:
          `Surcharge '${id}' is already required by the selected configuration and cannot also be entered manually.`,
      });
    }
    if (product && !findProductSurcharge(product, id)) {
      issues.push({
        severity: "hard_block",
        ruleId: "engine.surcharge.unsupported",
        source,
        selectedValues: { surchargeId: id, units },
        explanation:
          `Selected surcharge '${id}' is not supported by the source-priced ${product.name} catalog.`,
      });
    }
  }

  const normalized = (entries: readonly ContractSurchargeSelection[]) =>
    [...entries].sort((left, right) =>
      `${left.id}/${left.units}`.localeCompare(`${right.id}/${right.units}`),
    );
  const expected = normalized([
    ...automatic,
    ...selected.filter((entry) => !automaticIds.has(entry.id)),
  ]);
  const priced = normalized(actual);
  if (JSON.stringify(expected) !== JSON.stringify(priced)) {
    issues.push({
      severity: "hard_block",
      ruleId: "engine.surcharge.selection_price_input_mismatch",
      source,
      selectedValues: {
        expectedSurcharges: expected.map(
          (entry) => `${entry.id} x ${entry.units}`,
        ),
        pricedSurcharges: priced.map(
          (entry) => `${entry.id} x ${entry.units}`,
        ),
      },
      explanation:
        "The authoritative price input does not exactly match the configuration-derived and explicitly selected V2 surcharges.",
    });
  }

  return issues;
}

function priceInputContractIssues(
  selection: SelectionContext,
  input: PriceInput,
): ValidationIssue[] {
  const surchargeIssues = surchargeContractIssues(selection, input);
  const inputQuantity = Math.max(1, Math.floor(Number(input.quantity) || 1));
  const mismatches: Record<string, string | number | null> = {};
  if (input.honeycombFabricComponents !== undefined) mismatches.honeycombFabricComponents = "Honeycomb fabric grid components are derived by the server, never supplied by a caller.";
  if (input.productId !== selection.productId) {
    mismatches.productId = `${selection.productId} != ${input.productId}`;
  }
  if ((input.programId ?? null) !== selection.programId) {
    mismatches.programId = `${selection.programId ?? "null"} != ${input.programId ?? "null"}`;
  }
  if (input.widthInches !== selection.widthInches) {
    mismatches.widthInches = `${selection.widthInches} != ${input.widthInches}`;
  }
  if (input.heightInches !== selection.heightInches) {
    mismatches.heightInches = `${selection.heightInches} != ${input.heightInches}`;
  }
  if (selection.productId === "roller" || selection.productId === "roman") {
    const expectedComponentWidths =
      (selection.productId === "roman" ? romanComponentWidths(selection) : rollerComponentOrderWidthsForPricing(selection)) ?? [];
    const actualComponentWidths = Array.isArray(input.componentWidthsInches)
      ? input.componentWidthsInches.map(Number)
      : [];
    if (
      JSON.stringify(actualComponentWidths) !==
      JSON.stringify(expectedComponentWidths)
    ) {
      mismatches.componentWidthsInches = `expected [${expectedComponentWidths.join(
        ", ",
      )}], got [${actualComponentWidths.join(", ")}]`;
    }
  }
  if (selection.productId === "wood_blinds" && input.valanceWidthInches !== woodValancePriceWidth(selection)) mismatches.valanceWidthInches="Valance price width must match the server-derived wood common/custom valance.";
  if (selection.productId === "perfectsheer" && input.valanceWidthInches !== perfectsheerValancePriceWidth(selection)) mismatches.valanceWidthInches="Valance price width must match the server-derived common/custom valance.";
  if (selection.productId === "smartfold" && input.valanceWidthInches !== smartfoldValancePriceWidth(selection)) mismatches.valanceWidthInches="Valance price width must match the server-derived common/custom valance.";
  if (inputQuantity !== selection.quantity) {
    mismatches.quantity = `${selection.quantity} != ${inputQuantity}`;
  }
  const canonicalRollerMotorization =
    selection.productId === "roller"
      ? rollerMotorizationForSelection(selection)
      : null;
  const canonicalShadeMotorization =
    selection.productId === "honeycomb" || selection.productId === "roman" || selection.productId === "smartfold" || selection.productId === "perfectsheer"
      ? canonicalNormanShadeMotorizationSelectionsFromConfiguration(selection)
      : null;
  if (
    (selection.productId === "roller" && canonicalRollerMotorization) ||
    canonicalShadeMotorization
  ) {
    const normalizedSelections = (
      entries: readonly {
        groupId: string;
        optionId: string;
        units?: number;
        billingScope?: "once_per_line";
      }[],
    ) =>
      entries
        .map((entry) => ({
          groupId: entry.groupId,
          optionId: entry.optionId,
          units: Number(entry.units ?? 1),
          billingScope: entry.billingScope ?? "per_window",
        }))
        .sort((left, right) =>
          `${left.groupId}/${left.optionId}`.localeCompare(
            `${right.groupId}/${right.optionId}`,
          ),
        );
    const expectedMotorization = normalizedSelections(
      canonicalMotorizationPriceSelections(
        canonicalShadeMotorization ?? canonicalRollerMotorization!.selections,
      ),
    );
    const actualMotorization = normalizedSelections(input.motorization ?? []);
    if (
      JSON.stringify(actualMotorization) !==
      JSON.stringify(expectedMotorization)
    ) {
      mismatches.motorization = `expected canonical ${expectedMotorization
        .map(
          (entry) =>
            `${entry.groupId}/${entry.optionId} x ${entry.units}`,
        )
        .join(", ") || "none"}`;
    }
  } else if (
    selection.productId === "roller" &&
    String(selection.configuration.lift_system ?? "")
      .toLowerCase()
      .includes("motor")
  ) {
    const expectedCharge = rollerMotorChargeForPowerConfiguration(
      selection.configuration.roller_power_configuration,
    );
    const baseMotorOptionIds = new Set([
      "motor_rechargeable_battery_pack",
      "low_voltage_dc_motor",
      "motor",
      "autowand",
    ]);
    const chargedMotors = (input.motorization ?? []).filter((entry) =>
      baseMotorOptionIds.has(entry.optionId),
    );
    if (
      !expectedCharge ||
      chargedMotors.length !== 1 ||
      chargedMotors[0].groupId !== expectedCharge.groupId ||
      chargedMotors[0].optionId !== expectedCharge.optionId
    ) {
      mismatches.motorization = expectedCharge
        ? `expected ${expectedCharge.groupId}/${expectedCharge.optionId}`
        : "unsupported power configuration";
    }
  }
  if (Object.keys(mismatches).length === 0) return surchargeIssues;
  return [
    ...surchargeIssues,
    {
      severity: "hard_block",
      ruleId: "engine.selection_price_input.mismatch",
      source: sourceProvenance(contractSourceId(selection.productId)),
      selectedValues: mismatches,
      explanation:
        "The validated selection and price lookup inputs do not describe the same exact product, program, dimensions, and quantity.",
    },
  ];
}

function selectedNormanDealerFactor(
  selection: SelectionContext,
  product: CatalogProduct,
): number | null {
  if (product.manufacturer?.trim().toLowerCase() !== "norman") return null;
  return (
    normanDealerScheduleForSelection(
      selection.options.schedule_discount_percent,
    )?.effectivePortalFactor ?? null
  );
}

/**
 * Preserve authoritative source MSRP/list dollars while deriving protected
 * dealer cost with the selected manufacturer/account schedule.
 */
function catalogCostRetail(
  source: PriceBreakdown,
  selection: SelectionContext,
): PriceResult {
  const product = getProduct(source.productId);
  if (
    !product ||
    source.wholesaleBase == null ||
    source.wholesaleUnitPrice == null ||
    source.wholesaleTotal == null ||
    source.surchargeLines.some((line) => line.wholesaleAmount == null)
  ) {
    // A sourced selling grid and option schedule define the quote independently
    // of dealer cost. Never substitute zero cost or infer an unverified margin.
    if (product && selection.catalogAsOf >= GRID_OPTION_QUOTING_EFFECTIVE_FROM &&
        !SOURCE_COST_PLUS_PRODUCTS.has(selection.productId) &&
        (getProgram(product, source.programId)?.priceBasis ?? product.priceBasis) !== "dealer_net") {
      return {...source, warnings: [...source.warnings,
        "Dealer cost is incomplete; the quote uses the published selling grid and priced options."]};
    }
    return {
      ok: false,
      code: "CUSTOMER_RETAIL_UNDEFINED",
      error:
        "The selected product or option is missing eligible dealer-cost evidence. V2 will not calculate customer retail from an incomplete cost.",
      warnings: source.warnings,
    };
  }

  const normanDealerFactor = selectedNormanDealerFactor(selection, product);
  const onceLineIds = new Set(
    source.surchargeLines
      .filter(
        (line) => findProductSurcharge(product, line.id)?.per === "once" || authoritativeAutomaticSurchargeSelections(selection).some(s => s.id === line.id && s.billingScope === "once_per_line") || (Array.isArray(selection.configuration.motorization_selections) && selection.configuration.motorization_selections.some(m => m && typeof m === "object" && !Array.isArray(m) && m.billingScope === "once_per_line" && line.id === `motor:${m.groupId}:${m.optionId}`)) || /^motor:(smart_motorization|automate_home):power_distribution_panel$/.test(line.id),
      )
      .map((line) => line.id),
  );
  const sourcePerWindowLines = source.surchargeLines.filter(
    (line) => !onceLineIds.has(line.id),
  );
  const sourceOnceLines = source.surchargeLines.filter((line) =>
    onceLineIds.has(line.id),
  );
  const convertedBySourceLine = new Map<PriceLine, PriceLine>();
  const convertLines = (lines: readonly PriceLine[]): PriceLine[] => {
    const converted =
      normanDealerFactor == null
        ? lines.map((line) => ({
            ...line,
            wholesaleAmount: line.wholesaleAmount ?? 0,
          }))
        : catalogLinesWithPortalGroupedRounding(
            lines,
            product,
            normanDealerFactor,
          );
    lines.forEach((line, index) => {
      convertedBySourceLine.set(line, converted[index]);
    });
    return converted;
  };
  const perWindowLines = convertLines(sourcePerWindowLines);
  const onceLines = convertLines(sourceOnceLines);
  const surchargeLines = source.surchargeLines.map(
    (line) => convertedBySourceLine.get(line) as PriceLine,
  );

  // Norman portal parity has two merchandise rounding groups: one selected
  // grid and one sum of all per-window option charges. The latter is allocated
  // back to source lines above so the itemized ledger retains provenance while
  // summing to the exact portal subtotal.
  const productCostBase =
    normanDealerFactor == null
      ? source.wholesaleBase
      : multiplyMoney(source.base, normanDealerFactor);
  const productCostUnit = sumMoney([
    productCostBase,
    ...perWindowLines.map((line) => line.wholesaleAmount ?? 0),
  ]);
  const productCostOnce = sumMoney(
    onceLines.map((line) => line.wholesaleAmount ?? 0),
  );
  const productCostTotal = moneyFromCents(
    moneyCents(productCostUnit) * source.quantity +
      moneyCents(productCostOnce),
  );
  return {
    ...source,
    wholesaleBase: productCostBase,
    surchargeLines,
    wholesaleUnitPrice: productCostUnit,
    wholesaleTotal: productCostTotal,
    warnings: [
      ...source.warnings,
      "Customer retail uses the authoritative manufacturer suggested-retail/list amounts.",
    ],
  };
}

/**
 * Convert a dealer-net-only manufacturer program into the same immutable
 * source shape used by the component ledger. For split faux-wood openings,
 * every measured blind width is looked up independently and summed; a missing
 * center width is rejected earlier by the manufacturer rule set.
 */
function dealerNetSourceBreakdown(priceInput: PriceInput): PriceResult {
  const product = getProduct(priceInput.productId);
  const program = product
    ? getProgram(product, priceInput.programId ?? "")
    : undefined;
  if (!product || !program) {
    const unresolved = priceDealerNetDesign(priceInput);
    return unresolved.ok
      ? {
          ok: false,
          code: "CONFIGURATION_INCOMPLETE",
          error: "The selected dealer-net program identity is unavailable.",
          warnings: [],
        }
      : unresolved;
  }
  const widths =
    priceInput.componentWidthsInches?.length
      ? priceInput.componentWidthsInches
      : [priceInput.widthInches];
  const componentResults = widths.map((widthInches) =>
    priceDealerNetDesign({
      ...priceInput,
      widthInches,
      componentWidthsInches: undefined,
      quantity: 1,
    }),
  );
  const failure = componentResults.find((result) => !result.ok);
  if (failure && !failure.ok) return failure;
  const priced = componentResults.filter(
    (result): result is Extract<typeof result, { ok: true }> => result.ok,
  );
  if (!priced.length) {
    return {
      ok: false,
      code: "CUSTOMER_RETAIL_UNDEFINED",
      error: "The selected manufacturer grid returned no source cost.",
      warnings: [],
    };
  }

  const optionLines = new Map<
    string,
    {
      label: string;
      amount: number;
      billingScope: "per_window" | "once";
      detail?: string;
    }
  >();
  priced.forEach((component, componentIndex) => {
    component.dealerNetOptionLines.forEach((line) => {
      const current = optionLines.get(line.id);
      const amount =
        line.billingScope === "once" && componentIndex > 0 ? 0 : line.amount;
      optionLines.set(line.id, {
        label: line.label,
        amount: roundMoney((current?.amount ?? 0) + amount),
        billingScope: line.billingScope,
        ...(line.detail ? { detail: line.detail } : {}),
      });
    });
  });
  const surchargeLines: PriceLine[] = [...optionLines.entries()].map(
    ([id, line]) => ({
      id,
      label: line.label,
      amount: line.amount,
      wholesaleAmount: line.amount,
      kind: "flat",
      ...(line.detail ? { detail: line.detail } : {}),
    }),
  );
  const base = sumMoney(priced.map((result) => result.dealerNetBaseCost));
  const perWindowOptions = sumMoney(
    [...optionLines.values()]
      .filter((line) => line.billingScope === "per_window")
      .map((line) => line.amount),
  );
  const onceTotal = sumMoney(
    [...optionLines.values()]
      .filter((line) => line.billingScope === "once")
      .map((line) => line.amount),
  );
  const quantity = Math.max(1, Math.floor(Number(priceInput.quantity) || 1));
  const unitPrice = sumMoney([base, perWindowOptions]);
  const total = moneyFromCents(
    moneyCents(unitPrice) * quantity + moneyCents(onceTotal),
  );
  const matchedWidths = priced
    .map((result) => result.matchedWidth)
    .filter((width): width is number => typeof width === "number");
  const matchedHeights = priced
    .map((result) => result.matchedHeight)
    .filter((height): height is number => typeof height === "number");
  const actualSqft = priced.reduce(
    (totalSqft, result) => totalSqft + (result.sqft ?? 0),
    0,
  );
  const billableSqft = priced.reduce(
    (totalSqft, result) => totalSqft + (result.billableSqft ?? 0),
    0,
  );
  return {
    ok: true,
    productId: product.id,
    programId: program.id,
    programName: program.name,
    matchedWidth: matchedWidths.length
      ? Math.max(...matchedWidths)
      : priceInput.widthInches,
    matchedHeight: matchedHeights[0] ?? null,
    ...(widths.length > 1
      ? { componentMatchedWidths: matchedWidths }
      : {}),
    ...(actualSqft > 0 ? { sqft: actualSqft } : {}),
    ...(billableSqft > 0 ? { billableSqft } : {}),
    base,
    configurationUnits: widths.length,
    wholesaleBase: base,
    surchargeLines,
    unitPrice,
    discountPercent: 0,
    discountAmount: 0,
    wholesaleUnitPrice: unitPrice,
    quantity,
    onceTotal,
    total,
    wholesaleTotal: total,
    warnings: [
      "Draft retail is derived from the owner-selected manufacturer wholesale grid; the source and margin policy are retained in the internal audit.",
    ],
    costStatus:
      product.freightStatus === "unresolved" ||
      product.freightStatus === "order_level"
        ? "incomplete"
        : "complete",
  };
}

/**
 * Owner rule (Mike, 2026-12-16): Norman Ultimate faux wood and SmartPrivacy sell
 * from the grid like every other Norman blind — list x dealer factor x margin.
 * Installation and shipping are added separately by the customer-charge policy.
 * The whole per-window list (grid plus options) is multiplied and rounded half-up
 * once, exactly as the 805 instant engine does, so both paths agree to the cent.
 */
function normanGridMarginCents(listAmount: number): number {
  const scaled =
    moneyCents(listAmount) *
    Math.round(NORMAN_BLIND_GRID_DEALER_FACTOR * 1000) *
    Math.round(NORMAN_BLIND_GRID_SCREEN_MARGIN * 1000);
  return Math.floor((scaled + 500_000) / 1_000_000);
}

function normanGridMarginRetail(
  costResult: PriceBreakdown,
  requestedDiscountPercent = 0,
): PriceResult {
  const product = getProduct(costResult.productId);
  const quantity = Math.max(1, costResult.quantity);
  const isOnce = (line: PriceLine) =>
    !!product && findProductSurcharge(product, line.id)?.per === "once";
  const surchargeLines = costResult.surchargeLines.map((line) => ({
    ...line,
    amount: moneyFromCents(normanGridMarginCents(line.amount)),
  }));
  const perWindowOptionCents = surchargeLines
    .filter((line) => !isOnce(line))
    .reduce((sum, line) => sum + moneyCents(line.amount), 0);
  const onceCents = surchargeLines
    .filter(isOnce)
    .reduce((sum, line) => sum + moneyCents(line.amount), 0);
  // costResult.unitPrice is list less any list discount; restore the list.
  const listUnit = sumMoney([costResult.unitPrice, costResult.discountAmount]);
  const unitCents = normanGridMarginCents(listUnit);
  const discountPercent = Math.min(100, Math.max(0, Number(requestedDiscountPercent) || 0));
  // Match ordinary catalog discounts: merchandise only, rounded per unit.
  const discountCents = Math.round((unitCents * discountPercent) / 100);
  const discountedUnitCents = unitCents - discountCents;
  const totalCents = discountedUnitCents * quantity + onceCents;
  if (
    (costResult.wholesaleUnitPrice != null &&
      discountedUnitCents < moneyCents(costResult.wholesaleUnitPrice)) ||
    (costResult.wholesaleTotal != null &&
      totalCents < moneyCents(costResult.wholesaleTotal))
  ) {
    return { ok: false, code: "CUSTOMER_PRICE_BELOW_COST",
      error: "The requested discount would reduce the customer price below verified dealer cost.",
      warnings: costResult.warnings };
  }
  return {
    ...costResult,
    // The grid carries the rounding remainder so base + options = unit price.
    base: moneyFromCents(unitCents - perWindowOptionCents),
    surchargeLines,
    unitPrice: moneyFromCents(discountedUnitCents),
    discountPercent,
    discountAmount: moneyFromCents(discountCents),
    onceTotal: moneyFromCents(onceCents),
    total: moneyFromCents(totalCents),
    warnings: [
      ...costResult.warnings,
      "Draft customer retail uses the 805 Norman blind grid policy for this line.",
    ],
  };
}

type ProgramPriceComposition = {
  familyId: string | null;
  baselineProgramId: string | null;
  standalone: boolean;
};

function programPriceComposition(
  product: CatalogProduct,
  program: CatalogProgram,
): ProgramPriceComposition {
  const directFamily = program.pricingFamilyId?.trim() || null;
  const directBaseline = program.baselineProgramId?.trim() || null;
  if (directFamily || directBaseline) {
    return {
      familyId: directFamily,
      baselineProgramId: directBaseline,
      standalone: false,
    };
  }

  const families = (product.pricingFamilies ?? []).filter((family) =>
    family.memberProgramIds.includes(program.id),
  );
  if (families.length === 1) {
    return {
      familyId: families[0].id,
      baselineProgramId: families[0].baselineProgramId,
      standalone: false,
    };
  }

  // A source program with no price-group identity is one complete construction
  // grid, not an inferred fabric family. Its selected grid is therefore the
  // explicit base and its fabric-upgrade row is $0/not applicable.
  if (families.length === 0 && program.priceGroup == null) {
    return {
      familyId: null,
      baselineProgramId: program.id,
      standalone: true,
    };
  }
  return { familyId: null, baselineProgramId: null, standalone: false };
}

function priceComponentSource(
  product: CatalogProduct,
  program?: CatalogProgram,
  asOf?: string,
) {
  const pages = program?.sourcePages?.length
    ? program.sourcePages
    : product.pages;
  return sourceProvenance(
    ["synchrony_vertical","smartdrape","vertical_honeycomb"].includes(product.id) && asOf && asOf >= "2026-09-19"
      ? "norman-retail-guide-2026-09"
      : (program?.sourceId as SourceManifestId | undefined) ?? contractSourceId(product.id),
    pages.length > 0 ? { pages } : {},
  );
}

function surchargePriceComponentSource(
  product: CatalogProduct,
  surchargeId: string,
  fallback: ReturnType<typeof priceComponentSource>,
) {
  if (surchargeId === ONYX_POLY_H3_SURCHARGE_ID) return ONYX_POLY_H3_SOURCE;
  const surcharge = findProductSurcharge(product, surchargeId);
  const ownerPolicy =
    product.customerOrderChargePolicy?.surchargeId === surchargeId
      ? product.customerOrderChargePolicy
      : null;
  if (ownerPolicy) {
    return {
      sourceId: ownerPolicy.policyId,
      fileName: "805 Shutters owner-approved pricing policy",
      revision: ownerPolicy.confirmedDate,
      effectiveDate: ownerPolicy.confirmedDate as ISODate,
      sha256: ownerPolicy.policySha256,
    } satisfies ValidationIssue["source"];
  }
  return surcharge?.sourcePages?.length
    ? sourceProvenance(["synchrony_vertical","smartdrape","vertical_honeycomb"].includes(product.id) && fallback.sourceId === "norman-retail-guide-2026-09" ? "norman-retail-guide-2026-09" : contractSourceId(product.id), {
        pages: surcharge.sourcePages,
      })
    : fallback;
}

function motorPriceComponentSource(priceLineId: string) {
  const [, groupId, optionId] = priceLineId.split(":");
  const group = groupId ? catalog.motorization[groupId] : undefined;
  const option = group?.options.find((entry) => entry.id === optionId);
  const pages = option?.sourcePages?.length
    ? option.sourcePages
    : group?.sourcePages;
  return sourceProvenance(
    "norman-retail-guide-2026-07",
    pages?.length ? { pages } : {},
  );
}

function normalizedComponentIdentity(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function priceComponentBasis(
  product: CatalogProduct,
  priceLineId: string,
  kind: "percent" | "flat",
): Exclude<PriceComponentBasis, "grid_cell" | "grid_delta"> {
  const surcharge = findProductSurcharge(product, priceLineId);
  if (surcharge?.widthGraduated) return "width_ladder";
  if (surcharge?.heightGraduated) return "height_ladder";
  return kind === "percent" ? "percent" : "flat";
}

function baselinePriceComponent(
  selection: SelectionContext,
  priceInput: PriceInput,
  product: CatalogProduct,
  selectedProgram: CatalogProgram,
  sourceResult: PriceBreakdown,
  retailResult: PriceBreakdown,
): PriceComponentBaseline | null {
  const composition = programPriceComposition(product, selectedProgram);
  const baselineProgramId = composition.baselineProgramId;
  if (!baselineProgramId) return null;
  const baselineProgram = getProgram(product, baselineProgramId);
  if (!baselineProgram) return null;
  const source = priceComponentSource(product, baselineProgram, selection.catalogAsOf);

  // Each SmartFit fabric has its own construction/fabric baseline. Resolve both
  // before summing; using the front program twice misprices mixed woven groups.
  if (priceInput.honeycombFabricComponents) {
    const components = priceInput.honeycombFabricComponents.map(component => {
      const program = getProgram(product, component.programId)!;
      return {...component, programId: programPriceComposition(product, program).baselineProgramId ?? program.id};
    });
    const baselineSource = priceDesign({...priceInput, programId: baselineProgramId, honeycombFabricComponents: components}, selection.catalogAsOf);
    if (!baselineSource.ok) return null;
    const retail = catalogCostRetail(baselineSource, selection);
    if (!retail.ok) return null;
    return {programId: baselineProgramId, matchedWidth: baselineSource.matchedWidth, matchedHeight: baselineSource.matchedHeight, catalogAmount: baselineSource.base, wholesaleAmount: retail.wholesaleBase, customerAmount: retail.base, source: sourceProvenance("norman-retail-guide-2026-09", {pages: [10,11,12]})};
  }

  if (baselineProgramId === selectedProgram.id) {
    return {
      programId: baselineProgramId,
      matchedWidth: sourceResult.matchedWidth,
      matchedHeight: sourceResult.matchedHeight,
      ...(sourceResult.componentMatchedWidths
        ? { componentMatchedWidths: sourceResult.componentMatchedWidths }
        : {}),
      catalogAmount: sourceResult.base,
      wholesaleAmount: retailResult.wholesaleBase,
      customerAmount: retailResult.base,
      source,
    };
  }

  if ((baselineProgram.priceBasis ?? product.priceBasis) === "dealer_net") {
    return null;
  }

  const baselineSourceResult = priceDesign({
    ...priceInput,
    programId: baselineProgramId,
    // The selected fabric was validated above; this is a program-only baseline lookup.
    ...(selectedProgram.id.endsWith("_fall_2026") ? { fabric: undefined } : {}),
  }, selection.catalogAsOf);
  if (!baselineSourceResult.ok) return null;
  const baselineRetailResult = catalogCostRetail(
    baselineSourceResult,
    selection,
  );
  if (!baselineRetailResult.ok) {
    return null;
  }
  return {
    programId: baselineProgramId,
    matchedWidth: baselineSourceResult.matchedWidth,
    matchedHeight: baselineSourceResult.matchedHeight,
    ...(baselineSourceResult.componentMatchedWidths
      ? {
          componentMatchedWidths:
            baselineSourceResult.componentMatchedWidths,
        }
      : {}),
    catalogAmount: baselineSourceResult.base,
    wholesaleAmount: baselineRetailResult.wholesaleBase,
    customerAmount: baselineRetailResult.base,
    source,
  };
}

function priceComponentInputs(
  selection: SelectionContext,
  product: CatalogProduct,
  sourceResult: PriceBreakdown,
) {
  const pricingSource = honeycombDualFabrics(selection) ? sourceProvenance("norman-retail-guide-2026-09", {pages: [10,11,12]}) : priceComponentSource(
    product,
    getProgram(product, sourceResult.programId),
    selection.catalogAsOf,
  );
  const canonicalContract =
    selection.productId === "roller"
      ? rollerMotorizationForSelection(selection)
      : null;
  const canonicalMotorization =
    canonicalContract?.selections ??
    canonicalNormanShadeMotorizationSelectionsFromConfiguration(selection) ??
    [];
  const canonicalLineIds = new Set(
    canonicalMotorization.map(
      (entry) => `motor:${entry.groupId}:${entry.optionId}`,
    ),
  );
  const baseMotor = canonicalMotorization.find(
    (entry) => entry.role === "base_motor",
  );
  const baseMotorLineId = baseMotor
    ? `motor:${baseMotor.groupId}:${baseMotor.optionId}`
    : null;
  const liftSystem = selection.configuration.lift_system;
  const normalizedLiftSystem = normalizedComponentIdentity(liftSystem);
  const compactLiftSystem = normalizedLiftSystem.replace(/\s+/g, "");
  const compactCordLoopRelease = normalizedComponentIdentity(
    selection.configuration.cord_loop_release,
  ).replace(/\s+/g, "");
  const rollerSmartReleaseSelected =
    selection.productId === "roller" &&
    (compactLiftSystem === "smartrelease" ||
      ((compactLiftSystem === "continuouscordloop" ||
        compactLiftSystem === "cordloop") &&
        compactCordLoopRelease === "smartrelease"));
  const motorized =
    normalizedLiftSystem.includes("motor") ||
    Boolean(baseMotor);
  const smartReleaseSurchargeId =
    compactLiftSystem === "smartrelease" || rollerSmartReleaseSelected
      ? selection.productId === "roman"
        ? "smartrelease_lift_system"
        : selection.productId === "roller" || selection.productId === "honeycomb"
          ? "smartrelease"
          : null
      : null;
  const operatingSurchargeLine = smartReleaseSurchargeId
    ? sourceResult.surchargeLines.find(
        (line) => line.id === smartReleaseSurchargeId,
      )
    : undefined;
  const fallbackMotorLine = sourceResult.surchargeLines.find((line) =>
    line.id.startsWith("motor:"),
  );
  const operatingPriceLineId =
    baseMotorLineId ??
    operatingSurchargeLine?.id ??
    (motorized ? fallbackMotorLine?.id ?? null : null);
  const operatingPriceLine = operatingPriceLineId
    ? sourceResult.surchargeLines.find(
        (line) => line.id === operatingPriceLineId,
      )
    : null;

  const motorSources = Object.fromEntries(
    sourceResult.surchargeLines
      .filter((line) => line.id.startsWith("motor:"))
      .map((line) => [line.id, motorPriceComponentSource(line.id)]),
  );

  const accessories: PriceComponentOptionInput[] = [];
  for (const line of sourceResult.surchargeLines) {
    if (line.id === operatingPriceLineId || canonicalLineIds.has(line.id)) {
      continue;
    }
    const surcharge = findProductSurcharge(product, line.id);
    const oncePerLine = surcharge?.per === "once" || authoritativeAutomaticSurchargeSelections(selection).some(entry => entry.id === line.id && entry.billingScope === "once_per_line");
    const surchargeSource = surchargePriceComponentSource(
      product,
      line.id,
      pricingSource,
    );
    accessories.push({
      id: `${oncePerLine ? "order" : "accessory"}:${line.id}`,
      label: line.label,
      category: oncePerLine ? "order_charge" : "accessory",
      status: "priced",
      basis: priceComponentBasis(product, line.id, line.kind),
      selectionBindings: [
        {
          field: line.id.startsWith("motor:")
            ? "motorization_selections"
            : "surcharges",
          value: line.id,
        },
      ],
      source: line.id.startsWith("motor:")
        ? motorPriceComponentSource(line.id)
        : surchargeSource,
      priceLineId: line.id,
      ...(selection.productId === "synchrony_vertical" && line.id === "shim" && selection.catalogAsOf >= "2026-09-19"
        ? { units: authoritativeAutomaticSurchargeSelections(selection).find(entry => entry.id === "shim")?.units ?? 1 }
        : {}),
      billingScope: oncePerLine ? "once_per_line" : "per_window",
    });
  }

  const includedSource =
    selection.productId === "roller"
      ? sourceProvenance("norman-roller-guide-2026-07")
      : pricingSource;
  const addIncluded = (
    id: string,
    label: string,
    field: string,
    value: string,
    source = includedSource,
  ) => {
    accessories.push({
      id,
      label,
      category: "accessory",
      status: "included",
      basis: "included",
      selectionBindings: [{ field, value }],
      source,
      billingScope: "per_window",
    });
  };

  if (selection.productId === "roller") {
    const topTreatment = String(
      selection.configuration.roller_top_treatment ??
        selection.configuration.valance ??
        "",
    );
    const normalizedTopTreatment = normalizedComponentIdentity(topTreatment);
    if (
      topTreatment &&
      (normalizedTopTreatment.includes("no top treatment") ||
        normalizedTopTreatment.includes("no valance") ||
        normalizedTopTreatment === "none")
    ) {
      addIncluded(
        "accessory:no_top_treatment",
        "No top treatment — included",
        "roller_top_treatment",
        topTreatment,
      );
    }

    const hemBar = String(selection.configuration.hem_bar ?? "");
    if (normalizedComponentIdentity(hemBar).includes("fabric covered")) {
      addIncluded(
        "accessory:fabric_covered_hem_bar",
        "Fabric-covered hem bar — included",
        "hem_bar",
        hemBar,
      );
    }

    const tube = String(selection.configuration.roller_tube ?? "");
    if (tube) {
      addIncluded(
        `accessory:tube:${normalizedComponentIdentity(tube).replace(/ /g, "_")}`,
        `${tube} — included`,
        "roller_tube",
        tube,
      );
    }

  }

  if (baseMotor?.groupId === "autowand" && baseMotor.optionId === "autowand") {
    const sourcePage =
      selection.productId === "honeycomb"
        ? 76
        : selection.productId === "roman"
          ? 80
          : 83;
    addIncluded(
      "accessory:autowand_included_charging_kit",
      "AutoWand charging-kit allocation — included",
      "motorization_selections",
      "autowand/autowand",
      sourceProvenance("norman-motorization-guide-2026-07", {
        page: sourcePage,
      }),
    );
  }

  if (!accessories.some((entry) => entry.category === "accessory")) {
    addIncluded(
      "accessory:none",
      "Accessories — none selected",
      "accessories",
      "none",
      pricingSource,
    );
  }

  const operatingSystem: PriceComponentOptionInput | null = operatingPriceLine
    ? {
        id: `operating:${operatingPriceLine.id}`,
        label: `${operatingPriceLine.label} operating system`,
        category: "operating_system",
        status: "priced",
        basis: priceComponentBasis(
          product,
          operatingPriceLine.id,
          operatingPriceLine.kind,
        ),
        selectionBindings: [
          { field: "lift_system", value: String(liftSystem ?? "Motorized") },
          baseMotor
            ? {
                field: "motorization_selection",
                value: operatingPriceLine.id,
              }
            : {
                field: "operating_surcharge",
                value: operatingPriceLine.id,
              },
        ],
        source: operatingPriceLine.id.startsWith("motor:")
          ? motorPriceComponentSource(operatingPriceLine.id)
          : (() => {
              const surcharge = findProductSurcharge(
                product,
                operatingPriceLine.id,
              );
              return surcharge?.sourcePages?.length
                ? sourceProvenance(contractSourceId(product.id), {
                    pages: surcharge.sourcePages,
                  })
                : pricingSource;
            })(),
        priceLineId: operatingPriceLine.id,
        units: baseMotor?.units ?? 1,
        billingScope: "per_window",
      }
    : motorized
      ? null
      : {
          id: `operating:${normalizedComponentIdentity(liftSystem) || "standard"}`,
          label: `${String(liftSystem ?? "Standard operation")} — included`,
          category: "operating_system",
          status: "included",
          basis: "included",
          selectionBindings: [
            {
              field: "lift_system",
              value: String(liftSystem ?? "standard"),
            },
          ],
          source: includedSource,
          billingScope: "per_window",
        };

  return {
    accessories,
    operatingSystem,
    canonicalMotorization,
    motorSources,
    selectedProgramSource: pricingSource,
    contractSource: pricingSource,
  };
}

function internalCostFromResult(
  result: PriceBreakdown,
  dealerCostOverride?: { unit: number | null; total: number | null },
  dealerPolicy?: {
    effectiveDealerFactor: number;
    policyId: string;
    fixtureId: string;
  },
): QuoteV2InternalProductCost | undefined {
  const unit = dealerCostOverride?.unit ?? result.wholesaleUnitPrice;
  const total = dealerCostOverride?.total ?? result.wholesaleTotal;
  if (unit == null || total == null) return undefined;
  const product = getProduct(result.productId);
  const program = product ? getProgram(product, result.programId) : undefined;
  const usesExplicitDealerCost =
    (program?.grid?.costs?.length ?? 0) > 0 ||
    program?.costPerSqft != null;
  return {
    basis:
      product?.priceBasis === "dealer_net" || usesExplicitDealerCost
        ? "dealer_net"
        : "catalog_factor",
    ...(dealerPolicy
      ? {
          effectiveDealerFactor: dealerPolicy.effectiveDealerFactor,
          dealerPolicyId: dealerPolicy.policyId,
          dealerPolicyFixtureId: dealerPolicy.fixtureId,
        }
      : {}),
    productCostUnit: unit,
    productCostTotal: total,
    freightAllocated: 0,
    oversizeAllocated: 0,
    processingFeeAllocated: 0,
    landedCostTotal: total,
    freightStatus:
      product?.freightStatus === "order_level"
        ? "published"
        : product?.freightStatus === "unresolved"
          ? "unresolved"
          : "not_applicable",
  };
}

/**
 * Convert a measured selection into the exact source-priced input. This
 * transformation is engine-owned; adapters and browser payloads must continue
 * to carry the customer opening dimensions.
 */
export function authoritativePriceInputForSelection(
  selection: SelectionContext,
  priceInput: PriceInput,
): PriceInput {
  const honeycomb = honeycombDualFabrics(selection);
  if (honeycomb?.system === "smartfit_dual") return {...priceInput, honeycombFabricComponents: honeycomb.priceComponents};
  const onyxPricingSize = resolveOnyxWindowSizePricing(selection);
  if (onyxPricingSize.applicable && onyxPricingSize.supported) {
    return {
      ...priceInput,
      widthInches: onyxPricingSize.pricingWidthInches!,
      heightInches: onyxPricingSize.pricingHeightInches!,
    };
  }
  const normanPricingSize = resolveNormanShutterWindowSizePricing(selection);
  if (normanPricingSize.applicable && normanPricingSize.supported) {
    return {
      ...priceInput,
      widthInches: normanPricingSize.pricingWidthInches!,
      heightInches: normanPricingSize.pricingHeightInches!,
    };
  }
  return priceInput;
}

function liveLookupVendorName(value: string | null | undefined): LiveLookupVendor | null {
  const name = value?.trim().toLowerCase();
  return LIVE_LOOKUP_VENDORS.find((vendor) => vendor === name) ?? null;
}

function liveLookupVendor(selection: SelectionContext): LiveLookupVendor | null {
  return liveLookupVendorName(selection.manufacturerId)
    ?? liveLookupVendorName(getProduct(selection.productId)?.manufacturer);
}

function liveLookupCatalogBlock(request: QuoteV2PriceRequest): QuoteV2PriceFailure | null {
  const switches = request.liveLookup?.switches;
  if (!switches || !LIVE_LOOKUP_VENDORS.some((vendor) => switches[vendor] === true)) return null;
  const vendor = liveLookupVendor(request.selection);
  if (!vendor || switches[vendor] !== true) return null;
  const recorded = request.liveLookup?.priceSource;
  const hasRecordedPrice = recorded === "live_site" || recorded === "manual_no_source";
  const meta = metadata(request.selection, "manual_quote_required", [], false);
  return {
    ok: false,
    code: "LIVE_LOOKUP_REQUIRED",
    error: hasRecordedPrice
      ? "Catalog pricing is not applied while a live or manual price is recorded."
      : "Live site price or a manual price is required for this vendor.",
    warnings: [],
    ...(hasRecordedPrice ? {} : { blocked: "live_lookup_required" as const }),
    ...meta,
    validationStatus: "blocked",
  };
}

/**
 * The single server-authoritative entry point for V2 validation and pricing.
 * Quote pricing checks grid and option inputs independently of order readiness.
 * A live-lookup switch that is off does not change this result.
 */
export function priceQuoteV2Selection(request: QuoteV2PriceRequest): QuoteV2PriceResult {
  const held = liveLookupCatalogBlock(request);
  if (held) return held;
  return priceQuoteV2SelectionFromCatalog(request);
}

function priceQuoteV2SelectionFromCatalog(request: QuoteV2PriceRequest): QuoteV2PriceResult {
  const { selection, priceInput } = request;
  const validationIssues = [
    ...validateSelection(selection),
    ...(onyxPolyH3(selection)?.issues ?? []),
    ...priceInputContractIssues(selection, priceInput),
    ...(request.additionalValidationIssues ?? []),
  ];
  const quoteMode = request.validationPurpose === 'quote';
  const smartfoldPriceBranch = quoteMode && smartfoldHasDocumentedQuotePricingBranch(selection);
  const issues = quoteMode
    ? restoreBaseSizeIssues(selection, quotePricingValidationIssues(baseConfigurationIssues(selection, validationIssues)), validationIssues).map(issue => selection.productId === 'sundance_sheerview' && selection.configuration.sundance_sheerview_assembly === 'Two on one' &&
      ['sundance.assembly.records','sundance.sheerview.assembly_components'].includes(issue.ruleId)
      ? {...issue,severity:'warning' as const,explanation:`Before ordering: ${issue.explanation}`}
      : smartfoldPriceBranch && issue.ruleId === 'norman.smartfold.branch_verification'
      ? {...issue, explanation: issue.explanation.replace('Automatic pricing remains held for this configuration:', 'Before ordering:')}
      : issue) : validationIssues;
  const orderStatus = productRuleStatusForSelection(selection);
  const productStatus = quoteMode && selection.productId === 'smartfold'
    ? smartfoldPriceBranch ? 'documented_limited' : 'manual_quote_required'
    : quoteMode && orderStatus === 'restriction_source_incomplete' ? 'documented_limited' : orderStatus;
  if (quoteMode && selection.productId === 'smartfold' && !smartfoldPriceBranch) {
    const reasons = smartfoldQuotePricingExceptions(selection);
    issues.push({severity: 'hard_block', ruleId: 'norman.smartfold.quote_pricing_branch',
      source: sourceProvenance('norman-smartfold-guide-2026-09-10'), selectedValues: {...selection.configuration},
      explanation: reasons.length ? `Unpriced SmartFold configuration: ${reasons.join('; ')}.`
        : 'The selected SmartFold program and effective catalog do not identify a documented pricing branch.'});
  }
  const pricingForbidden =
    productStatus === "manual_quote_required" || productStatus === "unavailable";
  if (hasHardBlock(issues) || pricingForbidden) {
    return validationFailure(selection, productStatus, issues);
  }

  // Callers describe the measured opening. The engine alone substitutes a
  // source-backed shutter billable footprint after validation, so a direct
  // caller cannot bypass or duplicate the manufacturer conversion.
  const authoritativePriceInput = authoritativePriceInputForSelection(
    selection,
    priceInput,
  );
  const product = getProduct(authoritativePriceInput.productId);
  const selectedProgram = product
    ? getProgram(
        product,
        authoritativePriceInput.programId ?? selection.programId ?? "",
      )
    : undefined;
  const effectivePriceBasis = selectedProgram?.priceBasis ?? product?.priceBasis;
  const sourceResult = SUNDANCE_RETAIL_PRODUCTS.has(selection.productId)
    ? priceSundanceRetail(selection, authoritativePriceInput)
    : isRomanAncillary(selection.productId)
    ? priceRomanAncillary(selection, authoritativePriceInput, quoteMode)
    : selection.productId === SMARTDRAPE_REPLACEMENT
      ? priceSmartdrapeReplacement(selection, authoritativePriceInput)
      : effectivePriceBasis === "dealer_net" &&
    SOURCE_COST_PLUS_PRODUCTS.has(selection.productId)
      ? dealerNetSourceBreakdown(authoritativePriceInput)
      : priceDesign(authoritativePriceInput, selection.catalogAsOf);
  const scheduledCostResult =
    effectivePriceBasis === "dealer_net"
      ? sourceResult
      : sourceResult.ok
        ? catalogCostRetail(sourceResult, selection)
        : sourceResult;
  const result =
    scheduledCostResult.ok &&
    SOURCE_COST_PLUS_PRODUCTS.has(selection.productId)
      ? normanGridMarginRetail(scheduledCostResult, authoritativePriceInput.discountPercent)
      : scheduledCostResult;
  if (!result.ok) {
    return {
      ...result,
      ...metadata(selection, productStatus, issues, false),
    };
  }
  if (!sourceResult.ok || !product) {
    return {
      ok: false,
      code: "CONFIGURATION_INCOMPLETE",
      error:
        "The authoritative source price could not be retained for component reconciliation.",
      warnings: result.warnings,
      ...metadata(selection, productStatus, issues, false),
    };
  }

  const pricedProgram = getProgram(product, result.programId);
  const componentInput = SUNDANCE_RETAIL_PRODUCTS.has(selection.productId)
    ? sundanceRetailComponentInputs(selection) : priceComponentInputs(selection, product, sourceResult);
  const componentResult = buildAuthoritativePriceComponents({
    selection,
    sourceResult,
    retailResult: result,
    product,
    baseline: pricedProgram
      ? baselinePriceComponent(
          selection,
          authoritativePriceInput,
          product,
          pricedProgram,
          sourceResult,
          result,
        )
      : null,
    ...componentInput,
  });
  if (!componentResult.ok) {
    return validationFailure(selection, productStatus, [
      ...issues,
      ...componentResult.issues,
    ]);
  }

  const resultMetadata = metadata(selection, productStatus, issues, true);
  const normanSchedule =
    product?.manufacturer?.trim().toLowerCase() === "norman"
    ? normanDealerScheduleForSelection(
        selection.options.schedule_discount_percent,
      )
    : null;
  const internalCost = request.includeInternalCost
    ? internalCostFromResult(
        result,
        undefined,
        normanSchedule
          ? {
              effectiveDealerFactor:
                normanSchedule.effectivePortalFactor,
              policyId: NORMAN_805_DEALER_POLICY.id,
              fixtureId: normanSchedule.fixtureId,
            }
          : undefined,
      )
    : undefined;
  const customerCharges = request.applyCustomerCharges ? calculateCustomerCharges({
    product: `${product.id} ${product.productType ?? ""}`, program: result.programId,
    physicalUnitsPerWindow: customerPhysicalUnits({productId: selection.productId, configuration: selection.configuration, pricedConfigurationUnits: result.configurationUnits}), quantity: result.quantity,
  }) : null;
  return {
    ...result,
    ...(customerCharges ? { customerCharges,
      unitPrice: roundMoney(result.unitPrice + customerCharges.perWindowTotal),
      total: roundMoney(result.total + customerCharges.total),
    } : {}),
    components: componentResult.components,
    componentTotals: componentResult.totals,
    ...resultMetadata,
    ...(internalCost ? { internalCost } : {}),
  };
}

/** Strict allowlist for customer-facing API/contract payloads. */
export function toCustomerQuotePriceResult(result: QuoteV2PriceResult): Record<string, unknown> {
  if (!result.ok) {
    return {
      ok: false,
      code: result.code,
      // Internal failures intentionally retain full diagnostics for staff and
      // logs. Customer projections use neutral copy so source cost evidence,
      // margin policy, and dealer schedule language can never cross this API.
      error: CUSTOMER_PRICING_FAILURE_MESSAGE,
      validationStatus: result.validationStatus,
      catalogVersion: result.catalogVersion,
    };
  }
  const usesInternalPricingGeometry =
    result.productId === "onyx_shutters" ||
    result.productId === "norman_shutters";
  return {
    ok: true,
    productId: result.productId,
    programId: result.programId,
    programName: result.programName,
    matchedWidth: usesInternalPricingGeometry
      ? result.measuredWidthInches
      : result.matchedWidth,
    matchedHeight: usesInternalPricingGeometry
      ? result.measuredHeightInches
      : result.matchedHeight,
    ...(!usesInternalPricingGeometry && result.sqft !== undefined
      ? { sqft: result.sqft }
      : {}),
    ...(!usesInternalPricingGeometry && result.billableSqft !== undefined
      ? { billableSqft: result.billableSqft }
      : {}),
    base: result.base,
    components: result.components.map((component) => ({
      id: component.id,
      category: component.category,
      label: component.label,
      status: component.status,
      basis: component.basis,
      customerAmount: component.customerAmount,
      units: component.units,
      billingScope: component.billingScope,
    })),
    componentTotals: {
      customerPerWindow: result.componentTotals.customerPerWindow,
      customerOncePerLine: result.componentTotals.customerOncePerLine,
    },
    // Source price-line details can contain catalog/dealer formulas such as
    // "$7 x 2". Customer projections retain the authoritative retail amount
    // and structured component basis/units above, but never forward that
    // internal formula text.
    surchargeLines: result.surchargeLines.map(({ id, label, amount, kind }) => ({
      id,
      label,
      amount,
      kind,
    })),
    ...(result.customerCharges ? { customerCharges: result.customerCharges } : {}),
    unitPrice: result.unitPrice,
    discountPercent: result.discountPercent,
    discountAmount: result.discountAmount,
    quantity: result.quantity,
    onceTotal: result.onceTotal,
    total: result.total,
    validationStatus: result.validationStatus,
    catalogVersion: result.catalogVersion,
  };
}

export type ImmutableQuoteV2PriceSnapshot = {
  catalogVersion: string;
  catalogAsOf: string;
  selectionFingerprint: string;
  priceStatus: "authoritative";
  dealerPolicy: QuoteV2DealerPolicySnapshot | null;
  /** Source-backed automatic pricing transformations retained for audit. */
  pricingDerivations?: readonly Readonly<{
    ruleId: string;
    source: ValidationIssue["source"];
    selectedValues: ValidationIssue["selectedValues"];
    derivedValues: ValidationIssue["derivedValues"];
  }>[];
  retail: Record<string, unknown>;
};

export function createImmutablePriceSnapshot(
  result: QuoteV2PriceSuccess,
): ImmutableQuoteV2PriceSnapshot {
  const pricingDerivations = result.validationIssues
    .filter(
      (issue) =>
        issue.severity === "auto_derive" && issue.derivedValues !== undefined,
    )
    .map((issue) =>
      Object.freeze({
        ruleId: issue.ruleId,
        source: Object.freeze({ ...issue.source }),
        selectedValues: Object.freeze({ ...issue.selectedValues }),
        derivedValues: Object.freeze({ ...issue.derivedValues }),
      }),
    );
  return Object.freeze({
    catalogVersion: result.catalogVersion,
    catalogAsOf: result.catalogAsOf,
    selectionFingerprint: result.selectionFingerprint,
    priceStatus: "authoritative" as const,
    dealerPolicy: dealerPolicySnapshotFromPriceResult(result),
    pricingDerivations: Object.freeze(pricingDerivations),
    retail: Object.freeze(toCustomerQuotePriceResult(result)),
  });
}
