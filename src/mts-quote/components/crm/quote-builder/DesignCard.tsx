import { QuoteSelectionSketch } from '@/components/crm/QuoteSelectionSketch';
import { DRAPERY_CATALOG_PRODUCT } from '@/lib/quote/drapery';
import { DraperyDesignCard } from './DraperyDesignCard';
import { baseConfiguration, clearBaseFabricOptions, resolveBaseFabricProgram, baseProgramMaterial } from '@/lib/quote-v2/base-configuration';
import { NormanRollerAdditionalOptions } from "@/components/crm/NormanRollerAdditionalOptions";
import {normanBifold90Layouts} from '@/lib/quote/norman-shutter-bifold90';
import { NormanSharedAutomateHubOptions } from "@/components/crm/NormanSharedAutomateHubOptions";
import {SMARTFOLD_WAND_LENGTHS,SMARTFOLD_WAND_COLORS} from "@/lib/quote-v2/norman-smartfold-autowand";
import { MAGNET_CLEARANCE_FIELDS, magneticHoldDownActive } from "@/lib/quote-v2/norman-magnet-clearance";
import { NormanRollerValanceOptions } from "@/components/crm/NormanRollerValanceOptions";
import { isRollerValance, rollerValanceUnitLabel, ROLLER_VALANCE_KEY } from "@/lib/quote/norman-roller-valance-only";
import { NormanValanceOnlyOptions } from "@/components/crm/NormanValanceOnlyOptions";
import { isNormanValanceOnly, valanceOnlyUnitLabel, VALANCE_ONLY_KEY } from "@/lib/quote/norman-valance-only";
import {normanDoubleHungLayouts} from '@/lib/quote/norman-shutter-double-hung';
import {normanRegularActualWidest,normanNarrowSingleJoin} from '@/lib/quote/norman-shutter-regular-widths';
import {NORMAN_FIXED_SINGLE_LOUVER_TILT,normanSingleLouverFixedEligible} from '@/lib/quote/norman-shutter-single-louver';
import { NORMAN_SHUTTER_PANEL_RECORD, parseNormanPanelRecord } from '@/lib/quote/norman-shutter-panels';
import { normanBifold180Layouts } from '@/lib/quote/norman-shutter-bifold180';
import { SMARTDRAPE_REPLACEMENT, SMARTDRAPE_REPLACEMENT_RECORD, replacementUnitLabel } from "@/lib/quote/norman-smartdrape-replacement";
import { NormanSmartdrapeReplacementOptions } from "@/components/crm/NormanSmartdrapeReplacementOptions";
import { honeycombChargingClearance } from "@/lib/quote-v2/norman-honeycomb-charging-clearance";
import { HONEYCOMB_MOUNT_FITS, validateHoneycombMounting } from "@/lib/quote-v2/norman-honeycomb-mounting";
import { NormanRollerPanelOptions } from "@/components/crm/NormanRollerPanelOptions";
import { NormanRollerCommonOptions } from "@/components/crm/NormanRollerCommonOptions";
import { ultimateSavedCommonForDisplay } from "@/lib/quote-v2/norman-ultimate-assemblies";
import { NormanRomanAncillaryOptions } from "@/components/crm/NormanRomanAncillaryOptions";
import { isRomanAncillary, romanAncillaryUnitLabel, ROMAN_ANCILLARY_RECORD } from "@/lib/quote/norman-roman-ancillary";
import { normanBlindDraftCatalog } from "@/lib/quote-v2/norman-blind-draft-preview";
import { SMARTFOLD_CHARGING_KEY } from "@/lib/quote/norman-smartfold-charging";
import { NormanSmartfoldChargingOptions } from "@/components/crm/NormanSmartfoldChargingOptions";
import { NormanShutterPanelOptions } from "@/components/crm/NormanShutterPanelOptions";
import { isOnyxHeldProduct } from "@/lib/quote/onyx-held-catalog";
import { OnyxHeldDesignOptions } from "@/components/crm/OnyxHeldDesignOptions";
import { onyxPortalAssortment, onyxPortalFrameSides, onyxPortalHingeColors, onyxPortalColors, onyxPortalLouverLabels, onyxPortalTiltLabels } from "@/lib/quote/onyx-current-assortment";
import { romanFabricConstructionChoices } from "@/lib/quote-v2/norman-roman-fabric-limits";
import { romanCurrentRearCollections, romanCurrentRearCodes, quoteV2CatalogVersionFor } from "@/lib/quote-v2/catalog";
import { SUNDANCE_RETAIL_PRODUCTS } from "@/lib/quote/sundance/retail-policy";
import { SundanceDesignOptions } from "@/components/crm/SundanceDesignOptions";
import { hasSundanceConfiguration } from "@/lib/quote/sundance/configuration";
import { romanHardware, romanFabricPatternOptions, romanReturnOptions } from "@/lib/quote-v2/norman-roman-hardware";
import { lotusVerticalMeasurementAxis } from "@/lib/quote/lotus-vertical";
import { LotusObservedDesignOptions } from "@/components/crm/LotusObservedDesignOptions";
import { isLotusObservedProduct } from "@/lib/quote/lotus-observed-offerings";

import { ROMAN_MOTOR_ACCESSORY_KEYS, ROMAN_WAND_LENGTHS } from "@/lib/quote-v2/norman-roman-motor-accessories";
import { NORMAN_SHUTTER_PROGRAMS as NORMAN_BINDER_SHUTTER_PROGRAMS, normanShutterProgram, normanShutterColors, normanShutterLouvers, normanShutterHinges, normanShutterTilts, normanShutterFrames, normanShutterMounts, normanShutterMeasurements } from "@/lib/quote/norman-shutter-assortment";
import { woodSavedCommonForDisplay } from "@/lib/quote-v2/norman-wood-assemblies";
import { NORMAN_STILE_PROFILES, NORMAN_PANEL_CLOSURES, normanStileWidths, normanStileJoins, normanRegularPanelCount, normanRegularPanelMaxWidth } from "@/lib/quote/norman-shutter-construction";
import { WOOD_FITS, woodWandChoices } from "@/lib/quote/norman-wood";
import { CITYLIGHTS_WANDS } from "@/lib/quote/norman-citylights";
import { ULTIMATE_FAUX_VALANCES, ULTIMATE_FAUX_FITS, ULTIMATE_FAUX_WANDS } from "@/lib/quote/norman-ultimate-faux";
import { SMARTPRIVACY_VALANCES, SMARTPRIVACY_FITS, SMARTPRIVACY_WAND_DROPS } from "@/lib/quote/norman-smartprivacy";
import { HONEYCOMB_MOTOR_ACCESSORY_KEYS, HONEYCOMB_WAND_LENGTHS } from "@/lib/quote-v2/norman-honeycomb-motor-accessories";
import { HONEYCOMB_GUARD_COLORS, HONEYCOMB_MAGNET_COLORS } from "@/lib/quote-v2/norman-honeycomb-hardware";
import { SMARTDRAPE_CEILING_ATTACHMENTS, smartdrapeKeystoneChoices } from "@/lib/quote-v2/norman-smartdrape-hardware";
import { SMARTDRAPE_CHARGING_WAND_LENGTHS } from "@/lib/quote-v2/norman-smartdrape-motor-accessories";
import { SMARTDRAPE_HEADRAIL_COLORS, SMARTDRAPE_CHARGING_WAND_COLORS, smartdrapeSecondColors } from "@/lib/quote-v2/norman-smartdrape";
import { perfectsheerSavedCommonForDisplay, PERFECTSHEER_RETURNS, PERFECTSHEER_JOINERY } from "@/lib/quote-v2/norman-perfectsheer-valance";
import { PERFECTSHEER_WAND_LENGTHS } from "@/lib/quote-v2/norman-perfectsheer-motor-accessories";
import { PERFECTSHEER_LIGHT_GUARDS, PERFECTSHEER_BASIC_GUARD_COLORS, PERFECTSHEER_WOOD_GUARD_COLORS, PERFECTSHEER_MAGNET_COLORS } from "@/lib/quote-v2/norman-perfectsheer-hardware";
import { validateNormanShadeMotorization } from "@/lib/quote-v2/norman-shade-motorization";
import { PERFECTSHEER_POWER_SOURCES, PERFECTSHEER_VALANCES, PERFECTSHEER_WOOD_FINISHES, PERFECTSHEER_WAND_COLORS, PERFECTSHEER_FABRIC_CODES } from "@/lib/quote-v2/norman-perfectsheer";
import { smartfoldSavedCommonValanceForDisplay, SMARTFOLD_JOINERY, SMARTFOLD_RETURNS } from "@/lib/quote-v2/norman-smartfold-valance";
import { validateNormanFamilyRules } from "@/lib/quote-v2/norman-family-rules";
import { SMARTFOLD_INSTALLATIONS, SMARTFOLD_HOLD_DOWNS, SMARTFOLD_MAGNET_COLORS, SMARTFOLD_POLES, SMARTFOLD_LIGHT_GUARD_COLORS } from "@/lib/quote-v2/norman-smartfold-hardware";
import { SMARTFOLD_HARDWARE_COLORS, SMARTFOLD_HEM_COLORS, SMARTFOLD_FASCIA_COLORS, SMARTFOLD_END_CAP_COLORS, SMARTFOLD_PREMIUM_HEM_COLORS, SMARTFOLD_WOOD_VALANCE_COLORS, SMARTFOLD_CHAIN_COLORS } from "@/lib/quote-v2/norman-smartfold-style";
import { NormanContractDesignOptions } from "@/components/crm/NormanContractDesignOptions";
import { isNormanContractProduct } from "@/lib/quote/norman-contract";
import { SanClementeDesignOptions } from "@/components/crm/SanClementeDesignOptions";
import { isSanClementeProduct } from "@/lib/quote/norman-san-clemente";
import { CITYLIGHTS_FINISH_BY_CODE, PALLADIAN_COLORS, PALLADIAN_WITH_PRODUCT_IDS, SMARTFOLD_FABRICS } from "@/lib/quote/norman-current-assortment";
import { pricingBlockReasonMessage } from "@/lib/quote/pricing-block-reason";
import { ManufacturerManualQuoteBadge } from "@/components/crm/ManufacturerManualQuoteBadge";
import {
  calculateCustomerCharges,
  storedCustomerCharges,
  customerChargeLabels,
} from "@/lib/quote/customer-charges";
import { lotusCustomerDeliveryBlock } from "@/lib/quote/lotus-authority";
import { LotusDesignOptions, lotusProgramSelectionPatch } from "@/components/crm/LotusDesignOptions";
import { QuoteLinePriceReadout } from "./QuoteLinePriceReadout";
import { QuoteConfigurationIssues } from "./QuoteConfigurationIssues";
import { quotePricingInputs } from "@/lib/quote-v2/quote-input-policy";
import { TemporaryShadeOption } from "@/components/quote/TemporaryShadeOption";
import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  createContext,
  useContext,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Card, CardContent, CardHeader } from "@mts/components/ui/card";
import { Button } from "@mts/components/ui/button";
import { Input } from "@mts/components/ui/input";
import { Label } from "@mts/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@mts/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@mts/components/ui/tabs";
import { Checkbox } from "@mts/components/ui/checkbox";
import {
  AlertTriangle,
  ArrowLeftRight,
  Archive,
  ChevronDown,
  Copy,
  CopyCheck,
  Calculator,
  FileText,
  Lightbulb,
  Lock,
  Loader2,
  Plus,
  Ruler,
  Search,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@mts/lib/utils";
import { MobileCatalogPicker, type MobileCatalogPickerItem } from "./MobileCatalogPicker";
import { MOBILE_INSTALL_LABELS, MobileInstallOptions } from "./MobileInstallOptions";
import { formatDimensions } from "@mts/types/quote";
import {
  SHUTTER_LOUVER_SIZES,
  SHUTTER_TILT_TYPES,
  SHUTTER_HINGE_COLORS,
  SHUTTER_PANEL_CONFIGS,
  SHUTTER_AUTO_VARIANTS,
  ONYX_WOOD_MATERIALS,
  ONYX_POLY_MATERIALS,
  ONYX_ORDER_SHUTTER_TYPES,
  ONYX_SIZE_TYPES,
  ONYX_MOUNT_TYPES,
  ONYX_FRAME_SIDE_OPTIONS,
  ONYX_TILT_TYPES,
  ONYX_HINGE_COLORS,
  ONYX_PANEL_CONFIGS,
  ONYX_EXTENSION_ROD_OPTIONS,
  ONYX_T_POST_OPTIONS,
  ONYX_ASTRAGAL_OPTIONS,
  ONYX_TRACK_TYPES,
  ONYX_SPECIALTY_SHAPES,
  ONYX_SPECIALTY_CATEGORIES,
  ONYX_BYPASS_TYPES,
  ONYX_FOLDING_DIRECTIONS,
  ONYX_FACIA_TYPES,
  ONYX_DIVIDER_RAIL_LOCATIONS,
  ONYX_COLORS,
  ONYX_POLY_FRAME_TYPES,
  ONYX_WOOD_FRAME_TYPES,
  NORMAN_WOODLORE_FRAME_TYPES,
  ROLLER_MOUNT_TYPES,
  ROLLER_SHADE_TYPES,
  ROLLER_LIFT_SYSTEMS,
  ROLLER_VALANCES,
  ROLLER_HEM_BARS,
  ROLLER_ROLL_TYPES,
  ROLLER_CORD_LOOP_RELEASES,
  ROLLER_PREMIUM_HARDWARE_COLORS,
  ROLLER_APPLICATIONS,
  ROLLER_COUPLING_ARRANGEMENTS,
  ROLLER_TOP_TREATMENT_CLASSES,
  ROLLER_POWER_CONFIGURATIONS,
  getRollerFabricPriceGroup,
  getRomanFabricPriceGroup,
  ROMAN_MOUNT_TYPES,
  ROMAN_SHADE_TYPES,
  ROMAN_LIFT_SYSTEMS,
  ROMAN_VALANCES,
  ROMAN_VALANCE_RETURNS_INSIDE,
  ROMAN_VALANCE_RETURNS_OUTSIDE,
  ROMAN_CHAIN_TYPES,
  ROMAN_CHAIN_COLORS,
  ROMAN_CHAIN_LOCATIONS,
  ROMAN_CHAIN_LENGTHS,
  ROMAN_POLE_OPTIONS,
  ROMAN_POLE_LENGTHS,
  ROMAN_LININGS,
  ROMAN_BACK_HEM_BARS,
  ROMAN_FABRIC_ORIENTATIONS,
  ROMAN_SEAMING_OPTIONS,
  ROMAN_RIBBON_TAPE_COLORS,
  ROMAN_HOLD_DOWNS,
  ROMAN_MAGNET_COLORS,
  ROMAN_POWER_SOURCES,
  ROMAN_AUTOMATE_POWER_SOURCES,
  ROMAN_REMOTES_NORMAN,
  ROMAN_REMOTES_AUTOMATE,
  ROMAN_BACK_SHADE_FABRICS,
  getRomanFoldStylesFor,
  getRomanFabricCategoryNamesFor,
  getRomanFabricCategoryForColor,
  getRomanFabricCategoryName,
  getRomanFabricCanonicalLabel,
  getRomanFabricColorsForCategory,
  HONEYCOMB_MOUNT_TYPES,
  HONEYCOMB_CELL_SIZES,
  HONEYCOMB_LIGHT_CONTROL,
  HONEYCOMB_RAIL_COLORS,
  HONEYCOMB_POLE_OPTIONS,
  HONEYCOMB_HOLD_DOWNS,
  HONEYCOMB_SHADE_TYPES_2ON1,
  HONEYCOMB_CHAIN_LOCATIONS,
  HONEYCOMB_CHAIN_LENGTHS,
  HONEYCOMB_AUTOMATE_POWER_SOURCES,
  HONEYCOMB_APPLICATIONS,
  HONEYCOMB_FRAME_APPLICATIONS,
  HONEYCOMB_FRAME_TYPES,
  HONEYCOMB_SLOPED_FRAME_TYPES,
  HONEYCOMB_SPECIALTY_SHAPES,
  HONEYCOMB_SPLIT_SPLICE_OPTIONS,
  HONEYCOMB_SIDE_BY_SIDE_POSITIONS,
  canonicalizeHoneycombCellSize,
  getHoneycombMotorsFor,
  getHoneycombOperatingSystemsFor,
  honeycombOperatingSystemAllows2On1,
  isHoneycombChainOperatingSystem,
  isHoneycombCordlessPoleOperatingSystem,
  isHoneycombDayNightOperatingSystem,
  isHoneycombTwoFabricOperatingSystem,
  isHoneycombFrameCellSize,
  isHoneycombMotorizedOperatingSystem,
  PERFECTSHEER_MOUNT_TYPES,
  PERFECTSHEER_LIGHT_CONTROL,
  PERFECTSHEER_LIFT_SYSTEMS,
  MINI_BLIND_MOUNT_TYPES,
  MINI_BLIND_SLAT_SIZES,
  FAUX_WOOD_MOUNT_TYPES,
  FAUX_WOOD_SLAT_SIZES,
  FAUX_WOOD_PRODUCT_LINES,
  WOOD_BLIND_MOUNT_TYPES,
  WOOD_BLIND_SLAT_SIZES,
  VERTICAL_MOUNT_TYPES,
  VERTICAL_FABRIC_GROUPS,
  VERTICAL_CONTROL_TYPES,
  VERTICAL_STACK_OPTIONS,
  VERTICAL_DRAW_OPTIONS,
  VERTICAL_SIDE_BY_SIDE_POSITIONS,
  getVerticalFabricPriceGroup,
  SMARTDRAPE_MOUNT_TYPES,
  SMARTDRAPE_SHADE_TYPES,
  SMARTDRAPE_STACK_OPTIONS,
  SMARTDRAPE_CONTROL_TYPES,
  SMARTDRAPE_CONTROL_SIDES,
  PRODUCT_TYPES,
} from "@mts/lib/quoteConstants";
import {
  WOOD_SHUTTER_ROUTES,
  getAutoShutterRoutePatch,
  getNormanShutterRoutePatch,
  getWoodShutterRoutePatch,
  type ShutterRoutePatch,
  type WoodShutterRoute,
} from "@mts/lib/quoteShutterRouting";
import {
  getHoneycombFabricGroups,
} from "@mts/lib/fabricCatalog";
import {
  getHoneycombDealerFabricTypesFor,
  isHoneycombDealerColorAvailable,
  isHoneycombDealerColorSurcharged,
} from "@mts/lib/honeycombDealerFabrics";
import {
  ROLLER_FABRIC_COLOR_CODE_DETAIL,
  ROLLER_FABRIC_COLOR_COLLECTION_DETAIL,
  ROLLER_FABRIC_COLOR_ID_DETAIL,
  ROLLER_FABRIC_COLOR_NAME_DETAIL,
  ROLLER_FABRIC_COLOR_TYPE_DETAIL,
  findMtsRollerFabricColorBySelection,
  getMtsRollerFabricCollections,
  getMtsRollerProgramLabel,
  searchMtsRollerFabricColors,
  type MtsRollerFabricColor,
} from "@mts/lib/normanRollerFabricCatalog";
import {
  PRODUCT_COLOR_CODE_DETAIL,
  PRODUCT_COLOR_COLLECTION_DETAIL,
  PRODUCT_COLOR_ID_DETAIL,
  PRODUCT_COLOR_NAME_DETAIL,
  PRODUCT_COLOR_PRODUCT_ID_DETAIL,
  PRODUCT_COLOR_PROGRAM_DETAIL,
  PRODUCT_COLOR_SURCHARGE_DETAIL,
  PRODUCT_COLOR_TYPE_DETAIL,
  findMtsProductColorById,
  findMtsProductColorBySelection,
  getMtsProductColorFieldLabel,
  getMtsProductColorProgramLabel,
  getMtsProductColorValue,
  getV2HoneycombFabricFamiliesForCellSize,
  getVerticalFabricGroupSelection,
  isMtsProductColorSelectionAvailableForContext,
  productColorLabel,
  searchMtsProductColors,
  supportsMtsProductColorSearch,
  type ProductColorOption,
} from "@mts/lib/productColorCatalog";
import { specialtyShutterSketch, FRENCH_DOOR_SKETCH_TYPES } from "@/lib/quote/specialty-shutter-illustrations";
import { SpecialtyShutterSketch } from "@/components/quote/SpecialtyShutterSketch";
import type { SpecialtyShape } from "@mts/lib/quoteConstants";
import type { SalesQuoteLineItem, SalesQuoteDesign } from "@mts/types/quote";
import { historicalUnitPrice } from "@/lib/crm/historical-quote-price-lock";
import {
  getRollerV2UiFacets,
  pruneRollerV2UiSelection,
} from "@/lib/quote-v2/roller-ui-facets";
import {
  expectedRollerMotorForPowerConfiguration,
  rollerMotorChargeForPowerConfiguration,
} from "@/lib/quote-v2/roller-motor";
import {
  LOTUS_FAUX_WOOD_PRODUCT_ID,
  isLotusFauxWoodProductId,
  lotusFauxWoodConfigurationForProgram,
  LOTUS_TWO_BLIND_VERSION,
  lotusFauxTwoBlindSupported,
  lotusFauxWoodProgramProfile,
  lotusFauxWoodProgramProfileForCode,
  lotusFauxWoodProgramProfiles,
} from "@/lib/quote-v2/lotus-faux-wood";
import {
  ROLLER_MOTORIZATION_SELECTIONS_KEY,
  rollerBaseMotorUnitsForConfiguration,
  type CanonicalMotorizationSelection,
} from "@/lib/quote-v2/roller-motor-contract";
import {
  isMarkedSelectedQuoteDesign,
  preferredSavedQuoteVariant,
} from "@/lib/quote-v2/selected-design";
import { getCatalogPricingProvenance, getProduct } from "@/lib/quote/catalog";
import { isPolarQuoteOnlyProductId, polarQuoteOnlyOptions } from "@/lib/quote/quote-only-policy";
import {
  getMotorizationGroupsForProduct,
  POLAR_EXTERIOR_GUIDE_FIELD,
  POLAR_EXTERIOR_MOTORIZATION_FIELD,
  POLAR_INTERIOR_FABRIC_ORIENTATION_FIELD,
  POLAR_INTERIOR_MOTORIZATION_FIELD,
  POLAR_DRAPERY_MOTORIZATION_FIELD,
  POLAR_AWNING_MOTORIZATION_FIELD,
} from "@/lib/quote/product-options";
import { isNormanGridDesign } from "@mts/lib/normanGridPricing";
import { lookupWholesaleLedgerCost } from "@/lib/quote/wholesale-ledger";
import {
  measurementToInches,
  getProductPriceBreakdown,
  calculateSqft,
  calculateLegacySurchargeTotal,
  resolveLegacySurchargeQuantities,
  isOnyxAreaSurcharge,
  resolveShutterPricingDimensions,
  type ProductPriceBreakdown,
} from "@mts/lib/pricingEngine";
import {
  automaticPricingInputSignature,
  automaticPricingSnapshotOptions,
  automaticPricingTrigger,
  clearDerivedAutomaticPrice,
  physicalUnitsPerWindow,
  stripDerivedAutomaticPrice,
} from "@/lib/quote/automatic-price-state";
import { getHoneycombShadeSpecWarnings } from "@mts/lib/honeycombShadeSpecs";
import { getRollerShadeSpecWarnings } from "@mts/lib/rollerShadeSpecs";
import { getRomanShadeSpecWarnings } from "@mts/lib/romanShadeSpecs";
import { getCatalogRestrictionWarnings } from "@mts/lib/catalogRestrictionWarnings";
import {
  getMiniBlindAutomaticSurcharges,
  getMiniBlindDefaultLightControl,
  getMiniBlindLightControlOptions,
  getMiniBlindSpecWarnings,
} from "@mts/lib/miniBlindOptions";
import {
  calculateDiscountedPrice,
  removeQuoteDesignDiscount,
  type QuoteDiscountPercent,
} from "@mts/lib/quoteDiscounts";
import {
  getAutomaticShutterOptionSurcharges,
  getInvisibleTiltPanelRate,
  isInvisibleTiltPanelSelectionMissing,
} from "@mts/lib/shutterOptionSurcharges";
import {
  PricingAuditPanel,
  type PricingAuditSurcharge,
  type PricingAuditWholesaleCost,
} from "@mts/components/crm/quote-builder/PricingAuditPanel";
import {
  FAUX_WOOD_SURCHARGES,
  HONEYCOMB_SURCHARGES,
  MOTORIZATION_OPTIONS,
  NORMAN_SHUTTER_PROGRAMS,
  ONYX_SHUTTER_FIXED_SURCHARGES,
  ONYX_SHUTTER_PERCENTAGE_SURCHARGES,
  ONYX_SHUTTER_PROGRAMS,
  PERFECTSHEER_SURCHARGES,
  ROLLER_MOTORIZATION,
  ROLLER_SURCHARGES,
  ROMAN_SURCHARGES,
  getRomanFabricValancePrice,
  getRollerValanceLadder,
  getRollerValanceSurchargePrice,
  SHUTTER_FIXED_SURCHARGES,
  SHUTTER_PERCENTAGE_SURCHARGES,
  SMARTDRAPE_SURCHARGES,
  VERTICAL_SURCHARGES,
  WOOD_BLIND_SURCHARGES,
  type MotorOption,
  type ShutterProgram,
  type Surcharge,
} from "@mts/lib/pricingData";
import { shutterRetailProgramName, useRetailPriceStore } from "@mts/stores/retailPriceStore";
import { useQuoteBuilderDatabase } from "@mts/integrations/supabase/quoteBuilderDatabase";
import { calculateLineItemDesignTotal } from "@mts/lib/quoteTotals";
import { authoritativeDesignPriceIssue, manualMerchandisePriceForDisplay } from "@mts/lib/quotePricingDisplay";
import { clearNormanMotorPowerConnection } from "@mts/lib/normanMotorPowerTransition";
import { normanSavedPricingAudit } from "@mts/lib/normanSavedPricingAudit";
import {
  manufacturerStampFromLabel,
  resolveManufacturerStamp,
} from "./manufacturerStamp";
import { CustomModePanel } from "./CustomModePanel";
import {mobileQuoteFieldPurpose,mobileFieldLabels} from '@/lib/quote/mobile-quote-field-policy';
import {mobileQuoteOptionRequirement} from '@/lib/quote/quote-option-parity';
import type {
  ManufacturerComparisonProgram,
  ManufacturerComparisonResponse,
  QuoteLabCatalogProduct,
  QuoteLabCatalogResponse,
} from "@/lib/quote-lab/types";
import { quoteLabProductType } from "@/lib/quote-lab/builder";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type CrmQuoteCatalogPayload = {
  catalog?: {
    source?: string;
    effectiveDate?: string;
    products?: Array<
      Omit<QuoteLabCatalogProduct, "motorizationGroups"> & {
        motorizationGroups?: string[];
      }
    >;
    motorization?: Array<{
      groupId: string;
      name: string;
      options: Array<{
        id: string;
        name: string;
        price: number | null;
        priceByProduct?: Record<string, number | null>;
      }>;
    }>;
  };
};

type QuoteBuilderCatalogResponse = Pick<
  QuoteLabCatalogResponse,
  "source" | "effectiveDate" | "products"
>;

const quoteBuilderCatalogPromises = new Map<
  "crm" | "quote-lab",
  Promise<QuoteBuilderCatalogResponse>
>();

export function normalizeCrmQuoteCatalog(
  payload: CrmQuoteCatalogPayload,
): QuoteBuilderCatalogResponse {
  const catalog = payload.catalog;
  if (
    !catalog ||
    typeof catalog.source !== "string" ||
    typeof catalog.effectiveDate !== "string" ||
    !Array.isArray(catalog.products) ||
    !Array.isArray(catalog.motorization)
  ) {
    throw new Error("Catalog response is malformed");
  }
  const motorizationById = new Map(
    catalog.motorization.map((group) => [group.groupId, group]),
  );
  return {
    source: catalog.source,
    effectiveDate: catalog.effectiveDate,
    products: catalog.products.map((product) => ({
      ...product,
      productType: quoteLabProductType(product.id) ?? product.productType,
      motorizationGroups: (product.motorizationGroups ?? []).flatMap((groupId) => {
        const group = motorizationById.get(groupId);
        if (!group) return [];
        return [{
          ...group,
          options: group.options.flatMap((option) => {
            const hasProductPrice = Boolean(
              option.priceByProduct && product.id in option.priceByProduct,
            );
            const mappedPrice = hasProductPrice
              ? option.priceByProduct?.[product.id]
              : option.price;
            if (hasProductPrice && mappedPrice == null) return [];
            return [{
              ...option,
              price: mappedPrice ?? null,
            }];
          }),
        }];
      }),
    })),
  };
}

export async function loadQuoteBuilderCatalog() {
  const browserClient = getSupabaseBrowserClient();
  const { data } = browserClient
    ? await browserClient.auth.getSession()
    : { data: { session: null } };
  const session = data.session;
  const mode = session ? "crm" : "quote-lab";
  const cached = quoteBuilderCatalogPromises.get(mode);
  if (cached) return cached;

  const request = fetch(
    mode === "crm" ? "/api/crm/quote-catalog" : "/api/quote-lab/catalog",
    {
      cache: "no-store",
      headers: session
        ? { Authorization: `Bearer ${session.access_token}` }
        : undefined,
    },
  ).then(async (response) => {
    if (!response.ok) throw new Error("Catalog unavailable");
    return mode === "crm"
      ? normalizeCrmQuoteCatalog(
          (await response.json()) as CrmQuoteCatalogPayload,
        )
      : (await response.json()) as QuoteBuilderCatalogResponse;
  });
  const withDrapery = request.then(catalog => ({ ...catalog, products: [
    ...catalog.products.filter(product => product.id !== DRAPERY_CATALOG_PRODUCT.id),
    DRAPERY_CATALOG_PRODUCT,
  ] }));
  quoteBuilderCatalogPromises.set(mode, withDrapery);
  withDrapery.catch(() => {
    if (quoteBuilderCatalogPromises.get(mode) === withDrapery) {
      quoteBuilderCatalogPromises.delete(mode);
    }
  });
  return withDrapery;
}

const QuoteBuilderCatalogProductsContext = createContext<readonly QuoteLabCatalogProduct[] | null>(null);
const MobileDesignCardContext = createContext(false);
const MobileQuoteProductTypeContext = createContext("");
const MobileQuotePolicyContext = createContext<{manufacturer?:string|null;productId?:string;control?:string}>({});

export interface SideBySideLineOption {
  lineId: string;
  label: string;
  design: SalesQuoteDesign;
}

export interface DesignCardProps {
  lineItem: SalesQuoteLineItem;
  lineNumber: number;
  lineNumberLabel?: string;
  designs: SalesQuoteDesign[];
  authoritativeV2?: boolean;
  mobilePresentation?: boolean;
  catalogProducts?: readonly QuoteLabCatalogProduct[];
  onUpdateDesign: (
    design: Partial<SalesQuoteDesign> & { line_item_id: string; variant: string },
    origin?: "user",
  ) => void;
  onCopyAll: () => void;
  onCopySome: () => void;
  onStack: () => void;
  copyMode: "none" | "all" | "some";
  isCopyTarget: boolean;
  isSelectedTarget: boolean;
  onToggleCopyTarget: () => void;
  discountPercents?: readonly QuoteDiscountPercent[];
  onApplyDiscount?: (percent: QuoteDiscountPercent) => void;
  isDiscountPending?: boolean;
  isPriceLocked?: boolean;
  onSaveLinePrice: (variant: string, price: number) => Promise<void>;
  onOpenMeasurement?: () => void;
  onDelete?: () => void;
  onCopyItem?: () => void;
  onChangeProductType?: (productType: string) => void;
  onUpdateRoomName?: (roomName: string) => void;
  onUpdateQuantity?: (quantity: number) => void;
  sideBySideLineOptions?: readonly SideBySideLineOption[];
  historicalDesignUnitPrices?: Readonly<Record<string, number>>;
}

// --- Types ---

// CompletedStep type used dynamically
type CompletedStep = {
  key: string;
  label: string;
  value: string;
};
void (0 as unknown as CompletedStep);

interface DefiningStep {
  key: string;
  label: string;
  field: string;
  options: readonly string[];
}

const NORMAN_WOOD_MATERIALS = ["Normandy Painted", "Normandy Stained"] as const;

interface GridOptionButtons {
  key: string;
  label: string;
  field: string;
  type: "buttons";
  options: readonly string[];
}

interface GridOptionSelect {
  key: string;
  label: string;
  field: string;
  type: "select";
  options: readonly string[];
}

interface GridOptionYesNo {
  key: string;
  label: string;
  field: string;
  type: "yes-no";
  noFirst?: boolean;
}

interface GridOptionText {
  key: string; label: string; field: string; type: "text"; placeholder?: string;
}

interface GridOptionNumber {
  key: string;
  label: string;
  field: string;
  type: "number";
  min?: number;
  max?: number;
  step?: string;
  placeholder?: string;
  unit?: string;
}

type GridOption = GridOptionButtons | GridOptionSelect | GridOptionYesNo | GridOptionNumber | GridOptionText;
type GridSelectGroup = { label: string; items: readonly string[] };
type OptionSlotRequirement = "mandatory" | "optional";

// --- Helpers ---

const INSTALL_MORE_OPTIONS: GridOptionYesNo[] = [
  {
    key: "hard_surface",
    label: "Hard Surface Install",
    field: "hard_surface_install",
    type: "yes-no",
    noFirst: true,
  },
  {
    key: "ladder",
    label: "Requires Ladder Over 15ft",
    field: "ladder_over_15ft",
    type: "yes-no",
    noFirst: true,
  },
  {
    key: "takedown",
    label: "Requires Takedown",
    field: "requires_takedown",
    type: "yes-no",
    noFirst: true,
  },
];

const BOOLEAN_FIELDS = new Set(["hard_surface_install", "ladder_over_15ft", "requires_takedown"]);
type FabricMetadataKeys = {
  id: string;
  productId: string;
  programId: string;
  collection: string;
  code: string;
  name: string;
  fabricType: string;
  surchargeId: string;
};

const FRONT_FABRIC_METADATA_KEYS: FabricMetadataKeys = {
  id: PRODUCT_COLOR_ID_DETAIL,
  productId: PRODUCT_COLOR_PRODUCT_ID_DETAIL,
  programId: PRODUCT_COLOR_PROGRAM_DETAIL,
  collection: PRODUCT_COLOR_COLLECTION_DETAIL,
  code: PRODUCT_COLOR_CODE_DETAIL,
  name: PRODUCT_COLOR_NAME_DETAIL,
  fabricType: PRODUCT_COLOR_TYPE_DETAIL,
  surchargeId: PRODUCT_COLOR_SURCHARGE_DETAIL,
};

export const BACK_FABRIC_COLOR_ID_DETAIL = "back_fabric_color_id";
export const BACK_FABRIC_PRODUCT_ID_DETAIL = "back_fabric_product_id";
export const BACK_FABRIC_PROGRAM_DETAIL = "back_fabric_program_id";
export const BACK_FABRIC_COLLECTION_DETAIL = "back_fabric_color_collection";
export const BACK_FABRIC_CODE_DETAIL = "back_fabric_color_code";
export const BACK_FABRIC_NAME_DETAIL = "back_fabric_color_name";
export const BACK_FABRIC_TYPE_DETAIL = "back_fabric_color_type";
export const BACK_FABRIC_SURCHARGE_DETAIL = "back_fabric_surcharge_id";

const BACK_FABRIC_METADATA_KEYS: FabricMetadataKeys = {
  id: BACK_FABRIC_COLOR_ID_DETAIL,
  productId: BACK_FABRIC_PRODUCT_ID_DETAIL,
  programId: BACK_FABRIC_PROGRAM_DETAIL,
  collection: BACK_FABRIC_COLLECTION_DETAIL,
  code: BACK_FABRIC_CODE_DETAIL,
  name: BACK_FABRIC_NAME_DETAIL,
  fabricType: BACK_FABRIC_TYPE_DETAIL,
  surchargeId: BACK_FABRIC_SURCHARGE_DETAIL,
};

const ROLLER_MOTOR_TYPE_OPTIONS = [
  ...new Set(
    MOTORIZATION_OPTIONS.filter((option) => /motor|autowand/i.test(option.name)).map(
      (option) => option.name
    )
  ),
] as readonly string[];

interface QuoteSurcharge {
  id: string;
  name: string;
  type: "percentage" | "fixed";
  value: number;
  quantity: number;
  category: string;
  portalLabel?: string;
  billingBasis?: "square_foot";
}

interface SurchargeCatalogItem extends QuoteSurcharge {
  applicableTo?: string[];
}

function slugifySurcharge(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toCatalogItem(
  productType: string,
  surcharge: Surcharge,
  category: string
): SurchargeCatalogItem {
  const portalName =
    productType === "Smart Drapes" && surcharge.name === "Additional Vanes (6)"
      ? "Additional SmartDrape Vanes (Pack of 6)"
      : surcharge.name;

  return {
    id: slugifySurcharge(
      `${productType}-${category}-${portalName}-${surcharge.type}-${surcharge.value}`
    ),
    name: portalName,
    portalLabel: portalName,
    type: surcharge.type,
    value: surcharge.value,
    quantity: 1,
    category,
    applicableTo: surcharge.applicableTo,
    billingBasis: surcharge.billingBasis,
  };
}

function dedupeSurcharges(items: SurchargeCatalogItem[]): SurchargeCatalogItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function getSelectedSurcharges(design: SalesQuoteDesign | undefined): QuoteSurcharge[] {
  const raw = (design?.options_json as Record<string, unknown> | undefined)?.surcharges;
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => item as Partial<QuoteSurcharge>)
    .filter((item) => item.id && item.name && item.type && typeof item.value === "number")
    .map((item) => ({
      id: item.id as string,
      name: item.name as string,
      type: item.type as "percentage" | "fixed",
      value: item.value as number,
      quantity: Math.max(1, Number(item.quantity) || 1),
      category: item.category || "Surcharges",
      portalLabel: item.portalLabel,
      ...(item.billingBasis === "square_foot" ? { billingBasis: "square_foot" as const } : {}),
    }));
}

function toAutomaticSurcharge(
  productType: string,
  surcharge: Surcharge | undefined,
  category: string,
  displayName?: string
): QuoteSurcharge | null {
  if (!surcharge) return null;

  const item = toCatalogItem(productType, surcharge, category);
  return {
    id: item.id,
    name: displayName || item.name,
    type: item.type,
    value: item.value,
    quantity: 1,
    category,
    portalLabel: displayName || item.portalLabel,
  };
}

function findSurcharge(catalog: Surcharge[], name: string): Surcharge | undefined {
  return catalog.find((item) => item.name === name);
}

function appendSurcharge(items: QuoteSurcharge[], surcharge: QuoteSurcharge | null): void {
  if (!surcharge || items.some((item) => item.id === surcharge.id)) return;
  items.push(surcharge);
}

function dedupeQuoteSurcharges(items: QuoteSurcharge[]): QuoteSurcharge[] {
  const seen = new Set<string>();
  const result: QuoteSurcharge[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

function getMotorBrand(design: SalesQuoteDesign | undefined): MotorOption["brand"] | undefined {
  const motorType = design?.motor_type;
  const remoteType = design?.remote_type;
  const selected = MOTORIZATION_OPTIONS.find(
    (option) => option.name === motorType || option.name === remoteType
  );
  return selected?.brand;
}

function getMotorOptionSurcharge(
  productType: string,
  optionName: string | null | undefined,
  preferredBrand?: MotorOption["brand"]
): QuoteSurcharge | null {
  if (!optionName) return null;

  const option =
    MOTORIZATION_OPTIONS.find(
      (candidate) => candidate.name === optionName && candidate.brand === preferredBrand
    ) || MOTORIZATION_OPTIONS.find((candidate) => candidate.name === optionName);

  if (!option) return null;

  return {
    id: slugifySurcharge(`${productType}-automatic-motorization-${option.brand}-${option.name}`),
    name: `${option.brand}: ${option.name}`,
    type: "fixed",
    value: option.price,
    quantity: 1,
    category: "Motorization Components",
    portalLabel: option.name,
  };
}

export function getAutomaticOptionSurcharges(
  productType: string,
  design: SalesQuoteDesign | undefined,
  width?: number | null
): QuoteSurcharge[] {
  if (!design) return [];
  if (design.supplier?.trim().toLowerCase() === "lotus") return [];

  const surcharges: QuoteSurcharge[] = [];
  const opts = (design.options_json as Record<string, unknown> | undefined) || {};
  const liftSystem = design.lift_system;
  const lightControl = String(opts.light_control || "");
  const cellSize = String(opts.cell_size || "");
  const controlType = String(opts.control_type || "");
  const cordLoopRelease = String(opts.cord_loop_release || "");
  const hubRequired =
    opts.hub_required === true ||
    String(opts.hub_required || "").toLowerCase() === "true" ||
    String(opts.hub_required || "").toLowerCase() === "yes";
  const motorBrand = getMotorBrand(design);

  if (productType === "Shutters") {
    for (const surcharge of getAutomaticShutterOptionSurcharges(design, productType)) {
      appendSurcharge(surcharges, surcharge);
    }
  }

  if (productType === "Mini Blinds") {
    for (const surcharge of getMiniBlindAutomaticSurcharges(opts)) {
      appendSurcharge(surcharges, surcharge);
    }
  }

  if (productType === "Roller Shades") {
    // Automatic surcharges per the Norman 2026 Retail Guide (July 1, 2026),
    // Soluna Roller Shades page.
    if (liftSystem === "Smart Release" || cordLoopRelease === "Smart Release") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROLLER_SURCHARGES, "SmartRelease"),
          "Lift System",
          "Smart Release"
        )
      );
    }
    if (design.shade_type === "Dual Rollers") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROLLER_SURCHARGES, "Dual Shade"),
          "Shade Type"
        )
      );
    }
    // The current guide distinguishes a common cover from coupled hardware.
    // V2 holds its shared-valance allocation separately; do not invent a
    // coupled-shade charge in the staff fallback audit. Keep legacy behavior.
    if (design.shade_type === "Common Valance" && opts.quote_v2_backend !== true) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROLLER_SURCHARGES, "Coupled Shade"),
          "Shade Type"
        )
      );
    }
    const valancePrice = getRollerValanceSurchargePrice(design.valance, width ?? 0);
    if (valancePrice !== null) {
      appendSurcharge(surcharges, {
        id: slugifySurcharge(`${productType}-automatic-valance-${getRollerValanceLadder(design.valance)}`),
        name: `Valance / Fascia (${design.valance})`,
        type: "fixed",
        value: valancePrice,
        quantity: 1,
        category: "Automatic Option Surcharges",
        portalLabel: design.valance ?? "Valance",
      });
    }
    if (String(opts.premium_hardware || "") === "Yes") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROLLER_SURCHARGES, "Cordless Operating Pole / Premium Hardware"),
          "Premium Hardware"
        )
      );
    }
  }

  if (productType === "Honeycomb Shades") {
    // Automatic surcharges per the Norman 2026 Retail Guide (July 1, 2026),
    // Portrait Honeycomb page. Legacy lift-system values ("Smart Release",
    // "Top Down-Bottom Up") from saved quotes keep resolving.
    const operatingSystem = liftSystem || "";
    const canonicalCellSize = canonicalizeHoneycombCellSize(cellSize) || "";
    const isFrameSize = isHoneycombFrameCellSize(canonicalCellSize);
    const isSmartFitOs = operatingSystem.startsWith("SmartFit");
    // Legacy saved designs marked dual SmartFit shades via shade_type.
    const isDualSmartFit =
      operatingSystem === "SmartFit Dual Shade" || design.shade_type === "Day/Night*";

    if (operatingSystem === "SmartRelease" || operatingSystem === "Smart Release") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(HONEYCOMB_SURCHARGES, "SmartRelease"),
          "Operating System",
          "SmartRelease"
        )
      );
    } else if (operatingSystem.includes("Cord Loop")) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(HONEYCOMB_SURCHARGES, "Continuous Cord Loop"),
          "Operating System"
        )
      );
    }

    if (
      operatingSystem.includes("TDBU") ||
      /\bTD\b/.test(operatingSystem) ||
      operatingSystem === "Top Down-Bottom Up"
    ) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(HONEYCOMB_SURCHARGES, "TDBU (Top Down Bottom Up)"),
          "Operating System",
          "TDBU | TD"
        )
      );
    }

    if (isFrameSize) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(
            HONEYCOMB_SURCHARGES,
            isDualSmartFit ? "SmartFit Dual Shade with Frame" : "SmartFit with Frame"
          ),
          "Shade Size"
        )
      );
    } else if (isSmartFitOs) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(
            HONEYCOMB_SURCHARGES,
            operatingSystem === "SmartFit Dual Shade" ? "SmartFit Dual Shade" : "SmartFit"
          ),
          "Operating System"
        )
      );
    }

    // Day & Night systems are priced as two shades (100% of the grid price).
    if (isHoneycombDayNightOperatingSystem(operatingSystem)) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(HONEYCOMB_SURCHARGES, "Day & Night (priced as 2 shades)"),
          "Operating System"
        )
      );
    }

    // 20% fabric surcharge for the RD | Sheer | Solus | FR Essentials family
    // — detected from the dealer availability flag when a picker color is
    // stored, with a text fallback for legacy fabric labels.
    const fabricColorCode = String(opts[PRODUCT_COLOR_CODE_DETAIL] || "");
    const fabricHaystack = [
      String(opts[PRODUCT_COLOR_TYPE_DETAIL] || ""),
      String(opts[PRODUCT_COLOR_COLLECTION_DETAIL] || ""),
      design.fabric || "",
    ].join(" ");
    const surchargedFabric = fabricColorCode
      ? isHoneycombDealerColorSurcharged(canonicalCellSize, fabricColorCode)
      : /room darkening|blackout|sheer|solus|fr essentials/i.test(fabricHaystack) ||
        /\s(RD|BO)\b/.test(fabricHaystack);
    if (surchargedFabric) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(
            HONEYCOMB_SURCHARGES,
            "Room Darkening | Sheer | Solus | FR Essentials Fabric"
          ),
          "Fabric"
        )
      );
    }

    if (String(opts.hold_downs || "") === "Magnetic") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(HONEYCOMB_SURCHARGES, "Magnetic Hold Down"),
          "Hold Down Brackets"
        )
      );
    }
  }

  if (productType === "Roman Shades") {
    // Automatic surcharges per the Norman 2026 Retail Guide (July 1, 2026),
    // Centerpiece Roman Shades page.
    if (liftSystem === "SmartRelease") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROMAN_SURCHARGES, "SmartRelease"),
          "Control Type",
          "SmartRelease"
        )
      );
    }
    if (design.shade_type === "Day & Night") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROMAN_SURCHARGES, "Day & Night (includes roller shade)"),
          "Shade Type"
        )
      );
    }
    const foldStyleSurcharges: Record<string, string> = {
      "Ribbon Banded": "Ribbon Banding",
      "Edge Banded": "Edge Banding / Border",
      "Soft Fold": "Soft Fold",
    };
    const foldStyleSurcharge = foldStyleSurcharges[String(opts.fold_style || "")];
    if (foldStyleSurcharge) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROMAN_SURCHARGES, foldStyleSurcharge),
          "Shade Style"
        )
      );
    }
    if (design.valance === "Fabric Valance" && width && width > 0) {
      appendSurcharge(surcharges, {
        id: slugifySurcharge(`${productType}-automatic-fabric-valance`),
        name: "Fabric Valance",
        type: "fixed",
        value: getRomanFabricValancePrice(width),
        quantity: 1,
        category: "Automatic Option Surcharges",
        portalLabel: "Fabric Valance",
      });
    }
    const poleSurcharges: Record<string, string> = {
      "Pole with Attachment": "Cordless Operating Pole",
      "Attachment Only": "Pole Attachment Only",
    };
    const poleSurcharge = poleSurcharges[String(opts.poles || "")];
    if (poleSurcharge) {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(productType, findSurcharge(ROMAN_SURCHARGES, poleSurcharge), "Poles")
      );
    }
    if (String(opts.hold_downs || "") === "Magnetic") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROMAN_SURCHARGES, "Magnetic Hold Down"),
          "Hold Down Brackets"
        )
      );
    }
    if (String(opts.lining || "") === "Blackout") {
      appendSurcharge(
        surcharges,
        toAutomaticSurcharge(
          productType,
          findSurcharge(ROMAN_SURCHARGES, "Blackout Lining"),
          "Lining",
          "Blackout"
        )
      );
    }
  }

  const selectedValance = typeof design.valance === "string" ? design.valance.toLowerCase() : "";
  const hasWoodValance =
    selectedValance.includes("premium wood") || selectedValance.includes("modern wood");

  // Legacy Roman valance values only — current roller wood valances price via
  // the fascia/valance ladder above, and current roman valances via the
  // Fabric Valance ladder.
  if (productType === "Roman Shades" && hasWoodValance) {
    appendSurcharge(
      surcharges,
      toAutomaticSurcharge(
        productType,
        findSurcharge(ROMAN_SURCHARGES, "Premium Wood Light Guard"),
        "Valance"
      )
    );
  }

  if (productType === "Sheer Shades" && lightControl === "Room Darkening") {
    appendSurcharge(
      surcharges,
      toAutomaticSurcharge(
        productType,
        findSurcharge(PERFECTSHEER_SURCHARGES, "Room Darkening Fabric"),
        "Light Control",
        "Room Darkening"
      )
    );
  }

  if (
    productType === "Smart Drapes" &&
    (design.shade_type === "Room Darkening" || /room darkening/i.test(design.fabric || ""))
  ) {
    appendSurcharge(
      surcharges,
      toAutomaticSurcharge(
        productType,
        findSurcharge(SMARTDRAPE_SURCHARGES, "Room Darkening"),
        "Shade Type"
      )
    );
  }

  if (productType === "Vertical Blinds" && controlType === "Cordless Wand Operation") {
    appendSurcharge(
      surcharges,
      toAutomaticSurcharge(
        productType,
        findSurcharge(VERTICAL_SURCHARGES, "Wand Control"),
        "Control Type"
      )
    );
  }

  if (design.motor_type) {
    const motorSurcharge = getMotorOptionSurcharge(productType, design.motor_type, motorBrand);
    // Day & Night shades use two motors (guide: "use single motor surcharge X 2").
    if (
      motorSurcharge &&
      ((productType === "Roman Shades" && design.shade_type === "Day & Night") ||
        (productType === "Honeycomb Shades" && liftSystem === "Motorized Day & Night"))
    ) {
      motorSurcharge.quantity = 2;
    }
    appendSurcharge(surcharges, motorSurcharge);
  }

  if (design.remote_type) {
    appendSurcharge(
      surcharges,
      getMotorOptionSurcharge(productType, design.remote_type, motorBrand)
    );
  }

  if (hubRequired) {
    appendSurcharge(surcharges, getMotorOptionSurcharge(productType, "Hub", motorBrand));
  }

  return surcharges;
}

function getAvailableSurcharges(
  productType: string,
  design: SalesQuoteDesign | undefined
): SurchargeCatalogItem[] {
  const base: SurchargeCatalogItem[] = [];

  switch (productType) {
    case "Shutters":
      if (design?.supplier === "Onyx") {
        base.push(
          ...ONYX_SHUTTER_PERCENTAGE_SURCHARGES.map((s) =>
            toCatalogItem(productType, s, "Onyx Shutter Surcharges")
          ),
          ...ONYX_SHUTTER_FIXED_SURCHARGES.map((s) =>
            toCatalogItem(productType, s, "Onyx Shutter Fixed Surcharges")
          )
        );
      } else {
        base.push(
          ...SHUTTER_PERCENTAGE_SURCHARGES.map((s) =>
            toCatalogItem(productType, s, "Shutter Percentage Surcharges")
          ),
          ...SHUTTER_FIXED_SURCHARGES.map((s) =>
            toCatalogItem(productType, s, "Shutter Fixed Surcharges")
          )
        );
      }
      break;
    case "Honeycomb Shades":
      base.push(
        ...HONEYCOMB_SURCHARGES.map((s) => toCatalogItem(productType, s, "Honeycomb Surcharges"))
      );
      break;
    case "Roller Shades":
      base.push(
        ...ROLLER_SURCHARGES.map((s) => toCatalogItem(productType, s, "Roller Surcharges"))
      );
      break;
    case "Roman Shades":
      base.push(...ROMAN_SURCHARGES.map((s) => toCatalogItem(productType, s, "Roman Surcharges")));
      break;
    case "Sheer Shades":
      base.push(
        ...PERFECTSHEER_SURCHARGES.map((s) =>
          toCatalogItem(productType, s, "PerfectSheer Surcharges")
        )
      );
      break;
    case "Vertical Blinds":
      base.push(
        ...VERTICAL_SURCHARGES.map((s) => toCatalogItem(productType, s, "Vertical Surcharges"))
      );
      break;
    case "Faux Wood Blinds":
      base.push(
        ...FAUX_WOOD_SURCHARGES.map((s) => toCatalogItem(productType, s, "Faux Wood Surcharges"))
      );
      break;
    case "Wood Blinds":
      base.push(
        ...WOOD_BLIND_SURCHARGES.map((s) => toCatalogItem(productType, s, "Wood Blind Surcharges"))
      );
      break;
    case "Smart Drapes":
      base.push(
        ...SMARTDRAPE_SURCHARGES.map((s) => toCatalogItem(productType, s, "SmartDrape Surcharges"))
      );
      break;
    default:
      break;
  }

  const opts = (design?.options_json as Record<string, string> | undefined) || {};
  // Honeycomb motorized operating systems include TD / TDBU / Day & Night
  // variants — treat every "Motorized*" lift system as motorized.
  const motorized =
    (design?.lift_system || "").startsWith("Motorized") || opts.control_type === "Motorized";
  const supportsMotorization = [
    "Roller Shades",
    "Roman Shades",
    "Honeycomb Shades",
    "Sheer Shades",
    "Smart Drapes",
  ].includes(productType);

  if (supportsMotorization && motorized) {
    base.push(
      ...MOTORIZATION_OPTIONS.map((option) => ({
        id: slugifySurcharge(
          `${productType}-motorization-${option.brand}-${option.name}-${option.price}`
        ),
        name: `${option.brand}: ${option.name}`,
        portalLabel: option.name,
        type: "fixed" as const,
        value: option.price,
        quantity: 1,
        category: "Motorization Components",
      }))
    );

    if (productType === "Roller Shades") {
      for (const system of Object.values(ROLLER_MOTORIZATION)) {
        base.push(
          ...system.components.map((option) => ({
            id: slugifySurcharge(
              `${productType}-roller-motorization-${system.name}-${option.name}-${option.price}`
            ),
            name: `${system.name}: ${option.name}`,
            portalLabel: option.name,
            type: "fixed" as const,
            value: option.price,
            quantity: 1,
            category: "Roller Motorization Components",
          }))
        );
      }
    }
  }

  return dedupeSurcharges(base);
}


function hasMotorizationSurcharge(surcharges: QuoteSurcharge[]): boolean {
  return surcharges.some(
    (item) =>
      item.category.toLowerCase().includes("motorization") ||
      item.id.toLowerCase().includes("motorization")
  );
}

function formatSurchargePrice(item: Pick<QuoteSurcharge, "type" | "value">): string {
  if (item.type === "percentage") return `${item.value}%`;
  return `$${item.value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function formatMoney(value: unknown): string {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "$0";
  return `$${numeric.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(numeric) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function normalizeLineItemQuantity(value: unknown): number {
  const parsed = Math.floor(Number(value));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function getShutterProgramPricing(
  supplier: string | null | undefined,
  programName: string | undefined
): ShutterProgram | null {
  if (!supplier || !programName) return null;
  if (supplier !== "Onyx" && supplier !== "Norman") return null;
  const programs = supplier === "Onyx" ? ONYX_SHUTTER_PROGRAMS : NORMAN_SHUTTER_PROGRAMS;
  return programs.find((program) => program.name === shutterRetailProgramName(supplier, programName)) ?? null;
}

const CANONICAL_PRODUCT_BY_SUPPLIER_AND_TYPE: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  norman: {
    "Honeycomb Shades": "honeycomb",
    "Roller Shades": "roller",
    "Roman Shades": "roman",
    "Sheer Shades": "perfectsheer",
    "Mini Blinds": "citylights_aluminum",
    "Vertical Blinds": "synchrony_vertical",
    "Wood Blinds": "wood_blinds",
    "Smart Drapes": "smartdrape",
    "SmartFold Shades": "smartfold",
    "Palladian Shelf": "palladian_shelf",
  },
  lotus: {
    "Mini Blinds": "lotus_mini_blinds",
    "Faux Wood Blinds": "lotus_faux_wood_blinds",
    "Roller Shades": "lotus_roller_shades",
    "Vertical Blinds": "lotus_vertical_blinds",
    "Vinyl Blinds": "lotus_vinyl_blinds",
  },
};

const MOTOR_UI_SUPPORTED_PRODUCT_IDS = new Set([
  "smartfold",
  "honeycomb",
  "perfectsheer",
  "roller",
  "roman",
  "smartdrape",
  "polar_interior_roller",
  "polar_elite_patio",
  "polar_titan_patio",
  "polar_mega_exterior",
  "polar_drapery_track",
  "polar_awning_premium_pro",
  "polar_awning_premium_plus",
  "polar_awning_premium",
  "polar_awning_select",
  "polar_awning_drop_arm",
]);

const POLAR_EXTERIOR_UI_PRODUCT_IDS = new Set([
  "polar_elite_patio",
  "polar_titan_patio",
  "polar_mega_exterior",
]);
const POLAR_INTERIOR_UI_PRODUCT_IDS = new Set(["polar_interior_roller"]);
const POLAR_DRAPERY_UI_PRODUCT_IDS = new Set(["polar_drapery_track"]);
const POLAR_AWNING_UI_PRODUCT_IDS = new Set([
  "polar_awning_premium_pro",
  "polar_awning_premium_plus",
  "polar_awning_premium",
  "polar_awning_select",
  "polar_awning_drop_arm",
]);

const MOTORIZATION_CONTROL_FIELDS = new Set([
  "lift_system",
  "json:control_type",
]);

const ONYX_PROGRAM_ID_BY_NAME: Readonly<Record<string, string>> = {
  "painted basswood": "painted_basswood",
  "stained basswood": "stained_basswood",
  secamore: "secamore",
  vinyl: "vinyl",
  "vlo hybrid": "vlo_hybrid",
  hybrid: "vlo_hybrid",
  "onyx us made vinyl": "onyx_us_made_vinyl",
  "poly composite": "poly_composite",
};

function normalizedCatalogLabel(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/u\.s\./g, "us")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export type MotorizationUiEligibility = Readonly<{
  productId: string | null;
  eligible: boolean;
  reason:
    | "eligible"
    | "manufacturer_reselection_required"
    | "catalog_motorization_unsupported"
    | "manufacturer_ui_not_integrated";
}>;

export function resolveMotorizationUiEligibility(
  design: SalesQuoteDesign | undefined,
  productType: string,
  options: Record<string, unknown>,
): MotorizationUiEligibility {
  const explicitProductId =
    stringOption(options, "catalog_product_id") ||
    stringOption(options, "quote_lab_product_id") ||
    stringOption(options, PRODUCT_COLOR_PRODUCT_ID_DETAIL);
  const supplierKey = normalizedCatalogLabel(design?.supplier);
  const candidateProductId =
    explicitProductId ??
    CANONICAL_PRODUCT_BY_SUPPLIER_AND_TYPE[supplierKey]?.[productType] ??
    null;

  if (!candidateProductId || !supplierKey) {
    return {
      productId: null,
      eligible: false,
      reason: "manufacturer_reselection_required",
    };
  }

  const product = getProduct(candidateProductId);
  const productSupplierKey = normalizedCatalogLabel(product?.manufacturer);
  if (!product || !productSupplierKey || productSupplierKey !== supplierKey) {
    return {
      productId: null,
      eligible: false,
      reason: "manufacturer_reselection_required",
    };
  }

  const productId = product.id;
  if (getMotorizationGroupsForProduct(productId).length === 0) {
    return {
      productId,
      eligible: false,
      reason: "catalog_motorization_unsupported",
    };
  }

  if (!MOTOR_UI_SUPPORTED_PRODUCT_IDS.has(productId)) {
    return {
      productId,
      eligible: false,
      reason: "manufacturer_ui_not_integrated",
    };
  }

  return { productId, eligible: true, reason: "eligible" };
}

export function motorizationEligibleControlOptions(
  options: readonly string[],
  eligibility: MotorizationUiEligibility,
): readonly string[] {
  return eligibility.eligible
    ? options
    : options.filter(
        (option) => !normalizedCatalogLabel(option).startsWith("motor"),
      );
}

export type ManufacturerOptionsUiRoute = Readonly<{
  status: "selection_required" | "supported" | "unsupported" | "manual_quote";
  productId: string | null;
  manufacturer: string | null;
}>;

/**
 * The shared options panels contain manufacturer-specific controls. They must
 * never render until the persisted catalog identity matches both the supplier
 * and the line category. Norman owns the shared shades/blinds panels; the
 * shutter panel additionally owns its explicit Onyx branch, and Lotus owns
 * its own source-backed options routes. Other catalog identities remain
 * selectable for source routing, but their configuration panel stays blocked
 * until a dedicated authoritative UI exists.
 */
export function resolveManufacturerOptionsUiRoute(
  design: SalesQuoteDesign | undefined,
  productType: string,
  options: Record<string, unknown>,
): ManufacturerOptionsUiRoute {
  const productId =
    stringOption(options, "catalog_product_id") ||
    stringOption(options, "quote_lab_product_id");
  const supplierKey = normalizedCatalogLabel(design?.supplier);
  if (!productId || !supplierKey) {
    return {
      status: "selection_required",
      productId: null,
      manufacturer: null,
    };
  }

  const product = getProduct(productId);
  const productSupplierKey = normalizedCatalogLabel(product?.manufacturer);
  if (
    !product ||
    !productSupplierKey ||
    productSupplierKey !== supplierKey ||
    quoteLabProductType(product.id) !== productType
  ) {
    return {
      status: "selection_required",
      productId: null,
      manufacturer: null,
    };
  }
  if (isPolarQuoteOnlyProductId(product.id)) {
    return {
      status: "manual_quote",
      productId: product.id,
      manufacturer: "Polar",
    };
  }
  if (product.priceBasis === "manual_required" && !SUNDANCE_RETAIL_PRODUCTS.has(product.id) && product.id !== SMARTDRAPE_REPLACEMENT && !isNormanValanceOnly(product.id) && !isRollerValance(product.id) && !isRomanAncillary(product.id) && !isSanClementeProduct(product.id) && !isNormanContractProduct(product.id) && !isOnyxHeldProduct(product.id)) {
    return {
      status: "manual_quote",
      productId: product.id,
      manufacturer:
        product.manufacturer?.trim() || design?.supplier?.trim() || null,
    };
  }

  const supported = SUNDANCE_RETAIL_PRODUCTS.has(product.id) || isOnyxHeldProduct(product.id) ||
    productSupplierKey === "norman" ||
    (productSupplierKey === "polar" &&
      (POLAR_EXTERIOR_UI_PRODUCT_IDS.has(product.id) ||
        POLAR_INTERIOR_UI_PRODUCT_IDS.has(product.id) ||
        POLAR_DRAPERY_UI_PRODUCT_IDS.has(product.id) ||
        POLAR_AWNING_UI_PRODUCT_IDS.has(product.id))) ||
    (productType === "Shutters" && productSupplierKey === "onyx") ||
    productSupplierKey === "lotus";
  return {
    status: supported ? "supported" : "unsupported",
    productId: product.id,
    manufacturer: product.manufacturer?.trim() || design?.supplier?.trim() || null,
  };
}

export function ManualQuoteOnlyBadge({ manufacturer = "Polar" }: { manufacturer?: string }) {
  return <ManufacturerManualQuoteBadge manufacturer={manufacturer} />;
}

export function shouldRenderMotorizationControlDirect(field: string): boolean {
  return MOTORIZATION_CONTROL_FIELDS.has(field);
}

export function canonicalLedgerIdentity(
  design: SalesQuoteDesign | undefined,
  productType: string,
  options: Record<string, unknown>,
): { productId: string; programId: string } | null {
  if (!design) return null;
  const explicitProductId =
    stringOption(options, "catalog_product_id") ||
    stringOption(options, "quote_lab_product_id") ||
    stringOption(options, PRODUCT_COLOR_PRODUCT_ID_DETAIL);
  const supplierKey = normalizedCatalogLabel(design.supplier);
  let productId: string | null =
    explicitProductId ??
    CANONICAL_PRODUCT_BY_SUPPLIER_AND_TYPE[supplierKey]?.[productType] ??
    null;
  if (productType === "Shutters") {
    productId =
      supplierKey === "onyx"
        ? "onyx_shutters"
        : supplierKey === "norman"
          ? "norman_shutters"
          : explicitProductId;
  } else if (productType === "Faux Wood Blinds") {
    const productLine = normalizedCatalogLabel(options.product_line);
    productId =
      explicitProductId ??
      (supplierKey === "lotus"
        ? "lotus_faux_wood_blinds"
        : supplierKey === "norman"
          ? productLine.includes("ultimate")
            ? "faux_wood"
            : "smartprivacy_faux"
          : null);
  }
  if (!productId) return null;
  const product = getProduct(productId);
  if (!product) return null;

  const explicitProgramId =
    stringOption(options, "catalog_program_id") ||
    stringOption(options, "quote_lab_program_id") ||
    stringOption(options, PRODUCT_COLOR_PROGRAM_DETAIL);
  if (
    explicitProgramId &&
    product.programs.some((program) => program.id === explicitProgramId)
  ) {
    return { productId, programId: explicitProgramId };
  }

  if (design.fabric && product.fabricRouting) {
    const routedProgramId = product.fabricRouting[design.fabric];
    if (!routedProgramId) return null;
    return { productId, programId: routedProgramId };
  }

  const selectedProgramName =
    getShutterProgramName(design) || design.material || "";
  if (productId === "onyx_shutters") {
    const onyxProgramId =
      ONYX_PROGRAM_ID_BY_NAME[normalizedCatalogLabel(selectedProgramName)];
    if (
      onyxProgramId &&
      product.programs.some((program) => program.id === onyxProgramId)
    ) {
      return { productId, programId: onyxProgramId };
    }
  }
  const matchingProgram = product.programs.find(
    (program) =>
      normalizedCatalogLabel(program.name) ===
      normalizedCatalogLabel(selectedProgramName),
  );
  if (matchingProgram) return { productId, programId: matchingProgram.id };
  return !normalizedCatalogLabel(selectedProgramName) && product.programs.length === 1
    ? { productId, programId: product.programs[0].id }
    : null;
}

function PriceExplanation({
  design,
  productType,
  widthIn,
  heightIn,
  rawSqft,
  sqft,
  quantity,
  currentRetailPerSqft,
}: {
  design: SalesQuoteDesign | undefined;
  productType: string;
  widthIn: number;
  heightIn: number;
  rawSqft: number | null;
  sqft: number | null;
  quantity: number;
  currentRetailPerSqft: number | null;
}) {
  const options = (design?.options_json as Record<string, unknown> | undefined) || {};
  const automaticSurcharges = getAutomaticOptionSurcharges(productType, design, widthIn);
  const automaticIds = new Set(automaticSurcharges.map((item) => item.id));
  const selectedSurcharges = dedupeQuoteSurcharges([
    ...automaticSurcharges,
    ...getSelectedSurcharges(design),
  ]);
  const programName = getShutterProgramName(design);
  const shutterProgram =
    productType === "Shutters"
      ? getShutterProgramPricing(design?.supplier, programName)
      : null;
  const auditSurcharges: PricingAuditSurcharge[] = selectedSurcharges.map((item) => ({
    ...item,
    automatic: automaticIds.has(item.id),
  }));
  const storedWholesaleCost = options.authoritative_cost_breakdown;
  const authoritativeWholesaleCost =
    storedWholesaleCost &&
    typeof storedWholesaleCost === "object" &&
    (storedWholesaleCost as Record<string, unknown>).ok === true
      ? (storedWholesaleCost as PricingAuditWholesaleCost)
      : null;
  const canonicalIdentity = canonicalLedgerIdentity(design, productType, options);
  const canonicalWholesaleCost = canonicalIdentity
    ? lookupWholesaleLedgerCost({
        ...canonicalIdentity,
        widthInches: widthIn,
        heightInches: heightIn,
        quantity,
      })
    : null;

  return (
    <PricingAuditPanel
      productType={productType}
      supplier={design?.supplier ?? null}
      programName={programName ?? null}
      widthIn={widthIn}
      heightIn={heightIn}
      rawSqft={rawSqft}
      billableSqft={sqft}
      quantity={quantity}
      savedUnitPrice={Number(design?.unit_price) || 0}
      options={options}
      currentRetailPerSqft={currentRetailPerSqft}
      wholesaleRate={shutterProgram?.wholesalePrice ?? null}
      tariffPercent={shutterProgram?.tariff ?? 0}
      surcharges={auditSurcharges}
      authoritativeWholesaleCost={authoritativeWholesaleCost}
      canonicalWholesaleCost={canonicalWholesaleCost}
      savedConfigurationNotes={normanSavedPricingAudit(design)}
    />
  );
}

/**
 * Determine price group based on fabric selection
 */
function getFabricPriceGroup(
  productType: string,
  fabric: string | null,
  fabricGroup?: string,
  romanFabricCategory?: string
): string | undefined {
  if (!fabric && !fabricGroup && !romanFabricCategory) return undefined;

  if (productType === "Roller Shades" && fabric) {
    return getRollerFabricPriceGroup(fabric);
  }

  if (productType === "Roman Shades") {
    const romanFabricKey = fabric || romanFabricCategory;
    return romanFabricKey ? getRomanFabricPriceGroup(romanFabricKey) : undefined;
  }

  if (productType === "Vertical Blinds" && fabricGroup) {
    return getVerticalFabricPriceGroup(fabricGroup);
  }

  return undefined;
}

function getFieldValue(design: SalesQuoteDesign | undefined, field: string): string | null {
  if (!design) return null;
  if (field.startsWith("json:")) {
    const jsonKey = field.slice(5);
    const value = (design.options_json as Record<string, unknown>)?.[jsonKey];
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return typeof value === "string" && value ? value : null;
  }
  if (BOOLEAN_FIELDS.has(field)) {
    const val = design[field as keyof SalesQuoteDesign];
    if (val === true) return "Yes";
    if (val === false) return "No";
    return null;
  }
  return (design[field as keyof SalesQuoteDesign] as string) || null;
}

function setFieldValue(
  field: string,
  value: unknown,
  design: SalesQuoteDesign | undefined,
  onUpdate: (field: string, value: unknown) => void
) {
  if (field.startsWith("json:")) {
    const jsonKey = field.slice(5);
    const currentJson = (design?.options_json as Record<string, unknown>) || {};
    onUpdate("options_json", { ...currentJson, [jsonKey]: value });
  } else if (BOOLEAN_FIELDS.has(field)) {
    onUpdate(field, value === "Yes");
  } else {
    onUpdate(field, value);
  }
}

function getJsonFieldKey(field: string): string | null {
  return field.startsWith("json:") ? field.slice(5) : null;
}

function getDependentProductColorField(productType: string, changedField: string): string | null {
  if (productType === "Roman Shades" && changedField === "json:roman_fabric_category") {
    return "fabric";
  }
  // Honeycomb cell-size changes clear the fabric only when the color is no
  // longer offered for the new size (see the dedicated handleUpdate cascade).
  if (productType === "Honeycomb Shades" && changedField === "json:light_control") {
    return "fabric";
  }
  if (productType === "Sheer Shades" && changedField === "json:light_control") {
    return "fabric";
  }
  if (productType === "Smart Drapes" && changedField === "shade_type") {
    return "fabric";
  }
  if (productType === "Faux Wood Blinds" && changedField === "json:product_line") {
    return "json:color";
  }
  if (productType === "Mini Blinds" && changedField === "json:slat_size") {
    return "json:color";
  }
  if (productType === "Vertical Blinds" && changedField === "json:fabric_group") {
    return "json:vertical_color";
  }
  return null;
}

function withJsonField(
  optionsJson: Record<string, unknown>,
  field: string,
  value: unknown
): Record<string, unknown> {
  const jsonKey = getJsonFieldKey(field);
  return jsonKey ? { ...optionsJson, [jsonKey]: value } : optionsJson;
}

function getLightControlFromProductColor(row: ProductColorOption): string | null {
  const type = `${row.fabricType} ${row.collection}`.toLowerCase();
  if (type.includes("windsong") || type.includes("breeze")) return "Woven";
  if (type.includes("room darkening") || type.includes("blackout")) return "Room Darkening";
  if (type.includes("light filtering") || type.includes("sheer")) return "Light Filtering";
  return null;
}

function getSmartDrapeShadeTypeFromProductColor(row: ProductColorOption): string | null {
  const type = `${row.fabricType} ${row.collection}`.toLowerCase();
  if (type.includes("room darkening")) return "Room Darkening";
  if (type.includes("essentials") || type.includes("lakeshore")) return "Light Filtering Essentials";
  if (type.includes("light filtering")) return "Light Filtering";
  return null;
}

function getRollerShadeTypeForApplication(application: string | null): string | null {
  switch (application) {
    case "Single Shade":
    case "LightGuard 360":
      return "Single Shade";
    case "Dual Roller":
      return "Dual Rollers";
    case "Coupled Shades":
    case "Independently Operated Coupled Shades":
      return "Coupled Shades";
    case "LightGuard 360 with T-Post":
      return "LightGuard 360 with T-Post";
    case "Common Valance":
      return "Common Valance";
    default:
      return null;
  }
}

function getRollerValanceForTopTreatment(topTreatment: string | null): string | null {
  switch (topTreatment) {
    case "No Top Treatment":
      return "No Valance";
    case "Square Fascia":
      return "Square Fascia*";
    case "Curved Fascia":
      return "Plain Curved Fascia*";
    case "Fabric Valance":
      return '3 1/2" Fabric Valance*';
    case "Wood Valance":
      return '4 1/2" Modern Wood Valance*';
    case "Cassette":
      return "Cassette*";
    default:
      return null;
  }
}

function getRollerApplicationForShadeType(
  shadeType: string | null,
  currentApplication?: string | null,
): string | null {
  if (shadeType === "Dual Rollers") return "Dual Roller";
  if (shadeType === "Coupled Shades") {
    return currentApplication?.includes("Coupled") ? currentApplication : "Coupled Shades";
  }
  return shadeType;
}

function getRollerTopTreatmentForValance(valance: string | null): string | null {
  if (!valance) return null;
  if (valance === "No Valance") return "No Top Treatment";
  if (valance.includes("Square Fascia")) return "Square Fascia";
  if (valance.includes("Curved Fascia")) return "Curved Fascia";
  if (valance.includes("Fabric Valance")) return "Fabric Valance";
  if (valance.includes("Wood Valance")) return "Wood Valance";
  if (valance.includes("Cassette")) return "Cassette";
  return null;
}

/** Carry forward explicit legacy choices before updating canonical pricing fields. */
export function rollerPricingOptions(design: SalesQuoteDesign | undefined): Record<string, unknown> {
  const options = { ...design?.options_json };
  if (!stringOption(options, "roller_application")) {
    options.roller_application = getRollerApplicationForShadeType(design?.shade_type ?? null);
  }
  if (!stringOption(options, "top_treatment_class")) {
    options.top_treatment_class = getRollerTopTreatmentForValance(design?.valance ?? null);
  }
  return options;
}

export function canonicalRollerMotorizationSelections(
  powerConfiguration: unknown,
  configuration: {
    application: unknown;
    couplingArrangement: unknown;
    componentCount: unknown;
  },
): CanonicalMotorizationSelection[] {
  const charge = rollerMotorChargeForPowerConfiguration(powerConfiguration);
  const units = rollerBaseMotorUnitsForConfiguration(configuration);
  return charge && units !== null
    ? [{ groupId: charge.groupId, optionId: charge.optionId, role: "base_motor", units }]
    : [];
}

export function setRollerPowerConfiguration(
  options: Record<string, unknown>,
  powerConfiguration: unknown,
): string | null {
  const selectedPower =
    typeof powerConfiguration === "string" && powerConfiguration.trim()
      ? powerConfiguration
      : null;
  // Older saved lines may retain the non-motorized tube alias. The matrix
  // reads roller_tube before tube_class, so clear both placeholders when a
  // motor is selected, while preserving any actual technical tube choice.
  if (selectedPower) {
    for (const key of ["roller_tube", "tube_class"]) {
      if (options[key] === "All Tubes") options[key] = null;
    }
  }
  options.power_configuration = selectedPower;
  options[ROLLER_MOTORIZATION_SELECTIONS_KEY] = canonicalRollerMotorizationSelections(
    selectedPower,
    {
      application: options.roller_application,
      couplingArrangement: options.coupling_arrangement,
      componentCount: options.coupled_shade_count ?? options.lightguard_360_shade_count,
    },
  );
  return expectedRollerMotorForPowerConfiguration(selectedPower);
}

function clearMotorizationOptions(
  options: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...options,
    power_configuration: null,
    [ROLLER_MOTORIZATION_SELECTIONS_KEY]: [],
    hub_required: null,
    dc_power_supply: null,
    shared_power_panel_id: null,
  };
}

export function clearSmartfoldMotorizationOptions(options: Record<string, unknown>): Record<string, unknown> {
  return { ...clearMotorizationOptions(options), [SMARTFOLD_CHARGING_KEY]: null, motor_position: null, smartfold_wand_length:null, smartfold_wand_color:null };
}

export function buildLegacyRollerTopTreatmentUpdate(
  currentOptions: Record<string, unknown>,
  topTreatment: string | null,
): Partial<SalesQuoteDesign> {
  const mappedValance = getRollerValanceForTopTreatment(topTreatment);
  return {
    ...(mappedValance
      ? { valance: mappedValance }
      : topTreatment === "LightGuard 360 Housing"
        ? { valance: null }
        : {}),
    options_json: {
      ...currentOptions,
      top_treatment_class: topTreatment,
    },
  };
}

export function buildLegacyRollerLiftSystemUpdate(
  currentOptions: Record<string, unknown>,
  design: SalesQuoteDesign | undefined,
  value: unknown,
): Partial<SalesQuoteDesign> {
  const nextJson = { ...currentOptions };
  if (value !== "Continuous Cord Loop") {
    nextJson.cord_loop_release = null;
    if ("control_side" in nextJson) nextJson.control_side = null;
  }
  if (value !== "Motorized") {
    nextJson.hub_required = null;
    nextJson.power_configuration = null;
  } else if (nextJson.tube_class === "All Tubes") {
    nextJson.tube_class = null;
  }

  return {
    lift_system: typeof value === "string" ? value : null,
    motor_type: value === "Motorized" ? design?.motor_type || null : null,
    remote_type: null,
    options_json: nextJson,
  };
}

export function buildLegacyRomanLiftSystemUpdate(
  currentOptions: Record<string, unknown>,
  design: SalesQuoteDesign | undefined,
  value: unknown,
): Partial<SalesQuoteDesign> {
  const nextControl = typeof value === "string" ? value : null;
  const nextJson = { ...currentOptions };
  if (!(nextControl === "Continuous Cord Loop" || nextControl === "SmartRelease")) {
    nextJson.chain_type = null;
    nextJson.chain_color = null;
    nextJson.chain_location = null;
    nextJson.chain_length = null;
  }
  if (nextControl !== "Continuous Cord Loop") {
    nextJson.headrail_size = null;
  }
  if (nextControl !== "Cordless") {
    nextJson.poles = null;
    nextJson.pole_length = null;
  }
  if (nextControl !== "Motorized") {
    nextJson.hub_required = null;
  }

  return {
    lift_system: nextControl,
    motor_type: nextControl === "Motorized" ? design?.motor_type || null : null,
    remote_type: nextControl === "Motorized" ? design?.remote_type || null : null,
    options_json: nextJson,
  };
}

export function reconcileRollerTopTreatmentSelection(
  currentOptions: Record<string, unknown>,
  topTreatment: string | null,
  liftSystem: string | null | undefined,
): {
  optionsJson: Record<string, unknown>;
  liftSystem: string | null;
  motorType: string | null;
  powerChanged: boolean;
} {
  const nextJson: Record<string, unknown> = {
    ...currentOptions,
    top_treatment_class: topTreatment,
    roller_top_treatment: topTreatment,
  };
  const previousPower = stringOption(currentOptions, "power_configuration");
  const pruned = pruneRollerV2UiSelection({
    application: stringOption(nextJson, "roller_application"),
    couplingArrangement: stringOption(nextJson, "coupling_arrangement"),
    componentCount:
      Number(nextJson.coupled_shade_count ?? nextJson.lightguard_360_shade_count) || null,
    topTreatment,
    liftSystem,
    tubeClass: stringOption(nextJson, "tube_class"),
    powerConfiguration: previousPower,
  });
  nextJson.tube_class = pruned.tubeClass;
  const motorType = setRollerPowerConfiguration(
    nextJson,
    pruned.powerConfiguration,
  );
  return {
    optionsJson: nextJson,
    liftSystem: pruned.liftSystem,
    motorType,
    powerChanged: previousPower !== pruned.powerConfiguration,
  };
}

export function resetHoneycombFrameOptions(
  options: Record<string, unknown>,
  mode: "none" | "standard" | "sloped",
): Record<string, unknown> {
  const next = { ...options };
  if (mode === "none") {
    next.honeycomb_frame_type = null;
    next.honeycomb_actual_cell_size = null;
    next.frame_qty = null;
    next.pre_drilled = null;
  }
  if (mode !== "standard") {
    next.frame_t_post_count = null;
    next.frame_t_post_1_location = null;
    next.frame_t_post_2_location = null;
    next.frame_t_post_3_location = null;
    next.sill_plate = null;
    next.frame_notch_out = null;
    next.frame_notch_a_inches = null;
    next.frame_notch_b_inches = null;
  }
  if (mode !== "sloped") next.slope_angle_degrees = null;
  const firstPanelToClear = mode === "sloped" ? 2 : mode === "none" ? 1 : 5;
  for (let panelIndex = firstPanelToClear; panelIndex <= 4; panelIndex += 1) {
    next[`honeycomb_panel_${panelIndex}_net_width`] = null;
    next[`honeycomb_panel_${panelIndex}_net_height`] = null;
  }
  return next;
}

export function buildLegacyHoneycombApplicationFrameOptions(
  options: Record<string, unknown>,
  application: string | null,
  frameApplication: boolean,
): Record<string, unknown> {
  const next = { ...options };
  if (!frameApplication) {
    next.honeycomb_frame_type = null;
    next.frame_qty = null;
    next.pre_drilled = null;
    next.frame_t_post_count = null;
    next.frame_t_post_1_location = null;
    next.frame_t_post_2_location = null;
    next.frame_t_post_3_location = null;
    next.sill_plate = null;
    next.frame_notch_out = null;
    next.frame_notch_a_inches = null;
    next.frame_notch_b_inches = null;
    next.honeycomb_actual_cell_size = null;
    for (let panelIndex = 1; panelIndex <= 4; panelIndex += 1) {
      next[`honeycomb_panel_${panelIndex}_net_width`] = null;
      next[`honeycomb_panel_${panelIndex}_net_height`] = null;
    }
  }
  if (application === "SmartFit for Sloped Windows with Frame") {
    next.frame_t_post_count = null;
    next.frame_t_post_1_location = null;
    next.frame_t_post_2_location = null;
    next.frame_t_post_3_location = null;
  }
  if (application !== "SmartFit for Sloped Windows with Frame") {
    next.slope_angle_degrees = null;
  }
  return next;
}

export function buildLegacyHoneycombCellSizeFrameOptions(
  options: Record<string, unknown>,
  cellSize: string | null,
): Record<string, unknown> {
  const next = { ...options };
  if (!isHoneycombFrameCellSize(canonicalizeHoneycombCellSize(cellSize))) {
    next.frame_qty = null;
    next.pre_drilled = null;
    next.frame_t_post_count = null;
    next.frame_t_post_1_location = null;
    next.frame_t_post_2_location = null;
    next.frame_t_post_3_location = null;
  }
  return next;
}

export function buildCleanCatalogSelectionOptions(
  current: Record<string, unknown>,
  product: {
    id: string;
    manufacturer?: string | null;
    productType?: string | null;
  },
  programId: string | null,
): Record<string, unknown> {
  const preservedKeys = [
    "quote_v2_backend",
    "quote_v2_catalog_version",
    "quote_v2_catalog_as_of",
    "discount_percent",
    "temporary_shade",
  ] as const;
  const preserved = Object.fromEntries(
    preservedKeys.flatMap((key) =>
      current[key] === undefined ? [] : [[key, current[key]]],
    ),
  );
  const quoteOnly = isPolarQuoteOnlyProductId(product.id);
  return {
    ...preserved,
    quote_lab_product_id: product.id,
    catalog_product_id: product.id,
    quote_lab_program_id: programId,
    catalog_program_id: programId,
    catalog_manufacturer: product.manufacturer ?? null,
    catalog_product_type: product.productType ?? null,
    surcharges: [],
    [ROLLER_MOTORIZATION_SELECTIONS_KEY]: [],
    ...(product.id === "vertical_honeycomb" ? {honeycomb_application: "Patio Door Vertical"} : {}),
    ...(quoteOnly ? polarQuoteOnlyOptions(product.id) : {}),
    ...(isLotusFauxWoodProductId(product.id)
      ? lotusFauxWoodConfigurationForProgram(programId)
      : {}),
  };
}

export function buildLegacyQuoteLabCatalogSelectionOptions(
  current: Record<string, unknown>,
  product: { id: string; manufacturer?: string | null },
  programId: string | null,
): Record<string, unknown> {
  return {
    ...current,
    quote_lab_product_id: product.id,
    quote_lab_program_id: programId,
    catalog_manufacturer: product.manufacturer ?? null,
    catalog_program_id: programId,
    surcharges: [],
  };
}

export function usableCatalogProductsForLine(
  products: QuoteLabCatalogProduct[],
  productType: string,
): QuoteLabCatalogProduct[] {
  return products.filter(
    (product) =>
      product.productType === productType &&
      product.priceBasis !== "unavailable" &&
      (product.priceBasis === "manual_required" ||
        product.programs.some((program) => program.priceBasis !== "unavailable")),
  );
}

function usableCatalogPrograms(product: QuoteLabCatalogProduct) {
  return product.programs.filter(
    (program) => program.priceBasis !== "unavailable",
  );
}

/**
 * A catalog product change is a hard configuration boundary. Keep only V2
 * quote metadata and the exact product/program identities; every field whose
 * meaning can vary by manufacturer must be selected again.
 */
export function buildCatalogSelectionPatch(
  current: Record<string, unknown>,
  product: QuoteLabCatalogProduct,
  requestedProgramId?: string | null,
  withBaseDefaults = current.quote_v2_backend === true || current.base_configuration_version != null,
): Partial<SalesQuoteDesign> {
  if (product.id === DRAPERY_CATALOG_PRODUCT.id) return {
    supplier: null, material: null, fabric: null, unit_price: 0,
    options_json: {},
  };
  const base = withBaseDefaults ? baseConfiguration(product.id) : undefined;
  const programs = usableCatalogPrograms(product);
  const program =
    typeof requestedProgramId === "string"
      ? programs.find((candidate) => candidate.id === requestedProgramId) ?? null
      : requestedProgramId === null
        ? null
        : base?.programId
          ? programs.find(candidate => candidate.id === base.programId) ?? null
          : programs.length === 1
          ? programs[0]
          : null;
  const normanRoller = product.manufacturer === "Norman" && product.id === "roller";
  const lotusDefaults = program && product.manufacturer === "Lotus" &&
    ["lotus_mini_blinds", "lotus_roller_shades", "lotus_vertical_blinds"].includes(product.id)
    ? lotusProgramSelectionPatch(current, product.productType, program.id)
    : null;

  return {
    supplier: product.manufacturer?.trim() || null,
    material: program?.name ?? null,
    louver_size: null,
    tilt_type: null,
    hinge_color: null,
    panel_config: null,
    mount_type: null,
    shade_type: normanRoller ? "Single Shade" : null,
    lift_system: product.id === "vertical_honeycomb" ? "Patio Door Vertical" : null,
    valance: normanRoller ? "No Valance" : null,
    fabric: null,
    motor_type: null,
    remote_type: null,
    unit_price: 0,
    ...lotusDefaults,
    ...base?.fields,
    ...(base && product.id === 'norman_shutters' && program?.id === 'woodlore_aquashield' ? {tilt_type:'Invisible Tilt'} : {}),
    options_json: {
      ...buildCleanCatalogSelectionOptions(
      current,
      product,
      program?.id ?? null,
      ),
      ...lotusDefaults?.options_json,
      ...base?.options,
      ...(normanRoller ? {
        roller_application: "Single Shade",
        top_treatment_class: "No Top Treatment",
        roller_top_treatment: "No Top Treatment",
      } : {}),
    },
  };
}

function getHoneycombCellSizeFromProgram(programId: string | null | undefined): string | null {
  switch (programId) {
    case "honeycomb_9_16in_cordless_single_cell":
      return '9/16" Single Cell';
    case "honeycomb_1_2in_cordless_double":
      return '1/2" Double Cell';
    case "honeycomb_3_8in_cordless_single_and_3_4in_single":
    case "honeycomb_flame_resistant_fabrics":
      return '3/8" Single Cell';
    case "honeycomb_3_4in_cordless_single_and_1_1_4in_single_pg1":
    case "honeycomb_3_4in_cordless_single_and_1_1_4in_single_pg2":
      return '3/4" Single Cell';
    case "honeycomb_3_4in_cordless_double_and_1_1_4in_single":
      return '3/4" Double Cell';
    default:
      return null;
  }
}

function getHoneycombCellSizeForApplication(application: string | null): string | null {
  if (application === "SmartFit with Frame") return "SmartFit with Frame";
  if (application === "SmartFit for Sloped Windows with Frame") {
    return "SmartFit Sloped with Frame";
  }
  return null;
}

function getHoneycombApplicationForCellSize(cellSize: string | null): string | null {
  const canonical = canonicalizeHoneycombCellSize(cellSize);
  if (canonical === "SmartFit with Frame") return "SmartFit with Frame";
  if (canonical === "SmartFit Sloped with Frame") {
    return "SmartFit for Sloped Windows with Frame";
  }
  return null;
}

function getHoneycombFrameTypesForApplication(application: string): readonly string[] {
  return application === "SmartFit for Sloped Windows with Frame"
    ? HONEYCOMB_SLOPED_FRAME_TYPES
    : HONEYCOMB_FRAME_TYPES;
}

function honeycombSpecialtyShapeNeedsLegHeight(shape: string): boolean {
  return (
    shape.startsWith("Arch on Top") ||
    shape === "Elongated Eyebrow" ||
    shape.startsWith("Half Eyebrow")
  );
}

function getFauxWoodProductLineFromProductId(productId: string): string | null {
  if (productId === "smartprivacy_faux") return "SmartPrivacy";
  if (productId === "faux_wood") return "Ultimate";
  return null;
}

export function buildFauxWoodColorIdentityPatch(
  currentOptions: Record<string, unknown>,
  product: { productId: string; programId: string | null },
  authoritativeV2: boolean,
): {
  optionsJson: Record<string, unknown>;
  designFields: Partial<SalesQuoteDesign>;
} {
  const productLine = getFauxWoodProductLineFromProductId(product.productId);
  if (!productLine) {
    return { optionsJson: { ...currentOptions }, designFields: {} };
  }

  const optionsJson: Record<string, unknown> = {
    ...currentOptions,
    product_line: productLine,
  };
  if (!authoritativeV2) {
    return { optionsJson, designFields: {} };
  }

  return {
    optionsJson: {
      ...optionsJson,
      quote_lab_product_id: product.productId,
      catalog_product_id: product.productId,
      quote_lab_program_id: product.programId,
      catalog_program_id: product.programId,
      catalog_manufacturer: "Norman",
    },
    designFields: {
      supplier: "Norman",
      material: '2" & 2 1/2" Slats Cordless',
    },
  };
}

function withShutterSelectionField(
  fields: Partial<SalesQuoteDesign>,
  field?: string,
  value?: unknown,
): Partial<SalesQuoteDesign> {
  if (!field) return fields;
  if (field.startsWith("json:")) {
    fields.options_json = {
      ...((fields.options_json as Record<string, unknown> | undefined) ?? {}),
      [field.slice(5)]: value,
    };
  } else if (BOOLEAN_FIELDS.has(field)) {
    (fields as Record<string, unknown>)[field] = value === "Yes";
  } else {
    (fields as Record<string, unknown>)[field] = value;
  }
  return fields;
}

export function mobileShutterMaterialRoutePatch(
  supplier: string | null | undefined,
  materialType: string,
): ShutterRoutePatch | null {
  if (materialType === "Composite") return getAutoShutterRoutePatch("B");
  if (materialType === "Poly") return getAutoShutterRoutePatch("C");
  if (materialType === "Wood") {
    return getWoodShutterRoutePatch(supplier === "Norman" ? "Premium Wood" : "Standard Wood");
  }
  return null;
}

export function buildAuthoritativeShutterRouteUpdate(
  patch: ShutterRoutePatch,
  design: SalesQuoteDesign | undefined,
  field?: string,
  value?: unknown,
): Partial<SalesQuoteDesign> {
  const currentJson = (design?.options_json as Record<string, unknown>) || {};
  return withShutterSelectionField({
    supplier: patch.supplier,
    material: patch.material,
    louver_size: null,
    tilt_type: null,
    hinge_color: null,
    panel_config: null,
    mount_type: null,
    fabric: null,
    motor_type: null,
    remote_type: null,
    options_json: {
      ...buildCleanCatalogSelectionOptions(
        currentJson,
        { id: patch.productId, manufacturer: patch.supplier },
        patch.programId,
      ),
      ...patch.options,
    },
  }, field, value);
}

function applyShutterRoutePatch(
  patch: ShutterRoutePatch,
  design: SalesQuoteDesign | undefined,
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void,
) {
  onUpdateFields(buildAuthoritativeShutterRouteUpdate(patch, design));
}

export function buildLegacyShutterRouteUpdate(
  patch: ShutterRoutePatch,
  design: SalesQuoteDesign | undefined,
  field?: string,
  value?: unknown,
): Partial<SalesQuoteDesign> {
  const currentJson = (design?.options_json as Record<string, unknown>) || {};
  return withShutterSelectionField({
    supplier: patch.supplier,
    material: patch.material,
    options_json: { ...currentJson, ...patch.options },
  }, field, value);
}

export function needsShutterRoutePatch(
  design: SalesQuoteDesign | undefined,
  patch: ShutterRoutePatch,
  requireCatalogIdentity = false,
): boolean {
  const currentJson = (design?.options_json as Record<string, unknown>) || {};
  if (design?.supplier !== patch.supplier) return true;
  if ((design?.material || null) !== patch.material) return true;
  if (requireCatalogIdentity) {
    if (currentJson.quote_lab_product_id !== patch.productId) return true;
    if (currentJson.catalog_product_id !== patch.productId) return true;
    if (
      typeof currentJson.fabric_product_id === "string" &&
      currentJson.fabric_product_id !== patch.productId
    ) return true;
    if ((currentJson.quote_lab_program_id ?? null) !== patch.programId) return true;
    if ((currentJson.catalog_program_id ?? null) !== patch.programId) return true;
    if (
      typeof currentJson.fabric_program_id === "string" &&
      (currentJson.fabric_program_id || null) !== patch.programId
    ) return true;
  }

  return Object.entries(patch.options).some(([key, value]) => (currentJson[key] || null) !== value);
}

export function shouldApplyAutomaticShutterRoutePatch(
  authoritativeV2: boolean,
  design: SalesQuoteDesign | undefined,
  patch: ShutterRoutePatch | null,
): patch is ShutterRoutePatch {
  return Boolean(
    authoritativeV2 &&
      design &&
      patch &&
      needsShutterRoutePatch(design, patch, true),
  );
}

export function shutterRoutePatchStateKey(
  activeVariant: string,
  design: SalesQuoteDesign,
  patch: ShutterRoutePatch,
): string {
  const currentJson =
    (design.options_json as Record<string, unknown> | undefined) ?? {};
  return JSON.stringify({
    activeVariant,
    designId: design.id,
    expected: {
      supplier: patch.supplier,
      material: patch.material,
      productId: patch.productId,
      programId: patch.programId,
      options: patch.options,
    },
    current: {
      supplier: design.supplier,
      material: design.material,
      quoteLabProductId: currentJson.quote_lab_product_id ?? null,
      catalogProductId: currentJson.catalog_product_id ?? null,
      quoteLabProgramId: currentJson.quote_lab_program_id ?? null,
      catalogProgramId: currentJson.catalog_program_id ?? null,
      patchOptions: Object.fromEntries(
        Object.keys(patch.options)
          .sort()
          .map((key) => [key, currentJson[key] ?? null]),
      ),
    },
  });
}

function getShutterProgramName(design: SalesQuoteDesign | undefined): string | undefined {
  if (!design) return undefined;

  const options = (design.options_json as Record<string, unknown>) || {};
  if (design.supplier === "Norman") {
    if (options.material_type === "Composite" && typeof options.composite_subtype === "string") {
      return options.composite_subtype;
    }
    if (typeof design.material === "string" && design.material.trim()) {
      return design.material;
    }
    return undefined;
  }

  return typeof design.material === "string" && design.material.trim()
    ? design.material
    : undefined;
}

function stripPriceFreezeMetadata(options: Record<string, unknown>): Record<string, unknown> {
  const {
    manual_price_override: _manualPriceOverride,
    sent_price_snapshot: _sentPriceSnapshot,
    ...rest
  } = options;
  return rest;
}

function legacyCustomerCharges(
  productType: string,
  design: SalesQuoteDesign,
  options: Record<string, unknown>,
  quantity: number,
) {
  const program =
    stringOption(options, "catalog_program_id") ||
    stringOption(options, PRODUCT_COLOR_PROGRAM_DETAIL) ||
    getShutterProgramName(design) ||
    design.material ||
    "";
  return calculateCustomerCharges({
    product: productType,
    program,
    physicalUnitsPerWindow: physicalUnitsPerWindow(productType, design.shade_type, options),
    quantity,
  });
}

function legacyPricingSnapshot(
  lineItem: SalesQuoteLineItem,
  design: SalesQuoteDesign,
  options: Record<string, unknown>,
  breakdown: ProductPriceBreakdown,
) {
  const catalogProductId =
    stringOption(options, "catalog_product_id") ||
    stringOption(options, "quote_lab_product_id") ||
    stringOption(options, PRODUCT_COLOR_PRODUCT_ID_DETAIL) ||
    (lineItem.product_type === "Shutters"
      ? design.supplier?.trim().toLowerCase() === "onyx"
        ? "onyx_shutters"
        : design.supplier?.trim().toLowerCase() === "norman"
          ? "norman_shutters"
          : ""
      : "");
  const catalogProgramId =
    stringOption(options, "catalog_program_id") ||
    stringOption(options, PRODUCT_COLOR_PROGRAM_DETAIL) ||
    "";
  const provenance = getCatalogPricingProvenance(catalogProductId, catalogProgramId);
  return {
    inputWidthWhole: lineItem.width_whole,
    inputWidthFraction: lineItem.width_fraction,
    inputHeightWhole: lineItem.height_whole,
    inputHeightFraction: lineItem.height_fraction,
    ...(breakdown.price !== null
      ? {
          pricingWidth: breakdown.pricingWidth ?? measurementToInches(lineItem.width_whole, lineItem.width_fraction),
          pricingHeight: breakdown.pricingHeight ?? measurementToInches(lineItem.height_whole, lineItem.height_fraction),
        }
      : {}),
    ...(provenance
      ? { source: provenance.source, sourceVersion: provenance.sourceVersion }
      : {}),
  };
}

function lotusFauxWoodComponentWidths(
  options: Record<string, unknown>,
): readonly number[] | undefined {
  const count = Number(options.lotus_blind_count);
  if (count !== 2 && count !== 3) return undefined;
  const widths = Array.from({ length: count }, (_, index) => index + 1).map((index) =>
    Number(options[`lotus_blind_${index}_width_inches`]),
  );
  return widths.every((width) => Number.isFinite(width) && width > 0)
    ? widths
    : undefined;
}

function withoutFabricMetadata(
  options: Record<string, unknown>,
  keys: FabricMetadataKeys,
): Record<string, unknown> {
  const next = { ...options };
  for (const key of Object.values(keys)) delete next[key];
  return next;
}

function withoutProductColorDetails(options: Record<string, unknown>): Record<string, unknown> {
  return withoutFabricMetadata(options, FRONT_FABRIC_METADATA_KEYS);
}

export function withoutBackFabricColorDetails(
  options: Record<string, unknown>,
): Record<string, unknown> {
  const next = withoutFabricMetadata(options, BACK_FABRIC_METADATA_KEYS);
  for (const key of ["rear_fabric_collection", "rear_fabric_color_code", "rear_fabric_color_name", "rear_fabric_color_id", "rear_fabric_class"]) delete next[key];
  delete next.back_fabric_color;
  return next;
}

function optionsForFabricMetadataLookup(
  options: Record<string, unknown>,
  keys: FabricMetadataKeys,
): Record<string, unknown> {
  return {
    ...options,
    [PRODUCT_COLOR_ID_DETAIL]: options[keys.id],
    [PRODUCT_COLOR_PRODUCT_ID_DETAIL]: options[keys.productId],
    [PRODUCT_COLOR_PROGRAM_DETAIL]: options[keys.programId],
    [PRODUCT_COLOR_COLLECTION_DETAIL]: options[keys.collection],
    [PRODUCT_COLOR_CODE_DETAIL]: options[keys.code],
    [PRODUCT_COLOR_NAME_DETAIL]: options[keys.name],
    [PRODUCT_COLOR_TYPE_DETAIL]: options[keys.fabricType],
    [PRODUCT_COLOR_SURCHARGE_DETAIL]: options[keys.surchargeId],
  };
}

function stringOption(options: Record<string, unknown>, key: string): string | null {
  const value = options[key];
  return typeof value === "string" && value.trim() ? value : null;
}

function getFabricCompletedDisplayValue(
  design: SalesQuoteDesign | undefined,
  value: string
): string {
  const options = (design?.options_json as Record<string, unknown> | undefined) || {};
  const code = stringOption(options, PRODUCT_COLOR_CODE_DETAIL);
  const name = stringOption(options, PRODUCT_COLOR_NAME_DETAIL);
  return code && name ? `${value}: ${code} - ${name}` : value;
}

function getBackFabricCompletedDisplayValue(
  design: SalesQuoteDesign | undefined,
  value: string,
): string {
  const options = (design?.options_json as Record<string, unknown> | undefined) || {};
  const code = stringOption(options, BACK_FABRIC_CODE_DETAIL);
  const name = stringOption(options, BACK_FABRIC_NAME_DETAIL);
  return code && name ? `${value}: ${code} - ${name}` : value;
}

function getCompletedDisplayValue(
  design: SalesQuoteDesign | undefined,
  field: string
): string | null {
  const value = getFieldValue(design, field);
  if (!value) return null;
  if (field === "fabric" || field === "json:color" || field === "json:vertical_color") {
    return getFabricCompletedDisplayValue(design, value);
  }
  if (field === "json:back_fabric_color") {
    return getBackFabricCompletedDisplayValue(design, value);
  }
  return value;
}

function hasOptionValue(value: string | null): value is string {
  return value !== null && value !== undefined && value !== "";
}

function getOptionSlotValue(
  design: SalesQuoteDesign | undefined,
  field: string
): string | null {
  return getCompletedDisplayValue(design, field);
}

function partitionOptionSlots(
  options: GridOption[],
  mandatoryFields: readonly string[]
): { mandatory: GridOption[]; optional: GridOption[] } {
  const mandatory = new Set(mandatoryFields);
  return {
    mandatory: options.filter((option) => mandatory.has(option.field)),
    optional: options.filter((option) => !mandatory.has(option.field)),
  };
}

const OPTIONAL_MOTOR_FIELDS = new Set(["motor_type", "json:hub_required", "remote_type"]);
const OPTIONAL_SHUTTER_DETAIL_FIELDS = new Set([
  "json:split_tilt",
  "json:extension_rod",
  "json:t_post",
  "json:astragal",
  "json:offset_tilt_distance_inches",
]);
const ROLLER_MORE_OPTION_FIELDS = new Set([
  "json:light_guard_rails",
  "json:roll_type",
  "json:premium_hardware",
  "json:premium_hardware_color",
]);

const NORMAN_ROLLER_MORE_OPTION_FIELDS = new Set([
  ...ROLLER_MORE_OPTION_FIELDS,
  "mount_type",
  "shade_type",
  "valance",
  "json:hem_bar",
  "json:roller_application",
  "json:top_treatment_class",
  "json:control_side",
  "json:cord_loop_release",
]);

function getShutterMandatoryFields(options: GridOption[]): string[] {
  return options
    .map((option) => option.field)
    .filter(
      (field) =>
        !OPTIONAL_MOTOR_FIELDS.has(field) &&
        !OPTIONAL_SHUTTER_DETAIL_FIELDS.has(field) &&
        !field.includes("divider_rail")
    );
}

function getShadeMandatoryFields(productType: string, options: GridOption[]): string[] {
  const allFields = options.map((option) => option.field);
  switch (productType) {
    case "Roller Shades":
      return [
        "mount_type",
        "shade_type",
        "fabric",
        "lift_system",
        "valance",
        "json:hem_bar",
        "json:roller_application",
        "json:coupling_arrangement",
        "json:top_treatment_class",
        "json:power_configuration",
        "json:roller_component_width_1",
        "json:roller_component_width_2",
        "json:roller_component_width_3",
        "json:roller_component_width_4",
      ].filter((field) => allFields.includes(field));
    case "Roman Shades":
      return [
        "mount_type",
        "shade_type",
        "lift_system",
        "json:chain_type",
        "json:chain_location",
        "json:chain_length",
        "motor_type",
        "remote_type",
        "json:fold_style",
        "json:roman_fabric_category",
        "fabric",
        "json:fabric_orientation",
        "json:seaming",
        "json:banding_color",
        "json:back_fabric",
        "json:back_fabric_color",
        "json:common_valance_panel_1_width",
        "json:common_valance_panel_2_width",
        "json:common_valance_gap",
        "valance",
        "json:valance_returns",
        "json:lining",
      ].filter((field) => allFields.includes(field));
    case "Honeycomb Shades":
      return [
        "mount_type",
        "json:honeycomb_application",
        "json:cell_size",
        "json:honeycomb_actual_cell_size",
        "lift_system",
        "motor_type",
        "remote_type",
        "json:light_control",
        "fabric",
        "json:back_fabric",
        "json:back_fabric_color",
        "json:honeycomb_frame_type",
        "json:frame_t_post_count",
        "json:frame_t_post_1_location",
        "json:frame_t_post_2_location",
        "json:frame_t_post_3_location",
        ...Array.from({ length: 4 }, (_, index) => `json:honeycomb_panel_${index + 1}_net_width`),
        ...Array.from({ length: 4 }, (_, index) => `json:honeycomb_panel_${index + 1}_net_height`),
        "json:specialty_shape",
        "json:specialty_leg_height",
        "json:specialty_left_leg_height",
        "json:specialty_right_leg_height",
        "json:non_operable",
        "json:split_splice",
        "json:vertical_left_width_inches",
        "json:vertical_right_width_inches",
        "json:side_by_side_position",
        "json:rear_cell_size",
        "json:cutout",
        "json:cutout_type",
        "json:cutout_width_inches",
        "json:cutout_height_inches",
        "json:vertical_cutout_rail",
      ].filter((field) => allFields.includes(field));
    case "Sheer Shades":
      return ["mount_type", "json:light_control", "lift_system", "fabric"].filter((field) =>
        allFields.includes(field)
      );
    case "Mini Blinds":
      return ["mount_type", "json:slat_size", "json:color", "json:light_control"].filter(
        (field) => allFields.includes(field)
      );
    case "Faux Wood Blinds":
      return [
        "mount_type",
        "json:slat_size",
        "json:product_line",
        "json:color",
        "json:lotus_blind_count",
        "json:lotus_blind_1_width_inches",
        "json:lotus_blind_2_width_inches",
        "json:lotus_blind_3_width_inches",
        "json:faux_blind_count",
        "json:faux_blind_1_width_inches",
        "json:faux_blind_2_width_inches",
        "json:faux_blind_3_width_inches",
      ].filter((field) => allFields.includes(field));
    case "Wood Blinds":
      return ["mount_type", "json:slat_size", "json:color"].filter((field) =>
        allFields.includes(field)
      );
    case "Vertical Blinds":
      return [
        "mount_type",
        "json:fabric_group",
        "json:vertical_color",
        "json:stack_option",
        "json:control_type",
        "json:mount_depth_inches",
        "json:draw_direction",
        "json:side_by_side_position",
      ].filter((field) => allFields.includes(field));
    case "Smart Drapes":
      return [
        "mount_type",
        "shade_type",
        "fabric",
        "json:stack_option",
        "json:control_type",
        "json:control_side",
      ].filter((field) => allFields.includes(field));
    default:
      return allFields.filter((field) => !OPTIONAL_MOTOR_FIELDS.has(field));
  }
}

function OptionSlot({
  option,
  value,
  requirement,
  isOpen,
  onToggle,
  renderSelectedDirect = false,
  children,
}: {
  option: GridOption;
  value: string | null;
  requirement: OptionSlotRequirement;
  isOpen: boolean;
  onToggle: () => void;
  renderSelectedDirect?: boolean;
  children: ReactNode;
}) {
  const mobile=useContext(MobileDesignCardContext);
  const productType=useContext(MobileQuoteProductTypeContext);
  const draftRequirement=mobileQuoteOptionRequirement(option.field,productType);
  const purpose=mobileQuoteFieldPurpose(option.field,{productType,...useContext(MobileQuotePolicyContext)});
  const selected = hasOptionValue(value);
  const isYesNo = option.type === "yes-no";
  const isDirectSelect = option.type === "select" || option.type === "number" || option.type === "text";
  const isInlineChoice = (!isDirectSelect && renderSelectedDirect) || isYesNo || (option.type === "buttons" && option.options.length <= 2);
  const showConfirmedCard = selected && (mobile || !renderSelectedDirect) && !isOpen;
  if(mobile && purpose === "build") return null;

  return (
    <div
      data-field-purpose={mobile?purpose:undefined}
      data-option-field={option.field}
      data-option-label={option.label}
      data-option-values={'options' in option?JSON.stringify(option.options):undefined}
      data-option-requirement={mobile?draftRequirement:requirement==='mandatory'?'required':'optional'}
      className={cn(
        "quote-option-slot",
        selected && "quote-option-slot--selected",
        isOpen && (!isDirectSelect || showConfirmedCard) && "quote-option-slot--open",
        isDirectSelect && !showConfirmedCard && "quote-option-slot--select",
        isInlineChoice && !showConfirmedCard && "quote-option-slot--inline-choice",
        requirement === "mandatory" ? "quote-option-slot--mandatory" : "quote-option-slot--optional"
      )}
    >
      {mobile&&<span className="quote-option-requirement">{mobileFieldLabels[purpose]}</span>}
      {showConfirmedCard ? (
        <>
          <button
            type="button"
            className="quote-option-slot__confirmed"
            onClick={onToggle}
            aria-expanded={isOpen}
            title={`${option.label}: ${value}`}
          >
            <span className="quote-option-slot__label">{option.label}</span>
            <span className="quote-option-slot__confirmed-value">
              <span>{value}</span>
              <ChevronDown className="quote-option-slot__icon" aria-hidden="true" />
            </span>
          </button>
          {isOpen && <div className="quote-option-slot__control">{children}</div>}
        </>
      ) : isInlineChoice ? (
        <>
          <div className="quote-option-slot__static">
            <span className="quote-option-slot__label">{option.label}</span>
          </div>
          <div className="quote-option-slot__inline-control">{children}</div>
        </>
      ) : isDirectSelect ? (
        <>
          <div className="quote-option-slot__static">
            <span className="quote-option-slot__label">{option.label}</span>
          </div>
          <div className="quote-option-slot__direct-control">{children}</div>
        </>
      ) : (
        <>
          <button
            type="button"
            className="quote-option-slot__trigger"
            onClick={onToggle}
            aria-expanded={isOpen}
            title={selected ? `${option.label}: ${value}` : option.label}
          >
            <span className="quote-option-slot__label">{option.label}</span>
            <span className="quote-option-slot__value">{selected ? value : option.label}</span>
            <ChevronDown className="quote-option-slot__icon" aria-hidden="true" />
          </button>
          {isOpen && <div className="quote-option-slot__control">{children}</div>}
        </>
      )}
    </div>
  );
}

function OptionSlotRows({
  mandatoryOptions,
  optionalOptions,
  renderSlot,
}: {
  mandatoryOptions: GridOption[];
  optionalOptions: GridOption[];
  renderSlot: (option: GridOption, requirement: OptionSlotRequirement) => ReactNode;
}) {
  return (
    <div className="quote-option-slots">
      {mandatoryOptions.length > 0 && (
        <div className="quote-option-slot-row quote-option-slot-row--mandatory">
          {mandatoryOptions.map((option) => renderSlot(option, "mandatory"))}
        </div>
      )}
      {optionalOptions.length > 0 && (
        <div className="quote-option-slot-row quote-option-slot-row--optional">
          {optionalOptions.map((option) => renderSlot(option, "optional"))}
        </div>
      )}
    </div>
  );
}

type ConfirmedOptionItem = {
  option: GridOption;
  value: string;
};

function getConfirmedOptionItems(
  design: SalesQuoteDesign | undefined,
  options: readonly GridOption[]
): ConfirmedOptionItem[] {
  return options
    .map((option) => ({ option, value: getOptionSlotValue(design, option.field) }))
    .filter((item): item is ConfirmedOptionItem => hasOptionValue(item.value));
}

function getEditableOptionRows(
  rows: { mandatory: GridOption[]; optional: GridOption[] },
  design: SalesQuoteDesign | undefined,
  editingField: string | null
): { mandatory: GridOption[]; optional: GridOption[] } {
  const shouldShowOption = (option: GridOption) =>
    option.field === editingField || !hasOptionValue(getOptionSlotValue(design, option.field));

  return {
    mandatory: rows.mandatory.filter(shouldShowOption),
    optional: rows.optional.filter(shouldShowOption),
  };
}

function ConfirmedOptionStrip({
  items,
  editingField,
  onReset,
}: {
  items: ConfirmedOptionItem[];
  editingField: string | null;
  onReset: (field: string) => void;
}) {
  const visibleItems = editingField
    ? items.filter(({ option }) => option.field !== editingField)
    : items;

  if (visibleItems.length === 0) return null;

  return (
    <div className="quote-confirmed-options-strip" aria-label="Selected line item options">
      {visibleItems.map(({ option, value }) => (
        <button
          key={option.key}
          type="button"
          className="quote-confirmed-option-chip"
          data-confirmed-option-field={option.field}
          data-option-label={option.label}
          data-option-values={'options' in option?JSON.stringify(option.options):undefined}
          onClick={() => onReset(option.field)}
          title={`${option.label}: ${value}`}
        >
          <span className="quote-confirmed-option-chip__label">{option.label}</span>
          <span className="quote-confirmed-option-chip__value">{option.field === "json:accompanying_product_id" ? (value === "none" ? "Shelf ordered separately" : getProduct(value)?.name ?? value) : value}</span>
        </button>
      ))}
    </div>
  );
}

const LINE_PRODUCT_TYPE_CLASSES: Record<string, string> = {
  Shutters: "quote-stacked-product--shutters",
  "Roller Shades": "quote-stacked-product--roller-shades",
  "Roman Shades": "quote-stacked-product--roman-shades",
  "Honeycomb Shades": "quote-stacked-product--honeycomb-shades",
  "Sheer Shades": "quote-stacked-product--sheer-shades",
  "Faux Wood Blinds": "quote-stacked-product--faux-wood-blinds",
  "Wood Blinds": "quote-stacked-product--wood-blinds",
  "Vertical Blinds": "quote-stacked-product--vertical-blinds",
  "Smart Drapes": "quote-stacked-product--smart-drapes",
};

function getLineProductTypeClass(productType: string) {
  return LINE_PRODUCT_TYPE_CLASSES[productType] ?? "quote-stacked-product--default";
}

function ProductTypeSwitcher({
  productType,
  onChangeProductType,
}: {
  productType: string;
  onChangeProductType?: (productType: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);

  if (!onChangeProductType) {
    return (
      <span
        className={cn(
          "quote-line-product-type-badge quote-line-product-type-badge--static",
          getLineProductTypeClass(productType)
        )}
      >
        {productType || "Choose product"}
      </span>
    );
  }

  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className={cn("quote-line-product-type-badge", getLineProductTypeClass(productType))}
        title="Change product type for this line item"
      >
        {productType || "Choose product"}
      </button>
    );
  }

  return (
    <div className="quote-line-product-type-menu flex flex-wrap items-center gap-2" aria-label="Select line item product type">
      {PRODUCT_TYPES.filter((type) => type !== productType).map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => {
            onChangeProductType(type);
            setIsEditing(false);
          }}
          className={cn("quote-line-product-type-choice", getLineProductTypeClass(type))}
        >
          {type}
        </button>
      ))}
      <button
        type="button"
        onClick={() => setIsEditing(false)}
        className="quote-line-product-type-cancel"
        aria-label="Cancel product type change"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function buildDraftShutterDesign(
  activeVariant: string,
  authoritativeV2: boolean,
): SalesQuoteDesign {
  const patch = getAutoShutterRoutePatch(activeVariant);

  return {
    id: "",
    line_item_id: "",
    variant: activeVariant,
    product_type: "Shutters",
    supplier: patch?.supplier ?? null,
    material: patch?.material ?? null,
    louver_size: null,
    tilt_type: null,
    hinge_color: null,
    panel_config: null,
    mount_type: null,
    shade_type: null,
    lift_system: null,
    valance: null,
    fabric: null,
    motor_type: null,
    remote_type: null,
    hard_surface_install: false,
    ladder_over_15ft: false,
    requires_takedown: false,
    unit_price: 0,
    notes: null,
    options_json: patch
      ? authoritativeV2
        ? {
            ...buildCleanCatalogSelectionOptions(
              {},
              { id: patch.productId, manufacturer: patch.supplier },
              patch.programId,
            ),
            ...patch.options,
          }
        : patch.options
      : {},
    created_at: "",
  };
}

function SurchargePicker({
  productType,
  design,
  width,
  billableSquareFeet,
  onUpdate,
  showLegacyPricingSummary = true,
}: {
  productType: string;
  showLegacyPricingSummary?: boolean;
  billableSquareFeet?: number | null;
  design: SalesQuoteDesign | undefined;
  width?: number | null;
  onUpdate: (field: string, value: unknown) => void;
}) {
  const [adding, setAdding] = useState(false);
  const opts = (design?.options_json as Record<string, unknown> | undefined) || {};
  // Sundance selections use their own source charges; generic product-type fees are not evidence.
  const sundanceSourceCharges = String(opts.catalog_product_id ?? opts.quote_lab_product_id ?? "").startsWith("sundance_")
    || design?.supplier?.trim().toLowerCase() === "sundance";
  const automaticSurcharges = sundanceSourceCharges ? [] : getAutomaticOptionSurcharges(productType, design, width);
  const savedSurcharges = resolveLegacySurchargeQuantities(getSelectedSurcharges(design), design?.supplier, billableSquareFeet);
  const selectedSurcharges = dedupeQuoteSurcharges([...automaticSurcharges, ...savedSurcharges]);
  const automaticIds = new Set(automaticSurcharges.map((item) => item.id));
  const catalog = sundanceSourceCharges ? [] : getAvailableSurcharges(productType, design);
  const basePrice = Number(opts.base_price) || 0;
  const surchargeTotal = calculateLegacySurchargeTotal(basePrice, selectedSurcharges);
  const selectedIds = new Set(selectedSurcharges.map((item) => item.id));
  const available = catalog.filter((item) => !selectedIds.has(item.id));

  if (!design || (catalog.length === 0 && selectedSurcharges.length === 0)) {
    return null;
  }

  const persistSurcharges = (next: QuoteSurcharge[]) => {
    onUpdate("options_json", {
      ...opts,
      surcharges: resolveLegacySurchargeQuantities(next, design?.supplier, billableSquareFeet),
    });
  };

  const addSurcharge = (id: string) => {
    const item = catalog.find((catalogItem) => catalogItem.id === id);
    if (!item) return;

    const existingIndex = savedSurcharges.findIndex((selected) => selected.id === item.id);
    if (existingIndex >= 0 && item.type === "fixed") {
      const next = [...savedSurcharges];
      next[existingIndex] = { ...next[existingIndex], quantity: next[existingIndex].quantity + 1 };
      persistSurcharges(next);
    } else if (existingIndex === -1) {
      persistSurcharges([
        ...savedSurcharges,
        {
          id: item.id,
          name: item.name,
          type: item.type,
          value: item.value,
          quantity: 1,
          category: item.category,
          portalLabel: item.portalLabel,
          billingBasis: item.billingBasis,
        },
      ]);
    }

    setAdding(false);
  };

  const removeSurcharge = (id: string) => {
    persistSurcharges(savedSurcharges.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    persistSurcharges(
      savedSurcharges.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, quantity || 1) } : item
      )
    );
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setAdding((value) => !value)}
        className="quote-line-action-button quote-line-action-button--dashed"
        disabled={available.length === 0}
      >
        <Plus className="h-3 w-3" />
        Add Surcharge
      </Button>

      {adding && available.length > 0 && (
        <Select onValueChange={addSurcharge}>
          <SelectTrigger className="quote-line-surcharge-select">
            <SelectValue placeholder="Select surcharge or add-on..." />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            {available.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.billingBasis === "square_foot" ? "Hidden Tilt Rod" : item.name} · {formatSurchargePrice(item)}{item.billingBasis === "square_foot" ? "/sqft" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {selectedSurcharges.map((item) => {
        const isAutomatic = automaticIds.has(item.id);
        const isAreaCharge = isOnyxAreaSurcharge(item, design.supplier);
        if (isAutomatic && !showLegacyPricingSummary) return null;
        return (
          <span
            key={item.id}
            className="inline-flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 text-xs"
            title={item.category}
          >
            <span className="font-medium">{item.name}</span>
            <span className="text-muted-foreground">{formatSurchargePrice(item)}{isAreaCharge ? `/sqft × ${item.quantity} sqft` : ""}</span>
            {item.type === "fixed" && !isAutomatic && !isAreaCharge && (
              <Input
                type="number"
                min={1}
                value={item.quantity}
                onChange={(e) => updateQuantity(item.id, parseInt(e.target.value, 10))}
                className="h-6 w-14 px-1 text-xs"
                aria-label={`${item.name} quantity`}
              />
            )}
            {!isAutomatic && (
              <button
                type="button"
                onClick={() => removeSurcharge(item.id)}
                className="text-muted-foreground hover:text-destructive"
                title="Remove surcharge"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        );
      })}

      {showLegacyPricingSummary && selectedSurcharges.length > 0 && (
        <span className="text-xs text-muted-foreground">
          Base: ${basePrice.toLocaleString("en-US", { maximumFractionDigits: 2 })} + Add-ons: $
          {surchargeTotal.toLocaleString("en-US", { maximumFractionDigits: 2 })}
        </span>
      )}
    </div>
  );
}

function DeferredTextInput({
  value,
  onCommit,
  placeholder,
  className,
  autoFocus,
}: {
  value: string | null | undefined;
  onCommit: (value: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  const committedValue = value || "";
  const [draft, setDraft] = useState(committedValue);

  useEffect(() => {
    setDraft(committedValue);
  }, [committedValue]);

  const commit = () => {
    if (draft !== committedValue) onCommit(draft);
  };

  return (
    <Input
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          (e.target as HTMLInputElement).blur();
        } else if (e.key === "Escape") {
          setDraft(committedValue);
          (e.target as HTMLInputElement).blur();
        }
      }}
      placeholder={placeholder}
      className={className}
      autoFocus={autoFocus}
    />
  );
}

function DeferredNumberInput({
  value,
  label,
  onCommit,
  onClear,
  commitOnChange = false,
  placeholder,
  className,
  step = "0.01",
  min,
  max,
}: {
  value: number | string | null | undefined;
  label?: string;
  onCommit: (value: number) => void;
  onClear?: () => void;
  commitOnChange?: boolean;
  placeholder?: string;
  className?: string;
  step?: string;
  min?: number;
  max?: number;
}) {
  const committedValue = value === null || value === undefined ? "" : String(value);
  const [draft, setDraft] = useState(committedValue);
  const lastCommittedRef = useRef<number | null>(
    parseDeferredNumberDraft(committedValue) ?? null,
  );
  const draftRef = useRef(committedValue);
  const editingRef = useRef(false);
  const onCommitRef = useRef(onCommit);
  const onClearRef = useRef(onClear);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    onClearRef.current = onClear;
  }, [onClear]);

  const clearSaveTimer = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  const commitDraft = useCallback(
    (draftValue: string = draftRef.current) => {
      clearSaveTimer();
      const next = parseDeferredNumberDraft(draftValue);
      if (next === undefined || (next !== null && next < 0)) return;
      if (next === null) {
        if (lastCommittedRef.current === null || !onClearRef.current) return;
        lastCommittedRef.current = null;
        onClearRef.current();
        return;
      }
      if (next === lastCommittedRef.current) return;
      lastCommittedRef.current = next;
      onCommitRef.current(next);
    },
    [clearSaveTimer]
  );

  useEffect(() => {
    if (editingRef.current) return;
    setDraft(committedValue);
    draftRef.current = committedValue;
    lastCommittedRef.current = parseDeferredNumberDraft(committedValue) ?? null;
  }, [committedValue]);

  useEffect(
    () => () => {
      if (commitOnChange) commitDraft();
      else clearSaveTimer();
    },
    [clearSaveTimer, commitDraft, commitOnChange]
  );

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextDraft = event.target.value;
    setDraft(nextDraft);
    draftRef.current = nextDraft;

    if (!commitOnChange) return;

    const next = parseDeferredNumberDraft(nextDraft);
    if (
      next === undefined ||
      (next !== null && next < 0) ||
      next === lastCommittedRef.current ||
      (next === null && !onClearRef.current)
    ) return;
    clearSaveTimer();
    saveTimerRef.current = window.setTimeout(() => commitDraft(nextDraft), 200);
  };

  return (
    <Input
      type="number"
      aria-label={label}
      step={step}
      min={min}
      max={max}
      value={draft}
      onChange={handleChange}
      onFocus={() => {
        editingRef.current = true;
      }}
      onBlur={() => {
        editingRef.current = false;
        commitDraft();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          (e.target as HTMLInputElement).blur();
        } else if (e.key === "Escape") {
          setDraft(committedValue);
          draftRef.current = committedValue;
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={className}
      placeholder={placeholder}
    />
  );
}

/** Blank is distinct from zero; undefined means an incomplete/invalid draft. */
export function parseDeferredNumberDraft(value: string): number | null | undefined {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

// --- Step/Grid logic for Standard Shutter ---

export function getDefiningSteps(design: SalesQuoteDesign | undefined, authoritativeV2 = false): DefiningStep[] {
  if (authoritativeV2 && design?.supplier === "Norman") return [{key:"norman_program",label:"Norman Program",field:"material",options:NORMAN_BINDER_SHUTTER_PROGRAMS.map(p=>p.name)}];
  // Exact Onyx programs are selected above the configuration grid; never route them through the legacy wood choice.
  if (authoritativeV2 && design?.supplier === "Onyx" && (design.options_json as Record<string, unknown> | undefined)?.catalog_product_id === "onyx_shutters") return [];
  const steps: DefiningStep[] = [];
  const opts = (design?.options_json as Record<string, string>) || {};

  if (design?.variant === "A") {
    steps.push({
      key: "wood_route",
      label: "Wood Type",
      field: "json:wood_route",
      options: WOOD_SHUTTER_ROUTES,
    });

    if (!opts.wood_route) return steps;

    if (opts.wood_route === "Premium Wood") {
      steps.push({
        key: "material",
        label: "Norman Program",
        field: "material",
        options: NORMAN_WOOD_MATERIALS,
      });
      return steps;
    }

    steps.push({
      key: "material",
      label: "Onyx Program",
      field: "material",
      options: ONYX_WOOD_MATERIALS,
    });
  }

  return steps;
}

export function isStandardShutterComplete(design: SalesQuoteDesign | undefined, authoritativeV2 = false): boolean {
  if (!design?.supplier) return false;
  const opts = design.options_json as Record<string, string>;

  if (design.supplier === "Norman") {
    if (authoritativeV2 && opts?.catalog_product_id === "norman_shutters") {
      const program = normanShutterProgram(opts.catalog_program_id);
      return Boolean(program && normanShutterProgram(design.material)?.id === program.id);
    }
    if (!opts?.material_type) return false;
    if (opts.material_type === "Composite") return Boolean(normanShutterProgram(opts.composite_subtype));
    return !!design.material;
  }

  if (design.supplier === "Onyx") {
    if (authoritativeV2 && opts?.catalog_product_id === "onyx_shutters") return Boolean(opts.catalog_program_id && design.material);
    if (!opts?.material_type) return false;
    return !!design.material;
  }

  return false;
}

function isTrackedOrSpecialty(design: SalesQuoteDesign | undefined): boolean {
  if (!design?.supplier || design.supplier !== "Onyx") return false;
  const shutterType = (design.options_json as Record<string, string>)?.shutter_type;
  return shutterType === "Tracked Shutter" || shutterType === "Specialty Shutter";
}

export function getStandardShutterGridOptions(
  design: SalesQuoteDesign | undefined,
  authoritativeV2 = false,
): GridOption[] {
  const invisibleTiltPanelRate = getInvisibleTiltPanelRate(design);
  const isOnyxPolyProgram =
    !!design?.material &&
    ONYX_POLY_MATERIALS.includes(design.material as (typeof ONYX_POLY_MATERIALS)[number]);
  const frameOptions =
    design?.supplier === "Norman"
      ? authoritativeV2
        ? normanShutterFrames(String((design.options_json as Record<string, unknown> | undefined)?.catalog_program_id ?? design.material ?? "")).map(frame => frame.label)
        : NORMAN_WOODLORE_FRAME_TYPES
      : isOnyxPolyProgram
        ? ONYX_POLY_FRAME_TYPES
        : ONYX_WOOD_FRAME_TYPES;

  if (design?.supplier === "Onyx") {
    const onyxOptions =
      (design.options_json as Record<string, unknown> | undefined) || {};
    const currentOnyx = onyxPortalAssortment(String(onyxOptions.catalog_program_id ?? design.material ?? ""));
    const currentOnyxIdentity = String(onyxOptions.catalog_program_id ?? design.material ?? "");
    const options: GridOption[] = [
      {
        key: "onyx_order_type",
        label: "Shutter Type",
        field: "json:onyx_order_type",
        type: "buttons",
        options: currentOnyx?.shapes ?? ONYX_ORDER_SHUTTER_TYPES,
      },
      {
        key: "size_type",
        label: "W/F",
        field: "json:size_type",
        type: "buttons",
        options: ONYX_SIZE_TYPES,
      },
      {
        key: "onyx_mount",
        label: "IM / OM",
        field: "json:onyx_mount",
        type: "buttons",
        options: ONYX_MOUNT_TYPES,
      },
      {
        key: "frame_type",
        label: "Frame Type",
        field: "json:frame_type",
        type: "buttons",
        options: currentOnyx?.frames ?? frameOptions,
      },
      {
        key: "louver_size",
        label: "Louver Size",
        field: "louver_size",
        type: "buttons",
        options: onyxPortalLouverLabels(currentOnyxIdentity) ?? (authoritativeV2
          ? SHUTTER_LOUVER_SIZES.filter((size) =>
              ['2 1/2"', '3 1/2"', '4 1/2"'].includes(size),
            )
          : SHUTTER_LOUVER_SIZES),
      },
      {
        key: "color",
        label: "Color",
        field: "json:color",
        type: "select",
        options: onyxPortalColors(currentOnyxIdentity) ?? (authoritativeV2
          ? ONYX_COLORS.filter((color) =>
              ["101_White", "105_Snow", "107_Swiss Coffee", "110_Creamy", "120_Butter"].includes(
                color,
              ),
            )
          : ONYX_COLORS),
      },
      {
        key: "hinge_color",
        label: "Hinge Color",
        field: "hinge_color",
        type: "select",
        options: onyxPortalHingeColors(currentOnyxIdentity) ?? ONYX_HINGE_COLORS,
      },
      {
        key: "panel_config",
        label: invisibleTiltPanelRate
          ? `Invisible Tilt Panels ($${invisibleTiltPanelRate}/panel)`
          : "Panel Configuration",
        field: "panel_config",
        type: "select",
        options: authoritativeV2
          ? ONYX_PANEL_CONFIGS.filter((configuration) =>
              ["L", "R", "LR", "LL", "RR", "LLRR"].includes(configuration),
            )
          : ONYX_PANEL_CONFIGS,
      },
      {
        key: "tilt_type",
        label: "Tilt Rod",
        field: "tilt_type",
        type: "select",
        options: onyxPortalTiltLabels(currentOnyxIdentity) ?? ONYX_TILT_TYPES,
      },
      {
        key: "split_tilt",
        label: "Split Tilt",
        field: "json:split_tilt",
        type: "yes-no",
      },
      {
        key: "extension_rod",
        label: "Extension Rod",
        field: "json:extension_rod",
        type: "buttons",
        options: ONYX_EXTENSION_ROD_OPTIONS,
      },
      {
        key: "t_post",
        label: "T-Post",
        field: "json:t_post",
        type: "buttons",
        options: ONYX_T_POST_OPTIONS,
      },
      {
        key: "astragal",
        label: "Astragal",
        field: "json:astragal",
        type: "buttons",
        options: ONYX_ASTRAGAL_OPTIONS,
      },
    ];

    if (String(onyxOptions.size_type || "") === "W - Window Size") {
      const frameTypeIndex = options.findIndex(
        (option) => option.field === "json:frame_type",
      );
      options.splice(frameTypeIndex + 1, 0, {
        key: "frame_sides",
        label: "Frame Sides",
        field: "json:frame_sides",
        type: "buttons",
        options: onyxPortalFrameSides(currentOnyxIdentity)?.map(choice=>choice.label) ?? ONYX_FRAME_SIDE_OPTIONS,
      });
    }

    if (!authoritativeV2) return options;

    const panelConfiguration = String(design.panel_config || "");
    const panelCount =
      panelConfiguration === "L" || panelConfiguration === "R"
        ? 1
        : panelConfiguration === "LR" || panelConfiguration === "LL" || panelConfiguration === "RR"
          ? 2
          : panelConfiguration === "LLRR"
            ? 4
            : 0;
    const onyxMount = String(onyxOptions.onyx_mount || design.mount_type || "");
    const tiltType = String(design.tilt_type || "");
    const hiddenTiltSectionCount = Math.min(
      12,
      Math.max(0, Number(onyxOptions.onyx_tilt_section_count) || 0),
    );
    const tPostCount = Math.min(
      3,
      Math.max(0, Number(onyxOptions.onyx_t_post_count) || 0),
    );

    options.push(
      {
        key: "frame_extension_inches",
        label: "Frame Extension",
        field: "json:frame_extension_inches",
        type: "number",
        min: 0,
        max: 2,
        step: "0.0625",
        unit: '"',
      },
      {
        key: "available_depth_inches",
        label: "Available Depth",
        field: "json:available_depth_inches",
        type: "number",
        min: 0,
        max: 24,
        step: "0.0625",
        unit: '"',
      },
    );

    if (onyxMount === "IM" || /inside/i.test(onyxMount)) {
      options.push({
        key: "opening_diagonal_difference_inches",
        label: "Opening Diagonal Difference",
        field: "json:opening_diagonal_difference_inches",
        type: "number",
        min: 0,
        max: 0.375,
        step: "0.0625",
        unit: '"',
      });
    }

    for (let panelIndex = 1; panelIndex <= panelCount; panelIndex += 1) {
      options.push(
        {
          key: `onyx_panel_${panelIndex}_width_inches`,
          label: `Panel ${panelIndex} Width`,
          field: `json:onyx_panel_${panelIndex}_width_inches`,
          type: "number",
          min: 8,
          max: panelCount === 1 ? 30 : 20,
          step: "0.0625",
          unit: '"',
        },
        {
          key: `onyx_panel_${panelIndex}_height_inches`,
          label: `Panel ${panelIndex} Height`,
          field: `json:onyx_panel_${panelIndex}_height_inches`,
          type: "number",
          min: 16,
          max: 84,
          step: "0.0625",
          unit: '"',
        },
      );
    }

    if (/offset/i.test(tiltType)) {
      options.push({
        key: "offset_tilt_distance_inches",
        label: "Offset Tilt Distance",
        field: "json:offset_tilt_distance_inches",
        type: "number",
        min: 0,
        max: 40,
        step: "0.0625",
        unit: '"',
      });
    }

    if (/hidden|^H[123]\b/i.test(tiltType)) {
      options.push({
        key: "onyx_tilt_section_count",
        label: "Hidden Tilt Section Count",
        field: "json:onyx_tilt_section_count",
        type: "number",
        min: 1,
        max: 12,
        step: "1",
      });
      for (let sectionIndex = 1; sectionIndex <= hiddenTiltSectionCount; sectionIndex += 1) {
        options.push({
          key: `onyx_tilt_section_${sectionIndex}_inches`,
          label: `Hidden Tilt Section ${sectionIndex}`,
          field: `json:onyx_tilt_section_${sectionIndex}_inches`,
          type: "number",
          min: 0.0625,
          max: 40,
          step: "0.0625",
          unit: '"',
        });
      }
    }

    options.push({
      key: "onyx_t_post_count",
      label: "T-Post Count",
      field: "json:onyx_t_post_count",
      type: "number",
      min: 0,
      max: 3,
      step: "1",
    });
    for (let tPostIndex = 1; tPostIndex <= tPostCount; tPostIndex += 1) {
      options.push({
        key: `onyx_t_post_${tPostIndex}_position_inches`,
        label: `T-Post ${tPostIndex} Position`,
        field: `json:onyx_t_post_${tPostIndex}_position_inches`,
        type: "number",
        min: 0.0625,
        max: 250,
        step: "0.0625",
        unit: '"',
      });
    }

    if (String(onyxOptions.onyx_order_type || "") === "French Door") {
      options.push(
        {
          key: "flat_mounting_area_inches",
          label: "Flat Mounting Area",
          field: "json:flat_mounting_area_inches",
          type: "number",
          min: 0,
          max: 24,
          step: "0.0625",
          unit: '"',
        },
        {
          key: "hardware_clearance_inches",
          label: "Hardware Clearance",
          field: "json:hardware_clearance_inches",
          type: "number",
          min: 0,
          max: 24,
          step: "0.0625",
          unit: '"',
        },
        {
          key: "french_door_cutout",
          label: "French Door Cut-Out",
          field: "json:french_door_cutout",
          type: "yes-no",
          noFirst: true,
        },
      );
      if (String(onyxOptions.french_door_cutout || "") === "Yes") {
        options.push(
          {key:"french_door_cutout_type",label:"Cutout Sketch Profile",field:"json:french_door_cutout_type",type:"buttons",options:FRENCH_DOOR_SKETCH_TYPES.map(([,label])=>label)},
          {key:"handle_side",label:"Handle Side (viewed from room)",field:"json:handle_side",type:"buttons",options:["Left","Right"]},
          {key:"top_shape",label:"Top Shape",field:"json:top_shape",type:"buttons",options:/^Type [EF]\b/.test(String(onyxOptions.french_door_cutout_type||''))?["Rectangular"]:["Rectangular","Arch","Quarter arch"]},
          ...(onyxOptions.top_shape === "Quarter arch" ? [{key:"quarter_arch_side",label:"Quarter Arch Side",field:"json:quarter_arch_side",type:"buttons" as const,options:["Left","Right"]}] : []),
          {
            key: "handle_center_from_bottom_inches",
            label: "Handle Center From Bottom",
            field: "json:handle_center_from_bottom_inches",
            type: "number",
            min: 0,
            max: 250,
            step: "0.0625",
            unit: '"',
          },
          {
            key: "lock_center_from_bottom_inches",
            label: "Lock Center From Bottom",
            field: "json:lock_center_from_bottom_inches",
            type: "number",
            min: 0,
            max: 250,
            step: "0.0625",
            unit: '"',
          },
        );
      }
    }

    return options;
  }

  const normanOptions =
    (design?.options_json as Record<string, unknown> | undefined) || {};
  const normanPanelRecord = authoritativeV2 ? parseNormanPanelRecord(normanOptions[NORMAN_SHUTTER_PANEL_RECORD]) : null;
  const normanApplication = normanPanelRecord?.application;
  const regularActualWidest = normanRegularActualWidest(normanPanelRecord,design?.panel_config);
  const regularNarrowJoin = normanApplication === "regular" && normanRegularPanelCount(design?.panel_config) === 1 && (regularActualWidest === null || regularActualWidest < 9)
    ? regularActualWidest === null ? null : normanNarrowSingleJoin(String(normanOptions.catalog_program_id ?? normanShutterProgram(design?.material)?.id ?? ""),normanOptions.frame_type,normanPanelRecord?.regularHangStripPlacement) : undefined;
  const noSpecialtyHinges = normanApplication === "specialty" && normanPanelRecord?.specialty?.hinges === false;
  const normanBypass = normanApplication === "bypass_closed" || normanApplication === "bypass_open";
  const normanTrack = ["bifold_180","bifold_other"].includes(normanApplication ?? "") || normanBypass;
  const normanGridOptions: GridOption[] = [
    ...(authoritativeV2
      ? [
          {
            key: "size_type",
            label: "Measurement Basis",
            field: "json:size_type",
            type: "buttons",
            options: normanShutterMeasurements(String(normanOptions.catalog_program_id ?? design?.material ?? ""), normanOptions.frame_type, design?.mount_type),
          },
          {
            key: "mount_type",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: normanBypass || normanApplication === "bifold_other" ? ["Inside Mount", "Semi-Inside Mount", "Outside Mount"] : normanApplication === "bifold_180" ? ["Outside Mount"] : normanShutterMounts(String(normanOptions.catalog_program_id ?? design?.material ?? ""), normanOptions.frame_type),
          },
        ] satisfies GridOption[]
      : []),
    {
      key: "frame_type",
      label: "Frame Type",
      field: "json:frame_type",
      type: "buttons",
      options: frameOptions,
    },
    ...(String(normanOptions.size_type || "") === "W - Window Size"
      ? [
          {
            key: "frame_sides",
            label: "Frame Sides",
            field: "json:frame_sides",
            type: "buttons",
            options: authoritativeV2 ? ["2", "3", "4"] : ONYX_FRAME_SIDE_OPTIONS,
          },
        ] satisfies GridOption[]
      : []),
    {
      key: "louver_size",
      label: "Louver Size",
      field: "louver_size",
      type: "buttons",
      options: authoritativeV2 ? normanShutterLouvers(String(normanOptions.catalog_program_id ?? design?.material ?? "")) : SHUTTER_LOUVER_SIZES,
    },
    {
      key: "tilt_type",
      label: "Tilt Type",
      field: "tilt_type",
      type: "buttons",
      options: authoritativeV2 ? (normanSingleLouverFixedEligible(normanPanelRecord,normanOptions.split_tilt) ? [NORMAN_FIXED_SINGLE_LOUVER_TILT] : normanShutterTilts(String(normanOptions.catalog_program_id ?? design?.material ?? ""))) : SHUTTER_TILT_TYPES,
    },
    {
      key: "color",
      label: "Color",
      field: "json:color",
      type: "select",
      options: authoritativeV2 ? normanShutterColors(String(normanOptions.catalog_program_id ?? design?.material ?? "")).map(c=>c.label) : ONYX_COLORS,
    },
    {
      key: "hinge_color",
      label: "Hinge Color",
      field: "hinge_color",
      type: "select",
      options: authoritativeV2 ? normanShutterHinges(String(normanOptions.catalog_program_id ?? design?.material ?? ""), normanOptions.frame_type) : SHUTTER_HINGE_COLORS,
    },
    {
      key: "panel_config",
      label: invisibleTiltPanelRate
        ? `Invisible Tilt Panels ($${invisibleTiltPanelRate}/panel)`
        : "Panel Configuration",
      field: "panel_config",
      type: "select",
      options: normanApplication === "bifold_other" ? [...normanBifold90Layouts(String(normanOptions.catalog_program_id ?? normanShutterProgram(design?.material)?.id ?? ""), parseNormanPanelRecord(normanOptions[NORMAN_SHUTTER_PANEL_RECORD])?.bifold90?.kind ?? "")] : normanApplication === "double_hung" ? normanDoubleHungLayouts(String(normanOptions.catalog_program_id ?? normanShutterProgram(design?.material)?.id ?? "")) : normanApplication === "bifold_180" ? [...normanBifold180Layouts(String(normanOptions.catalog_program_id ?? normanShutterProgram(design?.material)?.id ?? ""))] : SHUTTER_PANEL_CONFIGS,
    },
    ...(authoritativeV2 ? [
      ...(!normanTrack && normanApplication !== "regular" && normanApplication !== "double_hung" ? [{key: "widest_panel_width_inches", label: "Widest Finished Panel Width", field: "json:widest_panel_width_inches", type: "number", min: 6, max: normanRegularPanelMaxWidth(String(normanOptions.catalog_program_id ?? normanShutterProgram(design?.material)?.id ?? ""), design?.louver_size, design?.panel_config), step: "0.0625", unit: '"'} satisfies GridOption] : []),
      {key: "stile_width", label: "Stile Width", field: "json:stile_width", type: "buttons", options: normanStileWidths(String(normanOptions.catalog_program_id ?? normanShutterProgram(design?.material)?.id ?? ""), normanOptions.widest_panel_width_inches, normanApplication)},
      {key: "stile_join", label: "Stile Join", field: "json:stile_join", type: "buttons", options: normanApplication === "bifold_other" && parseNormanPanelRecord(normanOptions[NORMAN_SHUTTER_PANEL_RECORD])?.bifold90?.kind === "frame_hinged" ? ["Rabbet"] : regularNarrowJoin !== undefined ? (regularNarrowJoin ? [regularNarrowJoin] : []) : normanStileJoins(design?.panel_config, normanOptions.widest_panel_width_inches, normanApplication)},
      {key: "stile_profile", label: "Stile Profile", field: "json:stile_profile", type: "buttons", options: NORMAN_STILE_PROFILES},
      ...(!["bifold_180","bifold_other"].includes(normanApplication ?? "") && normanRegularPanelCount(design?.panel_config) !== 1 ? [{key: "panel_closure", label: "Panel Closure", field: "json:panel_closure", type: "buttons", options: NORMAN_PANEL_CLOSURES} satisfies GridOption] : []),
    ] satisfies GridOption[] : []),
    {
      key: "split_tilt",
      label: "Split Tilt",
      field: "json:split_tilt",
      type: "yes-no",
    },
  ];
  return normanGridOptions.filter(option => (!noSpecialtyHinges || option.key !== "hinge_color") && (normanApplication !== "specialty" || !["size_type", "frame_type", "frame_sides", "stile_width", "stile_join", "stile_profile", "panel_closure", "widest_panel_width_inches", "panel_config"].includes(option.key)) && (!normanTrack || !["size_type", "frame_type", "frame_sides", "stile_profile", "panel_closure"].includes(option.key)) && (!normanBypass || !["panel_config", "stile_width", "stile_join"].includes(option.key)));
}

// --- Small grid components ---

function GridButtonGroup({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: {
  label: string;
  options: readonly string[];
  value: string | null;
  onChange: (v: string) => void;
  hideLabel?: boolean;
}) {
  if (!options) return null;
  return (
    <div className="quote-style-option-field space-y-1">
      {!hideLabel && (
        <Label className="quote-style-option-label text-[10px] font-bold uppercase tracking-[0.12em] text-[#77746d]">
          {label}
        </Label>
      )}
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            aria-pressed={value === opt}
            onClick={() => onChange(opt)}
            className={cn(
              "quote-style-option-button rounded-md border text-[11px] font-semibold transition-all",
              value === opt
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background border-border hover:bg-accent text-gray-900"
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function GridSelect({
  label,
  options,
  value,
  onChange,
  grouped,
  hideLabel = false,
}: {
  label: string;
  options: readonly string[];
  value: string | null;
  onChange: (v: string) => void;
  grouped?: GridSelectGroup[];
  hideLabel?: boolean;
}) {
  return (
    <div className="quote-style-option-field space-y-1">
      {!hideLabel && (
        <Label className="quote-style-option-label text-[10px] font-bold uppercase tracking-[0.12em] text-[#77746d]">
          {label}
        </Label>
      )}
      <Select value={value || ""} onValueChange={onChange}>
        <SelectTrigger
          aria-label={label}
          className="quote-style-select h-6 min-h-0 px-2 py-0 text-[11px] text-gray-900"
        >
          <SelectValue placeholder="Select..." />
        </SelectTrigger>
        <SelectContent>
          {grouped
            ? grouped.map((group) => (
                <div key={group.label}>
                  <div className="px-2 py-1.5 text-xs font-semibold text-gray-700 bg-accent">
                    {group.label}
                  </div>
                  {(group.items || []).map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </div>
              ))
            : (options || []).map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function GridTextInput({label,value,onChange,placeholder}:{label:string;value:string|null;onChange:(value:string|null)=>void;placeholder?:string}) {
  const [draft,setDraft]=useState(value??"");
  useEffect(()=>setDraft(value??""),[value]);
  const commit=()=>{const next=draft.trim();if(next!==(value??""))onChange(next||null);};
  return <Input aria-label={label} value={draft} placeholder={placeholder} maxLength={120} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();e.currentTarget.blur();}}} className="quote-style-input h-7 text-xs" />;
}

function GridNumberInput({
  label,
  value,
  onChange,
  onClear,
  min,
  max,
  step,
  placeholder,
  unit,
  hideLabel = false,
}: {
  label: string;
  value: string | null;
  onChange: (value: number) => void;
  onClear?: () => void;
  min?: number;
  max?: number;
  step?: string;
  placeholder?: string;
  unit?: string;
  hideLabel?: boolean;
}) {
  return (
    <div className="quote-style-option-field space-y-1">
      {!hideLabel && (
        <Label className="quote-style-option-label text-[10px] font-bold uppercase tracking-[0.12em] text-[#77746d]">
          {label}
        </Label>
      )}
      <div className="flex items-center gap-1.5">
        <DeferredNumberInput
          label={label}
          value={value}
          onCommit={onChange}
          onClear={onClear}
          min={min}
          max={max}
          step={step}
          placeholder={placeholder}
          className="quote-style-input h-6 min-h-0 text-[11px] text-gray-900"
        />
        {unit ? <span className="text-[11px] font-medium text-muted-foreground">{unit}</span> : null}
      </div>
    </div>
  );
}

const NO_SIDE_BY_SIDE_PAIR = "__no_side_by_side_pair__";

function oppositeSideBySidePosition(
  productType: string,
  position: string | null,
): string | null {
  if (productType === "Honeycomb Shades") {
    if (position === "Left Shade") return "Right Shade";
    if (position === "Right Shade") return "Left Shade";
  }
  if (productType === "Vertical Blinds") {
    if (position === "Left Blind") return "Right Blind";
    if (position === "Right Blind") return "Left Blind";
  }
  return null;
}

function SideBySidePairSelector({
  value,
  options,
  onChange,
}: {
  value: string | null;
  options: readonly SideBySideLineOption[];
  onChange: (lineId: string | null) => void;
}) {
  const selectedIsAvailable = Boolean(
    value && options.some((option) => option.lineId === value),
  );

  return (
    <div className="quote-style-option-field space-y-1 rounded-lg border border-[#d6d5cf] bg-white p-2">
      <Label className="quote-style-option-label text-[10px] font-bold uppercase tracking-[0.12em] text-[#77746d]">
        Paired Quote Line
      </Label>
      <Select
        value={value || NO_SIDE_BY_SIDE_PAIR}
        onValueChange={(nextValue) =>
          onChange(nextValue === NO_SIDE_BY_SIDE_PAIR ? null : nextValue)
        }
      >
        <SelectTrigger
          className="quote-style-select h-8 min-h-0 text-xs text-gray-900"
          aria-label="Paired Quote Line"
        >
          <SelectValue placeholder="Select the exact matching quote line" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_SIDE_BY_SIDE_PAIR}>Not paired yet</SelectItem>
          {value && !selectedIsAvailable ? (
            <SelectItem value={value} disabled>
              Unavailable quote line • ID {value}
            </SelectItem>
          ) : null}
          {options.map((option) => (
            <SelectItem key={option.lineId} value={option.lineId}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {options.length === 0 ? (
        <p className="text-[10px] font-medium text-amber-700">
          Add and configure another matching product line before pairing.
        </p>
      ) : null}
    </div>
  );
}

function normalizeScopedFabricName(value: string): string {
  return value
    .toLowerCase()
    .replace(/room darkening|light filtering|blackout|natural/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isAllowedScopedFabric(
  collection: string,
  fabricType: string,
  allowedCollections: readonly string[] | undefined,
): boolean {
  if (!allowedCollections || allowedCollections.length === 0) return true;
  const candidates = [collection, `${collection} ${fabricType}`].map(normalizeScopedFabricName);
  return allowedCollections.some((allowed) => {
    const normalizedAllowed = normalizeScopedFabricName(allowed);
    return candidates.some(
      (candidate) =>
        candidate === normalizedAllowed ||
        candidate.startsWith(`${normalizedAllowed} `) ||
        normalizedAllowed.startsWith(`${candidate} `),
    );
  });
}

function RollerFabricAutocomplete({
  value,
  optionsJson,
  onSelect,
  onClear,
  metadataKeys = FRONT_FABRIC_METADATA_KEYS,
  allowedCollections,
  allowedColorCodes,
  hideLabel = false,
  mobilePresentation = false,
}: {
  value: string | null;
  optionsJson: Record<string, unknown>;
  onSelect: (fabricColor: MtsRollerFabricColor) => void;
  onClear: () => void;
  metadataKeys?: FabricMetadataKeys;
  allowedCollections?: readonly string[];
  allowedColorCodes?: readonly string[];
  hideLabel?: boolean;
  mobilePresentation?: boolean;
}) {
  const selectedColor = findMtsRollerFabricColorBySelection(
    stringOption(optionsJson, metadataKeys.collection) || value,
    stringOption(optionsJson, metadataKeys.code),
    stringOption(optionsJson, metadataKeys.name)
  );
  const selectedLabel = selectedColor?.label ?? value ?? "";
  const [query, setQuery] = useState(selectedLabel);
  const [fabricCategory, setFabricCategory] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    if (!hasDraft) setQuery(selectedLabel);
  }, [hasDraft, selectedLabel]);

  const results = useMemo(
    () =>
      searchMtsRollerFabricColors(query, { category: fabricCategory }).filter((row) =>
        isAllowedScopedFabric(row.collection, row.fabricType, allowedCollections) && (!allowedColorCodes || allowedColorCodes.includes(row.colorCode)),
      ),
    [allowedCollections, allowedColorCodes, query, fabricCategory]
  );

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    setIsOpen(true);
    setHasDraft(true);

    if (selectedLabel && nextQuery.trim() !== selectedLabel.trim()) {
      onClear();
    }
  };

  const handleSelect = (fabricColor: MtsRollerFabricColor) => {
    setQuery(fabricColor.label);
    setIsOpen(false);
    setHasDraft(false);
    onSelect(fabricColor);
  };

  const handleClear = () => {
    setQuery("");
    setIsOpen(false);
    setHasDraft(false);
    onClear();
  };

  if (mobilePresentation) {
    const mobileRows = searchMtsRollerFabricColors("", {
      includeUnavailable: true,
      limit: Number.MAX_SAFE_INTEGER,
    }).filter((row) =>
      isAllowedScopedFabric(row.collection, row.fabricType, allowedCollections) && (!allowedColorCodes || allowedColorCodes.includes(row.colorCode)),
    );
    const toMobileItem = (fabricColor: MtsRollerFabricColor): MobileCatalogPickerItem & { source: MtsRollerFabricColor } => ({
      id: fabricColor.id,
      name: fabricColor.colorName,
      code: fabricColor.colorCode,
      collection: fabricColor.collection,
      detail: `${fabricColor.fabricType} · ${getMtsRollerProgramLabel(fabricColor.programId)}`,
      searchText: fabricColor.searchText,
      imageUrl: fabricColor.imageUrl || undefined,
      disabled: !fabricColor.available || !fabricColor.programId,
      disabledReason: !fabricColor.available
        ? "Unavailable"
        : !fabricColor.programId
          ? "Choose a compatible type first"
          : undefined,
      source: fabricColor,
    });
    const selectedItem = selectedColor
      ? toMobileItem(selectedColor)
      : value
        ? {
            id: `saved:${value}`,
            name: stringOption(optionsJson, metadataKeys.name) || value,
            code: stringOption(optionsJson, metadataKeys.code) || undefined,
            collection: stringOption(optionsJson, metadataKeys.collection) || undefined,
            source: null,
          }
        : null;

    return (
      <MobileCatalogPicker
        label="Fabric"
        selectedItem={selectedItem}
        items={mobileRows.map(toMobileItem)}
        noResultsLabel="No Norman roller fabrics match this search."
        onSelect={(item) => {
          if (item.source) onSelect(item.source);
        }}
        onClear={onClear}
      />
    );
  }

  return (
    <div className="quote-style-option-field relative col-span-2 space-y-1 lg:col-span-2">
      {!hideLabel && (
        <Label className="quote-style-option-label text-[10px] font-bold uppercase tracking-[0.12em] text-[#77746d]">
          Fabric Search
        </Label>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onBlur={(event) => {
            if (event.relatedTarget?.getAttribute("aria-label") === "Fabric category") return;
            window.setTimeout(() => setIsOpen(false), 120);
          }}
          placeholder="Search collection, color, or code..."
          aria-label="Fabric search"
          autoComplete="off"
          className="quote-style-input h-6 min-h-0 pl-7 pr-7 text-[11px] text-gray-900"
        />
        {(query || value) && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Clear fabric search"
            title="Clear fabric search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {isOpen && (
        <div className="relative z-50 mt-1 max-h-72 w-80 max-w-[calc(100vw-8rem)] overflow-auto rounded-md border border-border bg-background shadow-lg">
          <div className="sticky top-0 z-10 border-b bg-background p-2">
            <select
              aria-label="Fabric category"
              value={fabricCategory}
              onChange={(event) => { setFabricCategory(event.target.value); setIsOpen(true); }}
              className="w-full rounded border border-border bg-background p-1 text-xs"
            >
              <option value="">All fabrics</option>
              {["Light Filtering", "Room Darkening", "Solar", "Sheer", "Natural"].map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          {results.length > 0 ? (
            results.map((fabricColor) => (
              <button
                key={fabricColor.id}
                type="button"
                disabled={!fabricColor.available || !fabricColor.programId}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (!fabricColor.available || !fabricColor.programId) return;
                  handleSelect(fabricColor);
                }}
                className={cn(
                  "flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left text-sm hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60",
                  selectedColor?.id === fabricColor.id && "bg-accent"
                )}
              >
                <span className="font-medium text-gray-950">{fabricColor.label}</span>
                <span className="text-xs text-muted-foreground">
                  {fabricColor.fabricType} · {getMtsRollerProgramLabel(fabricColor.programId)}
                </span>
              </button>
            ))
          ) : (
            <div className="px-3 py-2 text-sm text-muted-foreground">
              No Norman roller fabric matches.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ProductColorAutocomplete({
  productType,
  field,
  value,
  optionsJson,
  onSelect,
  onClear,
  metadataKeys = FRONT_FABRIC_METADATA_KEYS,
  allowedCollections,
  hideLabel = false,
  mobilePresentation = false,
}: {
  productType: string;
  field: string;
  value: string | null;
  optionsJson: Record<string, unknown>;
  onSelect: (fabricColor: ProductColorOption) => void;
  onClear: () => void;
  metadataKeys?: FabricMetadataKeys;
  allowedCollections?: readonly string[];
  hideLabel?: boolean;
  mobilePresentation?: boolean;
}) {
  const lookupOptions = useMemo(
    () => optionsForFabricMetadataLookup(optionsJson, metadataKeys),
    [metadataKeys, optionsJson],
  );
  const selectedColor =
    findMtsProductColorById(productType, lookupOptions, stringOption(optionsJson, metadataKeys.id)) ||
    findMtsProductColorBySelection(
      productType,
      lookupOptions,
      stringOption(optionsJson, metadataKeys.collection),
      stringOption(optionsJson, metadataKeys.code),
      stringOption(optionsJson, metadataKeys.name)
    );
  const selectedLabel = selectedColor ? getMtsProductColorValue(selectedColor) : value ?? "";
  const [query, setQuery] = useState(selectedLabel);
  const [isOpen, setIsOpen] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    if (!hasDraft) setQuery(selectedLabel);
  }, [hasDraft, selectedLabel]);

  const results = useMemo(
    () =>
      searchMtsProductColors(productType, lookupOptions, query, {
        includeUnavailable: true,
        limit: 200,
      })
        .filter((row) =>
          isAllowedScopedFabric(row.collection, row.fabricType, allowedCollections),
        )
        .slice(0, 60),
    [allowedCollections, lookupOptions, productType, query]
  );

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    setIsOpen(true);
    setHasDraft(true);

    if (selectedLabel && nextQuery.trim() !== selectedLabel.trim()) {
      onClear();
    }
  };

  const handleSelect = (fabricColor: ProductColorOption) => {
    setQuery(getMtsProductColorValue(fabricColor));
    setIsOpen(false);
    setHasDraft(false);
    onSelect(fabricColor);
  };

  const handleClear = () => {
    setQuery("");
    setIsOpen(false);
    setHasDraft(false);
    onClear();
  };

  const label = getMtsProductColorFieldLabel(productType, field);
  const noResultsLabel = label === "Color Search" ? "No Norman color matches." : "No Norman fabric matches.";

  if (mobilePresentation) {
    const mobileRows = searchMtsProductColors(productType, lookupOptions, "", {
      includeUnavailable: true,
      limit: Number.MAX_SAFE_INTEGER,
    }).filter((row) =>
      isAllowedScopedFabric(row.collection, row.fabricType, allowedCollections),
    );
    const toMobileItem = (fabricColor: ProductColorOption): MobileCatalogPickerItem & { source: ProductColorOption } => {
      const disabled = !fabricColor.available || fabricColor.requiresProgram || !fabricColor.programId;
      return {
        id: fabricColor.id,
        name: fabricColor.colorName,
        code: fabricColor.colorCode,
        collection: fabricColor.collection,
        detail: fabricColor.fabricType || getMtsProductColorProgramLabel(productType, fabricColor.programId),
        searchText: fabricColor.searchText,
        imageUrl: fabricColor.imageUrl || undefined,
        disabled,
        disabledReason: !fabricColor.available
          ? "Unavailable"
          : fabricColor.requiresProgram || !fabricColor.programId
            ? "Choose a compatible type first"
            : undefined,
        source: fabricColor,
      };
    };
    const selectedItem = selectedColor
      ? toMobileItem(selectedColor)
      : value
        ? {
            id: `saved:${value}`,
            name: stringOption(optionsJson, metadataKeys.name) || value,
            code: stringOption(optionsJson, metadataKeys.code) || undefined,
            collection: stringOption(optionsJson, metadataKeys.collection) || undefined,
            source: null,
          }
        : null;

    return (
      <MobileCatalogPicker
        label={label.replace(" Search", "")}
        selectedItem={selectedItem}
        items={mobileRows.map(toMobileItem)}
        noResultsLabel={noResultsLabel}
        onSelect={(item) => {
          if (item.source) onSelect(item.source);
        }}
        onClear={onClear}
      />
    );
  }

  return (
    <div className="quote-style-option-field relative col-span-2 space-y-1 lg:col-span-2">
      {!hideLabel && (
        <Label className="quote-style-option-label text-[10px] font-bold uppercase tracking-[0.12em] text-[#77746d]">
          {label}
        </Label>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}
          placeholder="Search collection, color, or code..."
          autoComplete="off"
          className="quote-style-input h-6 min-h-0 pl-7 pr-7 text-[11px] text-gray-900"
        />
        {(query || value) && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={`Clear ${label.toLowerCase()}`}
            title={`Clear ${label.toLowerCase()}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-72 w-full min-w-[22rem] overflow-auto rounded-md border border-border bg-background shadow-lg">
          {results.length > 0 ? (
            results.map((fabricColor) => {
              const disabled =
                !fabricColor.available || fabricColor.requiresProgram || !fabricColor.programId;
              return (
                <button
                  key={fabricColor.id}
                  type="button"
                  disabled={disabled}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => { if (!disabled) handleSelect(fabricColor); }}
                  className={cn(
                    "flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left text-sm hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60",
                    selectedColor?.id === fabricColor.id && "bg-accent"
                  )}
                >
                  <span className="font-medium text-gray-950">{productColorLabel(fabricColor)}</span>
                  <span className="text-xs text-muted-foreground">
                    {fabricColor.fabricType || fabricColor.collection} ·{" "}
                    {getMtsProductColorProgramLabel(productType, fabricColor.programId)}
                    {fabricColor.requiresProgram ? " · choose a type first" : ""}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="px-3 py-2 text-sm text-muted-foreground">{noResultsLabel}</div>
          )}
        </div>
      )}
    </div>
  );
}

function GridYesNo({
  label,
  value,
  onChange,
  noFirst,
  hideLabel = false,
}: {
  label: string;
  value: string | null;
  onChange: (v: string) => void;
  noFirst?: boolean;
  hideLabel?: boolean;
}) {
  const mobile=useContext(MobileDesignCardContext);
  const requirement=label==="Divider Rail"||label==="Split Tilt"?"required":"optional";
  const items = noFirst ? ["No", "Yes"] : ["Yes", "No"];
  return (
    <div data-option-requirement={mobile&&!hideLabel?requirement:undefined} className="quote-style-option-field space-y-1">
      {mobile&&!hideLabel&&<span className="quote-option-requirement">{requirement==="required"?"Required":"Optional"}</span>}
      {!hideLabel && (
        <Label className="quote-style-option-label text-[10px] font-bold uppercase tracking-[0.12em] text-[#77746d]">
          {label}
        </Label>
      )}
      <div className="quote-style-yes-no-group">
        {items.map((opt) => (
          <button
            key={opt}
            type="button"
            aria-pressed={value === opt}
            onClick={() => onChange(opt)}
            className={cn(
              "quote-style-option-button quote-style-yes-no-button rounded-md border text-[11px] font-semibold transition-all",
              value === opt
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background border-border hover:bg-accent text-gray-900"
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

// --- Main DesignCard ---

export function ShutterBillableAreaLabel({
  actualSquareFeet,
  billableSquareFeet,
}: {
  actualSquareFeet: number | null;
  billableSquareFeet: number | null;
}) {
  if (actualSquareFeet === null || billableSquareFeet === null ||
    !Number.isFinite(actualSquareFeet) || actualSquareFeet <= 0 ||
    !Number.isInteger(billableSquareFeet) || billableSquareFeet < 8) return null;
  return (
    <span>
      {billableSquareFeet} ft² billable
      {actualSquareFeet < 8 && <span className="ml-1 text-[10px]">(min 8)</span>}
    </span>
  );
}

export function DesignCard(props: DesignCardProps) {
  return props.lineItem.product_type === "Drapery" ? <DraperyDesignCard {...props} /> : <StandardDesignCard {...props} />;
}

function StandardDesignCard({
  lineItem,
  lineNumber,
  lineNumberLabel,
  designs,
  authoritativeV2: authoritativeV2Override,
  mobilePresentation = false,
  catalogProducts,
  onUpdateDesign,
  onCopyAll,
  onCopySome,
  onStack,
  copyMode: _copyMode,
  isCopyTarget,
  isSelectedTarget,
  onToggleCopyTarget,
  discountPercents = [],
  onApplyDiscount,
  isDiscountPending = false,
  isPriceLocked = false,
  onSaveLinePrice,
  onOpenMeasurement,
  onDelete,
  onCopyItem,
  onChangeProductType,
  onUpdateRoomName,
  onUpdateQuantity,
  sideBySideLineOptions = [],
  historicalDesignUnitPrices,
}: DesignCardProps) {
  const {
    authoritativeV2: runtimeAuthoritativeV2,
    isolated,
    showLabCatalogControls,
  } = useQuoteBuilderDatabase();
  const authoritativeV2 = authoritativeV2Override ?? runtimeAuthoritativeV2;
  const isShutters = lineItem.product_type === "Shutters";
  const variants = useMemo(
    () => (isShutters && !mobilePresentation ? SHUTTER_AUTO_VARIANTS.map((v) => v.variant) : ["A"]),
    [isShutters, mobilePresentation]
  );
  const [activeVariant, setActiveVariant] = useState(() =>
    preferredSavedQuoteVariant(designs, variants)
  );
  const userSelectedVariantRef = useRef(false);
  const lineItemIdRef = useRef(lineItem.id);
  const pricingInputSignaturesRef = useRef(new Map<string, string>());
  const [editingRetail, setEditingRetail] = useState(false);
  const [isEditingRoomName, setIsEditingRoomName] = useState(false);
  const [roomNameDraft, setRoomNameDraft] = useState(lineItem.room_name);
  const quantity = normalizeLineItemQuantity(lineItem.quantity);
  const [quantityDraft, setQuantityDraft] = useState(String(quantity));
  const [showLineNote, setShowLineNote] = useState(false);
  const [retailInput, setRetailInput] = useState("");
  const currentDesign = designs.find((d) => d.variant === activeVariant);
  const displayedPrice = historicalUnitPrice(
    currentDesign?.unit_price,
    currentDesign && currentDesign.options_json?.manual_price_override !== true ? historicalDesignUnitPrices?.[currentDesign.id] : null,
  );
  const displayedUnitPrice = displayedPrice.amount;
  const normanServerPricing = !isolated && isNormanGridDesign(currentDesign);
  const currentOptions = (currentDesign?.options_json as Record<string, unknown> | undefined) || {};
  const automaticPricingSignature = currentDesign
    ? automaticPricingInputSignature({
        productType: lineItem.product_type,
        widthWhole: lineItem.width_whole,
        widthFraction: lineItem.width_fraction,
        heightWhole: lineItem.height_whole,
        heightFraction: lineItem.height_fraction,
        quantity,
        variant: currentDesign.variant,
        supplier: currentDesign.supplier,
        selections: {
          material: currentDesign.material,
          louverSize: currentDesign.louver_size,
          tiltType: currentDesign.tilt_type,
          hingeColor: currentDesign.hinge_color,
          panelConfig: currentDesign.panel_config,
          mountType: currentDesign.mount_type,
          shadeType: currentDesign.shade_type,
          liftSystem: currentDesign.lift_system,
          valance: currentDesign.valance,
          fabric: currentDesign.fabric,
          motorType: currentDesign.motor_type,
          remoteType: currentDesign.remote_type,
          hardSurfaceInstall: currentDesign.hard_surface_install,
          ladderOver15ft: currentDesign.ladder_over_15ft,
          requiresTakedown: currentDesign.requires_takedown,
        },
        options: currentOptions,
      })
    : null;
  const consumeAutomaticPricingTrigger = () => {
    if (!currentDesign || !automaticPricingSignature) return null;
    const previous = pricingInputSignaturesRef.current.get(currentDesign.id);
    pricingInputSignaturesRef.current.set(currentDesign.id, automaticPricingSignature);
    return automaticPricingTrigger(
      previous,
      automaticPricingSignature,
      currentDesign.unit_price,
      currentOptions,
    );
  };
  const manufacturerOptionsRoute = authoritativeV2 || currentOptions.catalog_product_id === SMARTDRAPE_REPLACEMENT || currentOptions.quote_lab_product_id === SMARTDRAPE_REPLACEMENT || isRomanAncillary(String(currentOptions.catalog_product_id ?? currentOptions.quote_lab_product_id ?? "")) || getProduct(String(currentOptions.catalog_product_id ?? currentOptions.quote_lab_product_id ?? ""))?.priceBasis === "manual_required"
    ? resolveManufacturerOptionsUiRoute(
        currentDesign,
        lineItem.product_type,
        currentOptions,
      )
    : {
        status: "supported" as const,
        productId: null,
        manufacturer: null,
      };
  const displayedLineTotal = displayedPrice.fromHistoricalLock
    ? displayedUnitPrice * quantity
    : calculateLineItemDesignTotal(
        lineItem,
        currentDesign ? [currentDesign] : [],
        { mode: authoritativeV2 ? "authoritative_v2" : "legacy" },
      );
  const displayedLineNumber = lineNumberLabel ?? (lineNumber > 0 ? `#${lineNumber}` : "");
  const manufacturerStamp = resolveManufacturerStamp(currentDesign);
  const authoritativePriceError = (authoritativeV2 || normanServerPricing) && currentOptions.manual_price_override !== true && !displayedPrice.fromHistoricalLock && !isPriceLocked
    ? authoritativeDesignPriceIssue(currentDesign)
    : null;
  const legacyPricingBlockReason = !authoritativeV2 && !normanServerPricing && !isPriceLocked && currentOptions.manual_price_override !== true
    ? (typeof currentOptions.pricing_block_reason === "string"
        ? currentOptions.pricing_block_reason.trim()
        : "") ||
      (measurementToInches(lineItem.width_whole, lineItem.width_fraction) <= 0 ||
      measurementToInches(lineItem.height_whole, lineItem.height_fraction) <= 0
        ? "invalid_dimensions"
        : "")
    : "";
  const discountPercent = Number(currentOptions.discount_percent) || 0;
  const hasDiscount = Boolean(currentDesign && discountPercent > 0);

  const { getRetailPrice, setRetailPrice } = useRetailPriceStore();

  useEffect(() => {
    const preferredVariant = preferredSavedQuoteVariant(designs, variants);
    const hasAuthoritativeSelection = designs.some(
      isMarkedSelectedQuoteDesign,
    );
    const isNewLineItem = lineItemIdRef.current !== lineItem.id;

    if (isNewLineItem) {
      lineItemIdRef.current = lineItem.id;
      userSelectedVariantRef.current = false;
      setActiveVariant(preferredVariant);
      return;
    }

    if (
      !userSelectedVariantRef.current &&
      activeVariant !== preferredVariant &&
      (hasAuthoritativeSelection || !currentDesign)
    ) {
      setActiveVariant(preferredVariant);
    }
  }, [activeVariant, currentDesign, designs, lineItem.id, variants]);

  useEffect(() => {
    if (!isEditingRoomName) {
      setRoomNameDraft(lineItem.room_name);
    }
  }, [isEditingRoomName, lineItem.room_name]);

  useEffect(() => {
    setQuantityDraft(String(quantity));
  }, [quantity]);

  const handleVariantChange = (variant: string) => {
    userSelectedVariantRef.current = true;
    setActiveVariant(variant);
    if (isPriceLocked) return;
    if (designs.some((design) => design.variant === variant)) {
      onUpdateDesign({
        line_item_id: lineItem.id,
        variant,
        product_type: lineItem.product_type,
      });
    }
  };

  const startRoomNameEdit = () => {
    if (!onUpdateRoomName) return;
    setRoomNameDraft(lineItem.room_name);
    setIsEditingRoomName(true);
  };

  const cancelRoomNameEdit = () => {
    setRoomNameDraft(lineItem.room_name);
    setIsEditingRoomName(false);
  };

  const commitRoomNameEdit = () => {
    const nextRoomName = roomNameDraft.trim().replace(/\s+/g, " ");

    if (!nextRoomName) {
      cancelRoomNameEdit();
      return;
    }

    if (nextRoomName !== lineItem.room_name) {
      onUpdateRoomName?.(nextRoomName);
    }

    setRoomNameDraft(nextRoomName);
    setIsEditingRoomName(false);
  };

  const handleRoomNameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitRoomNameEdit();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      cancelRoomNameEdit();
    }
  };

  const commitQuantityEdit = () => {
    const nextQuantity = normalizeLineItemQuantity(quantityDraft);
    setQuantityDraft(String(nextQuantity));

    if (nextQuantity !== quantity) {
      onUpdateQuantity?.(nextQuantity);
    }
  };

  const handleQuantityKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitQuantityEdit();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setQuantityDraft(String(quantity));
      event.currentTarget.blur();
    }
  };

  // Compute sqft and current retail $/sqft for shutters
  const widthIn = measurementToInches(lineItem.width_whole, lineItem.width_fraction);
  const heightIn = measurementToInches(lineItem.height_whole, lineItem.height_fraction);
  const shutterFramePricing = isShutters
    ? resolveShutterPricingDimensions({
        supplier: currentDesign?.supplier || undefined,
        width: widthIn,
        height: heightIn,
        frameType: stringOption(currentOptions, "frame_type") || undefined,
        frameSides: currentOptions.frame_sides as string | number | undefined,
        mountType:
          stringOption(currentOptions, "onyx_mount") ||
          currentDesign?.mount_type ||
          undefined,
        measurementBasis: stringOption(currentOptions, "size_type") || undefined,
      })
    : null;
  const pricingWidthIn =
    shutterFramePricing?.supported && shutterFramePricing.pricingWidthInches != null
      ? shutterFramePricing.pricingWidthInches
      : widthIn;
  const pricingHeightIn =
    shutterFramePricing?.supported && shutterFramePricing.pricingHeightInches != null
      ? shutterFramePricing.pricingHeightInches
      : heightIn;
  const sqft =
    isShutters && widthIn > 0 && heightIn > 0
      ? calculateSqft(pricingWidthIn, pricingHeightIn, true)
      : null;
  const rawSqft =
    isShutters && widthIn > 0 && heightIn > 0
      ? calculateSqft(pricingWidthIn, pricingHeightIn, false)
      : null;
  const normanSpecProductType = currentDesign?.supplier?.trim().toLowerCase() === "norman"
    ? lineItem.product_type
    : null;
  const rollerShadeSpecWarnings = getRollerShadeSpecWarnings({
    productType: normanSpecProductType,
    widthInches: widthIn,
    heightInches: heightIn,
    fabricCollection:
      stringOption(currentOptions, ROLLER_FABRIC_COLOR_COLLECTION_DETAIL) || currentDesign?.fabric,
    fabricColorCode: stringOption(currentOptions, ROLLER_FABRIC_COLOR_CODE_DETAIL),
    shadeType: currentDesign?.shade_type,
    liftSystem: currentDesign?.lift_system,
  });
  const honeycombShadeSpecWarnings = getHoneycombShadeSpecWarnings({
    productType: normanSpecProductType,
    widthInches: widthIn,
    heightInches: heightIn,
    fabric: currentDesign?.fabric,
    fabricCollection: stringOption(currentOptions, PRODUCT_COLOR_COLLECTION_DETAIL),
    fabricColorCode: stringOption(currentOptions, PRODUCT_COLOR_CODE_DETAIL),
    fabricType: stringOption(currentOptions, PRODUCT_COLOR_TYPE_DETAIL),
    fabricProgramId: stringOption(currentOptions, PRODUCT_COLOR_PROGRAM_DETAIL),
    cellSize: stringOption(currentOptions, "cell_size"),
    shadeType: currentDesign?.shade_type,
    liftSystem: currentDesign?.lift_system,
  });
  const romanShadeSpecWarnings = getRomanShadeSpecWarnings({
    productType: normanSpecProductType,
    widthInches: widthIn,
    heightInches: heightIn,
    fabric: currentDesign?.fabric,
    fabricCollection:
      stringOption(currentOptions, PRODUCT_COLOR_COLLECTION_DETAIL) ||
      stringOption(currentOptions, "roman_fabric_category"),
    fabricColorCode: stringOption(currentOptions, PRODUCT_COLOR_CODE_DETAIL),
    fabricColorName: stringOption(currentOptions, PRODUCT_COLOR_NAME_DETAIL),
    foldStyle: stringOption(currentOptions, "fold_style"),
    shadeType: currentDesign?.shade_type,
    liftSystem: currentDesign?.lift_system,
    mountType: currentDesign?.mount_type,
    lining: stringOption(currentOptions, "lining"),
    seaming: stringOption(currentOptions, "seaming"),
  });
  const miniBlindSpecWarnings = getMiniBlindSpecWarnings({
    productType: normanSpecProductType,
    widthInches: widthIn,
    heightInches: heightIn,
    slatSize: stringOption(currentOptions, "slat_size"),
  });
  const catalogRestrictionWarnings = getCatalogRestrictionWarnings({
    sourceAsOf: typeof currentDesign?.quote_v2_selection?.catalogAsOf === "string" ? currentDesign.quote_v2_selection.catalogAsOf : new Date().toISOString().slice(0,10),
    productId:
      stringOption(currentOptions, "catalog_product_id") ||
      stringOption(currentOptions, "quote_lab_product_id") ||
      stringOption(currentOptions, PRODUCT_COLOR_PRODUCT_ID_DETAIL),
    programId:
      stringOption(currentOptions, "catalog_program_id") ||
      stringOption(currentOptions, "quote_lab_program_id") ||
      stringOption(currentOptions, PRODUCT_COLOR_PROGRAM_DETAIL),
    fabricName: currentDesign?.fabric,
    widthInches: Math.max(
      ...(lotusFauxWoodComponentWidths(currentOptions) ?? [widthIn]),
    ),
    heightInches: heightIn,
  });
  const manufacturerSpecWarnings = [
    ...catalogRestrictionWarnings,
    ...rollerShadeSpecWarnings,
    ...honeycombShadeSpecWarnings,
    ...romanShadeSpecWarnings,
    ...miniBlindSpecWarnings,
  ];

  const currentRetailPerSqft =
    isShutters && currentDesign?.supplier
      ? getRetailPrice(currentDesign.supplier, getShutterProgramName(currentDesign) ?? "")
      : null;

  const updateFields = (fields: Partial<SalesQuoteDesign>) => {
    onUpdateDesign({
      line_item_id: lineItem.id,
      variant: activeVariant,
      product_type: lineItem.product_type,
      ...(lineItem.product_type === "Mini Blinds" && (fields.supplier ?? currentDesign?.supplier)?.trim().toLowerCase() === "norman"
        ? { supplier: "Norman", material: "CityLights Cordless Aluminum Blinds" }
        : {}),
      ...fields,
    }, "user");
  };

  const updateField = (field: string, value: unknown) => {
    updateFields({
      [field]: value,
    });
  };

  const clearReciprocalSideBySidePartner = (
    partnerLineId: string | null,
    ownerLineId: string = lineItem.id,
  ) => {
    if (!partnerLineId) return;
    const partner = sideBySideLineOptions.find(
      (candidate) => candidate.lineId === partnerLineId,
    );
    if (!partner) return;
    const partnerOptions =
      (partner.design.options_json as Record<string, unknown> | undefined) || {};
    if (stringOption(partnerOptions, "side_by_side_match_line_id") !== ownerLineId) {
      return;
    }
    onUpdateDesign({
      line_item_id: partner.lineId,
      variant: partner.design.variant,
      product_type: lineItem.product_type,
      options_json: {
        ...partnerOptions,
        ...(["Roman Shades", "Mini Blinds", "Wood Blinds"].includes(lineItem.product_type)
          ? { side_by_side: "No" }
          : {}),
        side_by_side_match_line_id: null,
        side_by_side_matches: null,
      },
    });
  };

  const handleClearSideBySidePartner = () => {
    clearReciprocalSideBySidePartner(
      stringOption(currentOptions, "side_by_side_match_line_id"),
    );
  };

  const handleSideBySidePairChange = (
    targetLineId: string | null,
    requestedPosition?: string | null,
  ) => {
    if (!authoritativeV2 || !currentDesign) return;
    const previousTargetLineId = stringOption(
      currentOptions,
      "side_by_side_match_line_id",
    );

    if (previousTargetLineId && previousTargetLineId !== targetLineId) {
      clearReciprocalSideBySidePartner(previousTargetLineId);
    }

    if (!targetLineId) {
      updateFields({
        options_json: {
          ...currentOptions,
          side_by_side_match_line_id: null,
          side_by_side_matches: null,
        },
      });
      return;
    }

    const target = sideBySideLineOptions.find(
      (candidate) => candidate.lineId === targetLineId,
    );
    if (!target || target.lineId === lineItem.id) return;
    const targetOptions =
      (target.design.options_json as Record<string, unknown> | undefined) || {};
    const targetPreviousPartner = stringOption(
      targetOptions,
      "side_by_side_match_line_id",
    );
    if (targetPreviousPartner && targetPreviousPartner !== lineItem.id) {
      clearReciprocalSideBySidePartner(targetPreviousPartner, target.lineId);
    }

    const romanPair = ["Roman Shades", "Mini Blinds", "Wood Blinds"].includes(lineItem.product_type);
    const defaultPosition =
      lineItem.product_type === "Honeycomb Shades" ? "Left Shade" : null;
    const sourcePosition =
      requestedPosition ??
      stringOption(currentOptions, "side_by_side_position") ??
      defaultPosition;
    const targetPosition = oppositeSideBySidePosition(
      lineItem.product_type,
      sourcePosition,
    );
    if (!romanPair && (!sourcePosition || !targetPosition)) return;

    onUpdateDesign({
      line_item_id: target.lineId,
      variant: target.design.variant,
      product_type: lineItem.product_type,
      options_json: {
        ...targetOptions,
        ...(lineItem.product_type === "Honeycomb Shades"
          ? { honeycomb_application: "Side-by-Side" }
          : {}),
        ...(romanPair
          ? { side_by_side: "Yes" }
          : { side_by_side_position: targetPosition }),
        side_by_side_match_line_id: lineItem.id,
        side_by_side_matches: null,
      },
    });
    updateFields({
      options_json: {
        ...currentOptions,
        ...(romanPair
          ? { side_by_side: "Yes" }
          : { side_by_side_position: sourcePosition }),
        side_by_side_match_line_id: target.lineId,
        side_by_side_matches: null,
      },
    });
  };

  const handleRemoveDiscount = () => {
    if (!currentDesign || discountPercent <= 0) return;
    updateFields(removeQuoteDesignDiscount(currentDesign));
  };

  const handleRecalculateLockedPrice = () => {
    if (authoritativeV2 || normanServerPricing) return;
    if (!currentDesign || widthIn === 0 || heightIn === 0) return;

    const opts = (currentDesign.options_json as Record<string, unknown>) || {};
    const fabricGroup = opts?.fabric_group as string | undefined;
    const romanFabricCategory = opts?.roman_fabric_category as string | undefined;
    const cellSize = opts?.cell_size as string | undefined;
    const shutterProgram = isShutters ? getShutterProgramName(currentDesign) : undefined;
    const retailOverride =
      isShutters && currentDesign.supplier && shutterProgram
        ? (getRetailPrice(currentDesign.supplier, shutterProgram) ?? undefined)
        : undefined;

    let priceBreakdown = getProductPriceBreakdown({
      productType: lineItem.product_type,
      width: widthIn,
      height: heightIn,
      priceGroup: getFabricPriceGroup(
        lineItem.product_type,
        currentDesign.fabric,
        fabricGroup,
        romanFabricCategory
      ),
      productLine: opts?.product_line as string | undefined,
      fabricGroup,
      shadeType: currentDesign.shade_type || undefined,
      liftSystem: currentDesign.lift_system || undefined,
      program: shutterProgram || currentDesign.material || undefined,
      catalogProductId: stringOption(opts, "catalog_product_id") || stringOption(opts, "quote_lab_product_id") || undefined,
      catalogProgramId:
        stringOption(opts, "catalog_program_id") ||
        (opts?.[PRODUCT_COLOR_PROGRAM_DETAIL] as string | undefined),
      supplier: currentDesign.supplier || undefined,
      retailPriceOverride: retailOverride,
      frameType: opts?.frame_type as string | undefined,
      frameSides: opts?.frame_sides as string | number | undefined,
      mountType:
        (opts?.onyx_mount as string | undefined) ||
        currentDesign.mount_type ||
        undefined,
      measurementBasis: opts?.size_type as string | undefined,
      cellSize,
      slatSize: opts?.slat_size as string | undefined,
      fabric: currentDesign.fabric || undefined,
      fabricCollection: stringOption(opts, PRODUCT_COLOR_COLLECTION_DETAIL) || undefined,
      fabricColorCode: stringOption(opts, PRODUCT_COLOR_CODE_DETAIL) || undefined,
      componentWidthsInches: lotusFauxWoodComponentWidths(opts),
    });
    const manufacturerPricingWarning = manufacturerSpecWarnings[0];
    if (manufacturerPricingWarning) {
      priceBreakdown = {
        ...priceBreakdown,
        price: null,
        pricingMethod: "none",
        blockReason: `manufacturer_restriction:${manufacturerPricingWarning.id}`,
      };
    }
    const pricingSnapshot = legacyPricingSnapshot(lineItem, currentDesign, opts, priceBreakdown);
    const basePrice = priceBreakdown.price;
    if (basePrice === null) return;

    const selectedSurcharges = resolveLegacySurchargeQuantities(dedupeQuoteSurcharges([
      ...getAutomaticOptionSurcharges(lineItem.product_type, currentDesign, widthIn),
      ...getSelectedSurcharges(currentDesign),
    ]), currentDesign.supplier, priceBreakdown.billableSquareFeet);
    const surchargeTotal = calculateLegacySurchargeTotal(basePrice, selectedSurcharges);
    const sourcePrice = Math.round((basePrice + surchargeTotal) * 100) / 100;
    const recalculatedOptions = stripDerivedAutomaticPrice(stripPriceFreezeMetadata(opts));
    const recalculatedDiscountPercent = Number(opts.discount_percent) || 0;
    const discount =
      recalculatedDiscountPercent > 0
        ? calculateDiscountedPrice(sourcePrice, recalculatedDiscountPercent)
        : { discountAmount: 0, unitPrice: sourcePrice };
    const customerCharges = legacyCustomerCharges(
      lineItem.product_type,
      currentDesign,
      opts,
      quantity,
    );
    const calculatedUnitPrice = discount.unitPrice + (customerCharges?.perWindowTotal ?? 0);

    updateFields({
      unit_price: calculatedUnitPrice,
      options_json: {
        ...recalculatedOptions,
        customer_charges: customerCharges,
        base_price: basePrice,
        surcharge_total: surchargeTotal,
        ...(getSelectedSurcharges(currentDesign).some((item) => isOnyxAreaSurcharge(item, currentDesign.supplier))
          ? { surcharges: resolveLegacySurchargeQuantities(getSelectedSurcharges(currentDesign), currentDesign.supplier, priceBreakdown.billableSquareFeet) }
          : {}),
        pricing_method: priceBreakdown.pricingMethod,
        ...automaticPricingSnapshotOptions("priced", pricingSnapshot),
        ...(priceBreakdown.gridKey ? { pricing_grid_key: priceBreakdown.gridKey } : {}),
        ...(priceBreakdown.gridPrice !== undefined
          ? { pricing_grid_price: priceBreakdown.gridPrice }
          : {}),
        ...(priceBreakdown.matchedWidth !== undefined
          ? { pricing_grid_width: priceBreakdown.matchedWidth }
          : {}),
        ...(priceBreakdown.matchedHeight !== undefined
          ? { pricing_grid_height: priceBreakdown.matchedHeight }
          : {}),
        ...(priceBreakdown.builtInAdjustment
          ? { pricing_built_in_adjustment: priceBreakdown.builtInAdjustment }
          : {}),
        ...(recalculatedDiscountPercent > 0
          ? {
              discount_source_price: sourcePrice,
              discount_amount: discount.discountAmount,
            }
          : {}),
      },
    });
  };

  // Locked contract lines stay frozen unless motorization totals are stale or missing.
  useEffect(() => {
    if (authoritativeV2 || normanServerPricing) return;
    if (!currentDesign || !isPriceLocked || currentDesign.options_json?.manual_price_override === true) return;
    if (!consumeAutomaticPricingTrigger()) return;

    const widthInches = measurementToInches(lineItem.width_whole, lineItem.width_fraction);
    const heightInches = measurementToInches(lineItem.height_whole, lineItem.height_fraction);

    if (widthInches === 0 || heightInches === 0) return;

    const opts = (currentDesign.options_json as Record<string, unknown>) || {};
    const fabricGroup = opts?.fabric_group as string | undefined;
    const romanFabricCategory = opts?.roman_fabric_category as string | undefined;
    const cellSize = opts?.cell_size as string | undefined;
    const shutterProgram = isShutters ? getShutterProgramName(currentDesign) : undefined;
    const retailOverride =
      isShutters && currentDesign.supplier && shutterProgram
        ? (getRetailPrice(currentDesign.supplier, shutterProgram) ?? undefined)
        : undefined;

    let priceBreakdown = getProductPriceBreakdown({
      productType: lineItem.product_type,
      width: widthInches,
      height: heightInches,
      priceGroup: getFabricPriceGroup(
        lineItem.product_type,
        currentDesign.fabric,
        fabricGroup,
        romanFabricCategory
      ),
      productLine: opts?.product_line as string | undefined,
      fabricGroup,
      shadeType: currentDesign.shade_type || undefined,
      liftSystem: currentDesign.lift_system || undefined,
      program: shutterProgram || currentDesign.material || undefined,
      catalogProductId: stringOption(opts, "catalog_product_id") || stringOption(opts, "quote_lab_product_id") || undefined,
      catalogProgramId:
        stringOption(opts, "catalog_program_id") ||
        (opts?.[PRODUCT_COLOR_PROGRAM_DETAIL] as string | undefined),
      supplier: currentDesign.supplier || undefined,
      retailPriceOverride: retailOverride,
      frameType: opts?.frame_type as string | undefined,
      frameSides: opts?.frame_sides as string | number | undefined,
      mountType:
        (opts?.onyx_mount as string | undefined) ||
        currentDesign.mount_type ||
        undefined,
      measurementBasis: opts?.size_type as string | undefined,
      cellSize,
      slatSize: opts?.slat_size as string | undefined,
      fabric: currentDesign.fabric || undefined,
      fabricCollection: stringOption(opts, PRODUCT_COLOR_COLLECTION_DETAIL) || undefined,
      fabricColorCode: stringOption(opts, PRODUCT_COLOR_CODE_DETAIL) || undefined,
      componentWidthsInches: lotusFauxWoodComponentWidths(opts),
    });
    const manufacturerPricingWarning = manufacturerSpecWarnings[0];
    if (manufacturerPricingWarning) {
      priceBreakdown = {
        ...priceBreakdown,
        price: null,
        pricingMethod: "none",
        blockReason: `manufacturer_restriction:${manufacturerPricingWarning.id}`,
      };
    }
    const pricingSnapshot = legacyPricingSnapshot(lineItem, currentDesign, opts, priceBreakdown);
    const basePrice = priceBreakdown.price;
    if (basePrice === null) return;

    const selectedSurcharges = resolveLegacySurchargeQuantities(dedupeQuoteSurcharges([
      ...getAutomaticOptionSurcharges(lineItem.product_type, currentDesign, widthInches),
      ...getSelectedSurcharges(currentDesign),
    ]), currentDesign.supplier, priceBreakdown.billableSquareFeet);
    if (!hasMotorizationSurcharge(selectedSurcharges)) return;

    const surchargeTotal = calculateLegacySurchargeTotal(basePrice, selectedSurcharges);
    const sourcePrice = Math.round((basePrice + surchargeTotal) * 100) / 100;
    const discountPercent = Number(opts.discount_percent) || 0;
    const discount =
      discountPercent > 0
        ? calculateDiscountedPrice(sourcePrice, discountPercent)
        : { discountAmount: 0, unitPrice: sourcePrice };
    const customerCharges = legacyCustomerCharges(
      lineItem.product_type,
      currentDesign,
      opts,
      quantity,
    );
    const calculatedUnitPrice = discount.unitPrice + (customerCharges?.perWindowTotal ?? 0);
    const currentBasePrice = Number(opts.base_price);
    const currentSurchargeTotal = Number(opts.surcharge_total);
    const currentDiscountSourcePrice = Number(opts.discount_source_price);
    const currentDiscountAmount = Number(opts.discount_amount);
    const currentGridWidth = Number(opts.pricing_grid_width);
    const currentGridHeight = Number(opts.pricing_grid_height);
    const currentGridPrice = Number(opts.pricing_grid_price);
    const currentUnitPrice = Math.round(Number(currentDesign.unit_price || 0) * 100) / 100;
    const roundedBasePrice = Math.round(basePrice * 100) / 100;
    const discountMetadataChanged =
      discountPercent > 0 &&
      (currentDiscountSourcePrice !== sourcePrice ||
        currentDiscountAmount !== discount.discountAmount);
    const pricingMetadataChanged =
      (priceBreakdown.matchedWidth !== undefined &&
        currentGridWidth !== priceBreakdown.matchedWidth) ||
      (priceBreakdown.matchedHeight !== undefined &&
        currentGridHeight !== priceBreakdown.matchedHeight) ||
      (priceBreakdown.gridPrice !== undefined && currentGridPrice !== priceBreakdown.gridPrice) ||
      (priceBreakdown.gridKey !== undefined && opts.pricing_grid_key !== priceBreakdown.gridKey);
    const storedPricingChanged =
      currentBasePrice !== basePrice ||
      currentSurchargeTotal !== surchargeTotal ||
      discountMetadataChanged ||
      pricingMetadataChanged;
    const unitPriceMissingSurcharges = surchargeTotal > 0 && currentUnitPrice === roundedBasePrice;
    const customerChargesChanged =
      JSON.stringify(opts.customer_charges ?? null) !== JSON.stringify(customerCharges);

    if (
      !storedPricingChanged &&
      !unitPriceMissingSurcharges &&
      !customerChargesChanged &&
      currentUnitPrice === calculatedUnitPrice
    ) return;

    const recalculatedOptions = stripDerivedAutomaticPrice(stripPriceFreezeMetadata(opts));

    updateFields({
      unit_price: calculatedUnitPrice,
      options_json: {
        ...recalculatedOptions,
        customer_charges: customerCharges,
        base_price: basePrice,
        surcharge_total: surchargeTotal,
        ...(getSelectedSurcharges(currentDesign).some((item) => isOnyxAreaSurcharge(item, currentDesign.supplier))
          ? { surcharges: resolveLegacySurchargeQuantities(getSelectedSurcharges(currentDesign), currentDesign.supplier, priceBreakdown.billableSquareFeet) }
          : {}),
        pricing_method: priceBreakdown.pricingMethod,
        ...automaticPricingSnapshotOptions("priced", pricingSnapshot),
        ...(priceBreakdown.gridKey ? { pricing_grid_key: priceBreakdown.gridKey } : {}),
        ...(priceBreakdown.gridPrice !== undefined
          ? { pricing_grid_price: priceBreakdown.gridPrice }
          : {}),
        ...(priceBreakdown.matchedWidth !== undefined
          ? { pricing_grid_width: priceBreakdown.matchedWidth }
          : {}),
        ...(priceBreakdown.matchedHeight !== undefined
          ? { pricing_grid_height: priceBreakdown.matchedHeight }
          : {}),
        ...(priceBreakdown.builtInAdjustment
          ? { pricing_built_in_adjustment: priceBreakdown.builtInAdjustment }
          : {}),
        ...(discountPercent > 0
          ? {
              discount_source_price: sourcePrice,
              discount_amount: discount.discountAmount,
            }
          : {}),
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    lineItem.width_whole,
    lineItem.width_fraction,
    lineItem.height_whole,
    lineItem.height_fraction,
    lineItem.product_type,
    currentDesign?.fabric,
    currentDesign?.shade_type,
    currentDesign?.lift_system,
    currentDesign?.valance,
    currentDesign?.material,
    currentDesign?.supplier,
    currentDesign?.motor_type,
    currentDesign?.remote_type,
    currentDesign?.options_json,
    currentRetailPerSqft,
    quantity,
    isPriceLocked,
    authoritativeV2,
  ]);

  // Auto-calculate price when options or retail override change
  useEffect(() => {
    if (authoritativeV2 || normanServerPricing) return;
    if (!currentDesign) return;

    const widthInches = measurementToInches(lineItem.width_whole, lineItem.width_fraction);
    const heightInches = measurementToInches(lineItem.height_whole, lineItem.height_fraction);

    const opts = (currentDesign.options_json as Record<string, unknown>) || {};
    if (opts.manual_price_override === true) return;
    if (isPriceLocked) return;
    const pricingTrigger = consumeAutomaticPricingTrigger();
    if (!pricingTrigger) return;

    const fabricGroup = opts?.fabric_group as string | undefined;
    const romanFabricCategory = opts?.roman_fabric_category as string | undefined;
    const cellSize = opts?.cell_size as string | undefined;

    // For shutters, pass the retail price override from the store
    const shutterProgram = isShutters ? getShutterProgramName(currentDesign) : undefined;
    const retailOverride =
      isShutters && currentDesign.supplier && shutterProgram
        ? (getRetailPrice(currentDesign.supplier, shutterProgram) ?? undefined)
        : undefined;

    let priceBreakdown = getProductPriceBreakdown({
      productType: lineItem.product_type,
      width: widthInches,
      height: heightInches,
      priceGroup: getFabricPriceGroup(
        lineItem.product_type,
        currentDesign.fabric,
        fabricGroup,
        romanFabricCategory
      ),
      productLine: opts?.product_line as string | undefined,
      fabricGroup,
      shadeType: currentDesign.shade_type || undefined,
      liftSystem: currentDesign.lift_system || undefined,
      program: shutterProgram || currentDesign.material || undefined,
      catalogProductId: stringOption(opts, "catalog_product_id") || stringOption(opts, "quote_lab_product_id") || undefined,
      catalogProgramId:
        stringOption(opts, "catalog_program_id") ||
        (opts?.[PRODUCT_COLOR_PROGRAM_DETAIL] as string | undefined),
      supplier: currentDesign.supplier || undefined,
      retailPriceOverride: retailOverride,
      frameType: opts?.frame_type as string | undefined,
      frameSides: opts?.frame_sides as string | number | undefined,
      mountType:
        (opts?.onyx_mount as string | undefined) ||
        currentDesign.mount_type ||
        undefined,
      measurementBasis: opts?.size_type as string | undefined,
      cellSize, // Pass cell size for honeycomb routing
      slatSize: opts?.slat_size as string | undefined,
      fabric: currentDesign.fabric || undefined,
      fabricCollection: stringOption(opts, PRODUCT_COLOR_COLLECTION_DETAIL) || undefined,
      fabricColorCode: stringOption(opts, PRODUCT_COLOR_CODE_DETAIL) || undefined, // Pass fabric for all fabric-based routing
      componentWidthsInches: lotusFauxWoodComponentWidths(opts),
    });
    const manufacturerPricingWarning = manufacturerSpecWarnings[0];
    if (manufacturerPricingWarning) {
      priceBreakdown = {
        ...priceBreakdown,
        price: null,
        pricingMethod: "none",
        blockReason: `manufacturer_restriction:${manufacturerPricingWarning.id}`,
      };
    }
    const pricingSnapshot = legacyPricingSnapshot(lineItem, currentDesign, opts, priceBreakdown);
    const basePrice = priceBreakdown.price;

    if (basePrice !== null) {
      const selectedSurcharges = resolveLegacySurchargeQuantities(dedupeQuoteSurcharges([
        ...getAutomaticOptionSurcharges(lineItem.product_type, currentDesign, widthInches),
        ...getSelectedSurcharges(currentDesign),
      ]), currentDesign.supplier, priceBreakdown.billableSquareFeet);
      const surchargeTotal = calculateLegacySurchargeTotal(basePrice, selectedSurcharges);
      const sourcePrice = Math.round((basePrice + surchargeTotal) * 100) / 100;
      const discountPercent = Number(opts.discount_percent) || 0;
      const discount =
        discountPercent > 0
          ? calculateDiscountedPrice(sourcePrice, discountPercent)
          : { discountAmount: 0, unitPrice: sourcePrice };
      const customerCharges = legacyCustomerCharges(
        lineItem.product_type,
        currentDesign,
        opts,
        quantity,
      );
      const calculatedPrice = discount.unitPrice + (customerCharges?.perWindowTotal ?? 0);
      const customerChargesChanged =
        JSON.stringify(opts.customer_charges ?? null) !== JSON.stringify(customerCharges);
      const currentBasePrice = Number(opts.base_price);
      const currentSurchargeTotal = Number(opts.surcharge_total);
      const currentDiscountSourcePrice = Number(opts.discount_source_price);
      const currentDiscountAmount = Number(opts.discount_amount);
      const currentGridWidth = Number(opts.pricing_grid_width);
      const currentGridHeight = Number(opts.pricing_grid_height);
      const currentGridPrice = Number(opts.pricing_grid_price);
      const discountMetadataChanged =
        discountPercent > 0 &&
        (currentDiscountSourcePrice !== sourcePrice ||
          currentDiscountAmount !== discount.discountAmount);
      const pricingMetadataChanged =
        (priceBreakdown.matchedWidth !== undefined &&
          currentGridWidth !== priceBreakdown.matchedWidth) ||
        (priceBreakdown.matchedHeight !== undefined &&
          currentGridHeight !== priceBreakdown.matchedHeight) ||
        (priceBreakdown.gridPrice !== undefined && currentGridPrice !== priceBreakdown.gridPrice) ||
        (priceBreakdown.gridKey !== undefined && opts.pricing_grid_key !== priceBreakdown.gridKey);
      const cleanPricingOptions = stripDerivedAutomaticPrice(opts);

      if (
        currentDesign.unit_price !== calculatedPrice ||
        currentBasePrice !== basePrice ||
        currentSurchargeTotal !== surchargeTotal ||
        discountMetadataChanged ||
        pricingMetadataChanged ||
        customerChargesChanged
      ) {
        updateFields({
          unit_price: calculatedPrice,
          options_json: {
            ...cleanPricingOptions,
            pricing_block_reason: null,
            customer_charges: customerCharges,
            base_price: basePrice,
            surcharge_total: surchargeTotal,
            ...(getSelectedSurcharges(currentDesign).some((item) => isOnyxAreaSurcharge(item, currentDesign.supplier))
              ? { surcharges: resolveLegacySurchargeQuantities(getSelectedSurcharges(currentDesign), currentDesign.supplier, priceBreakdown.billableSquareFeet) }
              : {}),
            pricing_method: priceBreakdown.pricingMethod,
            ...automaticPricingSnapshotOptions("priced", pricingSnapshot),
            ...(priceBreakdown.gridKey ? { pricing_grid_key: priceBreakdown.gridKey } : {}),
            ...(priceBreakdown.gridPrice !== undefined
              ? { pricing_grid_price: priceBreakdown.gridPrice }
              : {}),
            ...(priceBreakdown.matchedWidth !== undefined
              ? { pricing_grid_width: priceBreakdown.matchedWidth }
              : {}),
            ...(priceBreakdown.matchedHeight !== undefined
              ? { pricing_grid_height: priceBreakdown.matchedHeight }
              : {}),
            ...(priceBreakdown.builtInAdjustment
              ? { pricing_built_in_adjustment: priceBreakdown.builtInAdjustment }
              : {}),
            ...(discountPercent > 0
              ? {
                  discount_source_price: sourcePrice,
                  discount_amount: discount.discountAmount,
                }
              : {}),
          },
        });
      }
    } else if (pricingTrigger) {
      const pricingBlockReason = priceBreakdown.blockReason || "incomplete_pricing_configuration";
      updateFields({
        unit_price: 0,
        options_json: clearDerivedAutomaticPrice(
          opts,
          priceBreakdown.pricingMethod,
          pricingBlockReason,
          pricingSnapshot,
        ),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    lineItem.width_whole,
    lineItem.width_fraction,
    lineItem.height_whole,
    lineItem.height_fraction,
    lineItem.product_type,
    currentDesign?.fabric,
    currentDesign?.shade_type,
    currentDesign?.lift_system,
    currentDesign?.valance,
    currentDesign?.material,
    currentDesign?.supplier,
    currentDesign?.motor_type,
    currentDesign?.remote_type,
    currentDesign?.options_json,
    currentRetailPerSqft,
    quantity,
    isPriceLocked,
    authoritativeV2,
  ]);

  const lotusMeasurementAxis = lotusVerticalMeasurementAxis(currentOptions);
  const hasMeasurements = lotusMeasurementAxis === "width" ? lineItem.width_whole > 0 : lotusMeasurementAxis === "height" ? lineItem.height_whole > 0 : lineItem.width_whole > 0 || lineItem.height_whole > 0;
  const displayedDimensions = lotusMeasurementAxis
    ? `${lotusMeasurementAxis === "width" ? "Headrail width" : "Vane length"}: ${lineItem[`${lotusMeasurementAxis}_whole`]}${lineItem[`${lotusMeasurementAxis}_fraction`] !== "0" ? " " + lineItem[`${lotusMeasurementAxis}_fraction`] : ""}″`
    : formatDimensions(lineItem);

  return (
    <QuoteBuilderCatalogProductsContext.Provider value={catalogProducts ?? null}>
    <MobileDesignCardContext.Provider value={mobilePresentation}><MobileQuoteProductTypeContext.Provider value={lineItem.product_type}><MobileQuotePolicyContext.Provider value={{manufacturer:designs[0]?.supplier,productId:String(designs[0]?.options_json?.catalog_product_id??""),control:designs[0]?.lift_system??undefined}}>
    <Card
      data-quote-line-id={lineItem.id}
      data-line-number={lineNumber}
      className={cn(
        "quote-line-card overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white text-foreground shadow-[0_24px_70px_rgba(15,35,70,0.10)] transition-all",
        authoritativeV2 && "quote-line-card--details",
        isCopyTarget && "ring-2 ring-blue-300/30",
        isSelectedTarget && "ring-2 ring-blue-400 bg-blue-50"
      )}
    >
      <CardHeader className="quote-line-card-header border-b border-slate-200/70 bg-gradient-to-br from-white via-slate-50 to-[#f3f3f0] px-4 py-3">
        <div className="quote-line-card-header-row">
          <div className="quote-line-card-title-wrap">
            {isCopyTarget && (
              <Checkbox
                aria-label={`Copy design to ${lineItem.room_name}`}
                checked={isSelectedTarget}
                onCheckedChange={onToggleCopyTarget}
              />
            )}
            <div className="quote-line-card-title-cluster">
              {displayedLineNumber && (
                <span
                  className="quote-line-card-number"
                  title={quantity > 1 ? `Lines ${displayedLineNumber}` : `Line ${displayedLineNumber}`}
                >
                  {displayedLineNumber}
                </span>
              )}
              {isEditingRoomName ? (
                <input
                  aria-label="Edit room name"
                  autoFocus
                  className="quote-line-card-room quote-line-card-room-input"
                  value={roomNameDraft}
                  onBlur={commitRoomNameEdit}
                  onChange={(event) => setRoomNameDraft(event.target.value)}
                  onKeyDown={handleRoomNameKeyDown}
                />
              ) : (
                <button
                  type="button"
                  className="quote-line-card-room quote-line-card-room-button"
                  title="Edit room name"
                  onClick={startRoomNameEdit}
                >
                  {lineItem.room_name}
                </button>
              )}
              <ProductTypeSwitcher
                productType={lineItem.product_type}
                onChangeProductType={onChangeProductType}
              />
              {manufacturerOptionsRoute.productId === "lotus_dealer_listed_parts" ? (
                <span className="quote-line-card-size">By item / quantity</span>
              ) : authoritativeV2 && isRollerValance(manufacturerOptionsRoute.productId ?? "") ? <span className="quote-line-card-size-value">{rollerValanceUnitLabel(currentOptions[ROLLER_VALANCE_KEY])}</span> : authoritativeV2 && isNormanValanceOnly(manufacturerOptionsRoute.productId ?? "") ? <span className="quote-line-card-size-value">{valanceOnlyUnitLabel(currentOptions[VALANCE_ONLY_KEY])}</span> : (authoritativeV2 || normanServerPricing) && manufacturerOptionsRoute.productId === SMARTDRAPE_REPLACEMENT ? <span className="quote-line-card-size-value">{replacementUnitLabel(currentOptions[SMARTDRAPE_REPLACEMENT_RECORD])}</span> : (authoritativeV2 || normanServerPricing) && isRomanAncillary(manufacturerOptionsRoute.productId ?? "") ? <span className="quote-line-card-size-value">{romanAncillaryUnitLabel(manufacturerOptionsRoute.productId!, currentOptions[ROMAN_ANCILLARY_RECORD])}</span> : hasMeasurements ? (
                <button
                  onClick={onOpenMeasurement}
                  className="quote-line-card-size"
                  title="Click to update measurements"
                >
                  <span className="quote-line-card-size-divider" aria-hidden="true">
                    -
                  </span>
                  <span className="quote-line-card-size-value">{displayedDimensions}</span>
                </button>
              ) : (
                <button
                  onClick={onOpenMeasurement}
                  className="quote-line-card-add-size"
                  title="Add measurements"
                >
                  <Ruler className="h-3 w-3" />
                  Add Size
                </button>
              )}
              {authoritativeV2 ? (
                <ManufacturerCatalogStampChooser
                  design={currentDesign}
                  manufacturerStamp={manufacturerStamp}
                  onUpdateFields={updateFields}
                  productType={lineItem.product_type}
                />
              ) : (
                manufacturerStamp && (
                  <span
                    aria-label={`Manufacturer: ${manufacturerStamp.label}`}
                    className={cn(
                      "quote-line-manufacturer-stamp",
                      `quote-line-manufacturer-stamp--${manufacturerStamp.tone}`,
                    )}
                    data-manufacturer={manufacturerStamp.label}
                    data-testid="manufacturer-stamp"
                    title={`Manufacturer: ${manufacturerStamp.label}`}
                  >
                    <span className="quote-line-manufacturer-stamp-caption">MFR</span>
                    <span className="quote-line-manufacturer-stamp-name">
                      {manufacturerStamp.label}
                    </span>
                  </span>
                )
              )}
            </div>
          </div>
          <div className="quote-line-card-summary">
            <QuoteLinePriceReadout key={`${lineItem.id}-${activeVariant}`}
                unitPrice={displayedUnitPrice} lineTotal={displayedLineTotal}
                issue={authoritativeV2 || normanServerPricing ? authoritativePriceError :
                  !isPriceLocked && currentOptions.manual_price_override !== true && legacyPricingBlockReason
                    ? pricingBlockReasonMessage(legacyPricingBlockReason) : null}
                roomName={lineItem.room_name}
                manualPrice={currentOptions.manual_price_override === true ? manualMerchandisePriceForDisplay(currentDesign, displayedUnitPrice) : null}
                onSave={(price) => onSaveLinePrice(activeVariant, price)}
                notPriced={authoritativeV2 && !currentDesign}
                leadingContent={<>
                  {/* Sqft + editable $/sqft for shutters */}
            {!mobilePresentation && isShutters && sqft !== null && currentRetailPerSqft !== null && (
              <div className="flex flex-col items-end mr-2 text-xs text-muted-foreground leading-tight">
                <ShutterBillableAreaLabel
                  actualSquareFeet={rawSqft}
                  billableSquareFeet={shutterFramePricing && !shutterFramePricing.supported ? null : sqft}
                />
                {shutterFramePricing?.supported &&
                  Boolean(shutterFramePricing.widthAdditionInches ||
                    shutterFramePricing.heightAdditionInches) && (
                    <span
                      className="text-[10px]"
                      title={`Measured ${widthIn.toFixed(3)} × ${heightIn.toFixed(3)} inches; frame pricing addition ${shutterFramePricing.widthAdditionInches} × ${shutterFramePricing.heightAdditionInches} inches`}
                    >
                      pricing {pricingWidthIn.toFixed(3)} × {pricingHeightIn.toFixed(3)} in
                    </span>
                  )}
                {editingRetail && !authoritativeV2 ? (
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-[10px]">$</span>
                    <input
                      type="number"
                      step="0.50"
                      min="0.01"
                      className="w-16 h-5 px-1 text-xs border rounded text-foreground bg-white text-right"
                      value={retailInput}
                      autoFocus
                      onChange={(e) => setRetailInput(e.target.value)}
                      onBlur={() => {
                        const val = parseFloat(retailInput);
                        if (
                          !isNaN(val) &&
                          val > 0 &&
                          currentDesign?.supplier &&
                          currentDesign?.material
                        ) {
                          setRetailPrice(currentDesign.supplier, currentDesign.material, val);
                        }
                        setEditingRetail(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          (e.target as HTMLInputElement).blur();
                        } else if (e.key === "Escape") {
                          setEditingRetail(false);
                        }
                      }}
                    />
                    <span className="text-[10px]">/ft²</span>
                  </div>
                ) : authoritativeV2 ? (
                  <span className="font-medium" title="Authoritative catalog retail rate">
                    ${currentRetailPerSqft.toFixed(2)}/ft²
                  </span>
                ) : (
                  <button
                    className="hover:text-primary transition-colors cursor-pointer font-medium"
                    onClick={() => {
                      setRetailInput(currentRetailPerSqft.toFixed(2));
                      setEditingRetail(true);
                    }}
                    title="Click to edit retail $/sqft"
                  >
                    ${currentRetailPerSqft.toFixed(2)}/ft²
                  </button>
                )}
              </div>
            )}
                </>}
                controls={<>
              {!mobilePresentation && !authoritativeV2 && !normanServerPricing && isPriceLocked && (
                <Button type="button" variant="outline" size="sm" onClick={handleRecalculateLockedPrice}
                  className="mt-1 h-8 text-xs" title="Recalculate this locked contract line">
                  <Calculator className="mr-1 h-3.5 w-3.5" />Reprice
                </Button>
              )}
            <label className="quote-line-quantity-control" title="Line item quantity">
              <span>Qty</span>
              <input
                aria-label={`Quantity for ${lineItem.room_name}`}
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={quantityDraft}
                onBlur={commitQuantityEdit}
                onChange={(event) => setQuantityDraft(event.target.value)}
                onKeyDown={handleQuantityKeyDown}
                disabled={!onUpdateQuantity}
              />
            </label>
            {onApplyDiscount && discountPercents.length > 0 && (
              <Select
                value={hasDiscount ? String(discountPercent) : "none"}
                onValueChange={(value) => {
                  if (value === "none") {
                    handleRemoveDiscount();
                    return;
                  }
                  onApplyDiscount(Number(value) as QuoteDiscountPercent);
                }}
                disabled={isDiscountPending || !currentDesign}
              >
                <SelectTrigger
                  aria-label={`Discount for ${lineItem.room_name}`}
                  className={cn(
                    "quote-line-discount-trigger border font-bold",
                    hasDiscount
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600"
                  )}
                  title={currentDesign ? "Apply a line item discount" : "Save line item details first"}
                >
                  <SelectValue placeholder="Discount" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No discount</SelectItem>
                  {discountPercents.map((percent) => (
                    <SelectItem key={percent} value={String(percent)}>
                      {percent}% off
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
                </>}
                actions={<>
            {onCopyItem && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onCopyItem}
                title="Copy line item"
                className="h-8 w-8"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onDelete}
                title="Delete line item"
                className="h-8 w-8 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
                </>} />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {mobilePresentation && authoritativeV2 && <MobileCatalogProgramChooser design={currentDesign} onUpdateFields={updateFields} />}
        {/* Variant tabs */}
        {variants.length > 1 && (
          <Tabs value={activeVariant} onValueChange={handleVariantChange}>
            <TabsList className="bg-transparent gap-2 h-auto p-0">
              {variants.map((v) => {
                const label = isShutters && !authoritativeV2
                  ? SHUTTER_AUTO_VARIANTS.find((sv) => sv.variant === v)?.label || `Quote ${v}`
                  : `Quote ${v}`;
                return (
                  <TabsTrigger
                    key={v}
                    value={v}
                    className="text-xs px-4 py-2 rounded-lg border border-[#d6d5cf] bg-white text-black data-[state=active]:bg-[#0b0b0b] data-[state=active]:text-white data-[state=active]:border-[#1c1c1a] data-[state=active]:shadow-sm"
                  >
                    {label}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        )}

        <QuoteSelectionSketch width={measurementToInches(lineItem.width_whole,lineItem.width_fraction)}
          height={measurementToInches(lineItem.height_whole,lineItem.height_fraction)} design={currentDesign} productType={lineItem.product_type} />

        {showLabCatalogControls && !authoritativeV2 && (
          <QuoteLabCatalogControls
            productType={lineItem.product_type}
            lineItem={lineItem}
            design={currentDesign}
            onUpdateFields={updateFields}
          />
        )}

        {authoritativeV2 && manufacturerOptionsRoute.productId === "norman_shutters" && <NormanShutterPanelOptions pricingOnly={!mobilePresentation} design={currentDesign} onUpdateFields={updateFields} />}
        {authoritativeV2 && manufacturerOptionsRoute.productId === "roller" && <NormanRollerPanelOptions design={currentDesign} onUpdateFields={updateFields} />}
        {authoritativeV2 && ["roller","roman"].includes(manufacturerOptionsRoute.productId??"") && <NormanSharedAutomateHubOptions design={currentDesign} productId={manufacturerOptionsRoute.productId!} onUpdateFields={updateFields} />}
        {authoritativeV2 && manufacturerOptionsRoute.productId === "roller" && <NormanRollerCommonOptions design={currentDesign} onUpdateFields={updateFields} />}
        {authoritativeV2 && manufacturerOptionsRoute.productId === "smartfold" && <NormanSmartfoldChargingOptions design={currentDesign} quantity={lineItem.quantity} onUpdateFields={updateFields} />}

        {/* Design options based on the exact persisted manufacturer route. */}
        {manufacturerOptionsRoute.productId && isLotusObservedProduct(manufacturerOptionsRoute.productId) ? (
          <LotusObservedDesignOptions pricingOnly={!mobilePresentation} design={currentDesign} productId={manufacturerOptionsRoute.productId} onUpdateFields={updateFields} />
        ) : manufacturerOptionsRoute.status === "manual_quote" ? (
          <>
            {!mobilePresentation && <ManualQuoteOnlyBadge manufacturer={manufacturerOptionsRoute.manufacturer ?? "Manufacturer"} />}
            {hasSundanceConfiguration(manufacturerOptionsRoute.productId) && <SundanceDesignOptions quickQuote={mobilePresentation} design={currentDesign} productId={manufacturerOptionsRoute.productId!} onUpdateFields={updateFields} widthInches={widthIn} heightInches={heightIn} />}
          </>
        ) : manufacturerOptionsRoute.status === "supported" ? (
          hasSundanceConfiguration(manufacturerOptionsRoute.productId) ? (<SundanceDesignOptions quickQuote={mobilePresentation} design={currentDesign} productId={manufacturerOptionsRoute.productId!} onUpdateFields={updateFields} widthInches={widthIn} heightInches={heightIn} />) :
          manufacturerOptionsRoute.productId && isRollerValance(manufacturerOptionsRoute.productId) ? (<NormanRollerValanceOptions pricingOnly={!mobilePresentation} design={currentDesign} productId={manufacturerOptionsRoute.productId} lineOptions={sideBySideLineOptions} onUpdateFields={updateFields} />) :
          manufacturerOptionsRoute.productId && isNormanValanceOnly(manufacturerOptionsRoute.productId) ? (<NormanValanceOnlyOptions design={currentDesign} productId={manufacturerOptionsRoute.productId} onUpdateFields={updateFields} />) :
          manufacturerOptionsRoute.productId === SMARTDRAPE_REPLACEMENT ? (<NormanSmartdrapeReplacementOptions pricingOnly={!mobilePresentation} design={currentDesign} onUpdateFields={updateFields} />) :
          manufacturerOptionsRoute.productId && isRomanAncillary(manufacturerOptionsRoute.productId) ? (
            <NormanRomanAncillaryOptions design={currentDesign} productId={manufacturerOptionsRoute.productId} onUpdateFields={updateFields} />
          ) : manufacturerOptionsRoute.productId && isOnyxHeldProduct(manufacturerOptionsRoute.productId) ? (
            <OnyxHeldDesignOptions design={currentDesign} productId={manufacturerOptionsRoute.productId} widthInches={widthIn} heightInches={heightIn} quantity={quantity} onUpdateFields={updateFields} />
          ) : manufacturerOptionsRoute.productId && isNormanContractProduct(manufacturerOptionsRoute.productId) ? (
            <NormanContractDesignOptions pricingOnly={!mobilePresentation} design={currentDesign} productId={manufacturerOptionsRoute.productId} lineItem={lineItem} onUpdateFields={updateFields} />
          ) : manufacturerOptionsRoute.productId && isSanClementeProduct(manufacturerOptionsRoute.productId) ? (
            <SanClementeDesignOptions pricingOnly={!mobilePresentation} design={currentDesign} productId={manufacturerOptionsRoute.productId} lineItem={lineItem} onUpdateFields={updateFields} />
          ) : isShutters ? (
            <ShutterDesignOptions
              design={currentDesign}
              displayedUnitPrice={displayedUnitPrice}
              activeVariant={activeVariant}
              productType={lineItem.product_type}
              onUpdate={updateField}
              onUpdateFields={updateFields}
              authoritativeV2={authoritativeV2}
            />
          ) : currentDesign?.supplier?.trim().toLowerCase() === "lotus" &&
            (!authoritativeV2 || !isLotusFauxWoodProductId(String(currentOptions.catalog_product_id ?? currentOptions.quote_lab_product_id))) ? (
            <LotusDesignOptions design={currentDesign} productType={lineItem.product_type} widthInches={widthIn} heightInches={heightIn} onUpdateFields={updateFields} />
          ) : manufacturerOptionsRoute.productId &&
            POLAR_EXTERIOR_UI_PRODUCT_IDS.has(
              manufacturerOptionsRoute.productId,
            ) ? (
            <PolarExteriorDesignOptions
              design={currentDesign}
              productId={manufacturerOptionsRoute.productId}
              onUpdateFields={updateFields}
            />
          ) : manufacturerOptionsRoute.productId &&
            POLAR_INTERIOR_UI_PRODUCT_IDS.has(
              manufacturerOptionsRoute.productId,
            ) ? (
            <PolarInteriorDesignOptions
              design={currentDesign}
              productId={manufacturerOptionsRoute.productId}
              onUpdateFields={updateFields}
            />
          ) : manufacturerOptionsRoute.productId &&
            (POLAR_DRAPERY_UI_PRODUCT_IDS.has(
              manufacturerOptionsRoute.productId,
            ) ||
              POLAR_AWNING_UI_PRODUCT_IDS.has(
                manufacturerOptionsRoute.productId,
              )) ? (
            <PolarPublishedRetailOptions
              design={currentDesign}
              productId={manufacturerOptionsRoute.productId}
              widthInches={measurementToInches(
                lineItem.width_whole,
                lineItem.width_fraction,
              )}
              onUpdateFields={updateFields}
            />
          ) : (
            <ShadesAndBlindsOptions
              design={currentDesign}
              productType={lineItem.product_type}
              lineItem={lineItem}
              onUpdate={updateField}
              onUpdateFields={updateFields}
              authoritativeV2={authoritativeV2}
              sideBySideLineOptions={sideBySideLineOptions}
              onSideBySidePairChange={handleSideBySidePairChange}
              onClearSideBySidePartner={handleClearSideBySidePartner}
            />
          )
        ) : (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-sm text-amber-950"
            data-testid="manufacturer-options-route-block"
          >
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {manufacturerOptionsRoute.status === "selection_required"
                  ? "Choose a manufacturer and product"
                  : `${manufacturerOptionsRoute.manufacturer ?? "This manufacturer"} configuration is not available`}
              </span>
            </div>
            <p className="mt-1">
              {manufacturerOptionsRoute.status === "selection_required"
                ? "Select an eligible catalog route above before product options can be configured or repriced. Imported legacy values are preserved as evidence but are not treated as a current manufacturer selection."
                : "The catalog identity is retained, but this manufacturer does not yet have an authoritative product-specific configuration panel. You can enter a custom price and send the quote."}
            </p>
          </div>
        )}

        {authoritativeV2 && manufacturerOptionsRoute.productId === "roller" && (
          <NormanRollerAdditionalOptions key={currentDesign?.id} design={currentDesign} onUpdateFields={updateFields} />
        )}

        {manufacturerSpecWarnings.length > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900"
          >
            <div className="mb-1 flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Manufacturer size warning</span>
            </div>
            <ul className="space-y-1 pl-6">
              {manufacturerSpecWarnings.map((warning) => (
                <li key={warning.id} className="list-disc">
                  {warning.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {customerChargeLabels(storedCustomerCharges(currentDesign?.options_json)).map(label => (
          <div key={label} className="text-sm text-slate-700">{label}</div>
        ))}
        {!mobilePresentation && <PriceExplanation
          design={currentDesign}
          productType={lineItem.product_type}
          widthIn={widthIn}
          heightIn={heightIn}
          rawSqft={rawSqft}
          sqft={sqft}
          quantity={quantity}
          currentRetailPerSqft={currentRetailPerSqft}
        />}

        {/* Copy actions */}
        {!mobilePresentation && <div className="quote-line-action-row">
          <span className="quote-line-action-label">Copy this design to:</span>
          <Button
            variant="outline"
            size="sm"
            onClick={onCopyAll}
            className="quote-line-action-button"
          >
            <Copy className="h-3 w-3" />
            All lines
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onCopySome}
            className="quote-line-action-button"
          >
            <CopyCheck className="h-3 w-3" />
            Some
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowLineNote((value) => !value)}
            className="quote-line-action-button"
          >
            <FileText className="h-3 w-3" />
            Add Note
          </Button>
          {!authoritativeV2 && (
            <SurchargePicker
              showLegacyPricingSummary={!normanServerPricing}
              productType={lineItem.product_type}
              design={currentDesign}
              width={widthIn}
              billableSquareFeet={!isPriceLocked && currentOptions.manual_price_override !== true ? sqft : undefined}
              onUpdate={updateField}
            />
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onStack}
            className="quote-line-action-button quote-line-action-button--stack"
          >
            <Archive className="h-3 w-3" />
            Stack
          </Button>
        </div>}
        {showLineNote && (
          <DeferredTextInput
            value={currentDesign?.notes || ""}
            onCommit={(value) => updateField("notes", value)}
            placeholder="Add a note for the contract..."
            className="h-8 text-sm"
            autoFocus
          />
        )}
        <div className="flex justify-end">
          <TemporaryShadeOption selected={currentOptions.temporary_shade === true} onChange={selected => updateField("options_json", { ...currentOptions, temporary_shade: selected })} />
        </div>
      </CardContent>
    </Card>
    </MobileQuotePolicyContext.Provider></MobileQuoteProductTypeContext.Provider></MobileDesignCardContext.Provider>
    </QuoteBuilderCatalogProductsContext.Provider>
  );
}

/** A program change clears incompatible options, while retaining a hand-set line price. */
export function buildMobileCatalogProgramPatch(design: SalesQuoteDesign, product: QuoteLabCatalogProduct, programId: string): Partial<SalesQuoteDesign> | null {
  const options = (design.options_json as Record<string, unknown>) || {};
  if (options.catalog_product_id !== product.id || !usableCatalogPrograms(product).some(program => program.id === programId)) return null;
  if (options.catalog_program_id === programId) return null;
  const patch = buildCatalogSelectionPatch(options, product, programId, false);
  // These choices describe the dimensions already entered in the mobile sequence.
  if (product.productType === 'Shutters' && ONYX_SIZE_TYPES.some(value => value === options.size_type)) {
    patch.options_json = { ...patch.options_json, size_type: options.size_type };
  } else if (product.productType !== 'Shutters' && ['Inside Mount', 'Outside Mount'].includes(String(design.mount_type))) {
    patch.mount_type = design.mount_type;
  }
  if (options.manual_price_override === true) {
    patch.unit_price = design.unit_price;
    patch.options_json = { ...patch.options_json, manual_price_override: true,
      ...(options.manual_merchandise_unit_price !== undefined ? { manual_merchandise_unit_price: options.manual_merchandise_unit_price } : {}) };
  }
  return patch;
}

function MobileCatalogProgramChooser({ design, onUpdateFields }: { design: SalesQuoteDesign | undefined; onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void }) {
  const products = useContext(QuoteBuilderCatalogProductsContext);
  const product = products?.find(product => product.id === design?.options_json?.catalog_product_id);
  const programs = product ? usableCatalogPrograms(product) : [];
  if (!design || !product || programs.length < 2) return null;
  const programId = String(design.options_json.catalog_program_id || '');
  return <label className="quote-mobile-program block space-y-2 text-sm font-bold">Supplier program
    <select aria-label="Supplier program" className="block min-h-12 w-full rounded-lg border p-3" value={programs.some(program => program.id === programId) ? programId : ''} onChange={event => {
      const patch = buildMobileCatalogProgramPatch(design, product, event.target.value);
      if (patch) onUpdateFields(patch);
    }}><option value="">Choose the exact supplier program</option>{programs.map(program => <option key={program.id} value={program.id}>{program.name}</option>)}</select>
    <span className="block text-xs font-normal">Choose the exact supplier program to show its configuration options.</span>
  </label>;
}

export function ManufacturerCatalogStampChooser({
  productType,
  design,
  manufacturerStamp,
  onUpdateFields,
  catalogProducts,
}: {
  productType: string;
  design: SalesQuoteDesign | undefined;
  manufacturerStamp: ReturnType<typeof resolveManufacturerStamp>;
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void;
  catalogProducts?: QuoteLabCatalogProduct[];
}) {
  const injectedCatalogProducts = useContext(QuoteBuilderCatalogProductsContext);
  const effectiveCatalogProducts = catalogProducts ?? injectedCatalogProducts;
  const [products, setProducts] = useState<QuoteLabCatalogProduct[]>(
    () => [...(effectiveCatalogProducts ?? [])],
  );
  const options =
    (design?.options_json as Record<string, unknown> | undefined) || {};

  useEffect(() => {
    if (effectiveCatalogProducts) {
      setProducts([...effectiveCatalogProducts]);
      return;
    }
    let active = true;
    loadQuoteBuilderCatalog()
      .then((payload: QuoteBuilderCatalogResponse) => {
        if (active) setProducts(payload.products);
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    return () => {
      active = false;
    };
  }, [effectiveCatalogProducts]);

  const availableProducts = useMemo(
    () => usableCatalogProductsForLine(products, productType),
    [productType, products],
  );
  const productId =
    stringOption(options, "catalog_product_id") ||
    stringOption(options, "quote_lab_product_id") ||
    "";
  const selectedProduct = availableProducts.find(
    (product) => product.id === productId,
  );
  const availablePrograms = selectedProduct
    ? usableCatalogPrograms(selectedProduct)
    : [];
  // Fabric selections already determine the Norman grid. Do not offer the
  // product-resetting program picker after that route has been selected.
  const programId =
    stringOption(options, "catalog_program_id") ||
    stringOption(options, "quote_lab_program_id") ||
    (selectedProduct?.manufacturer?.trim().toLowerCase() === "norman"
      ? stringOption(options, PRODUCT_COLOR_PROGRAM_DETAIL)
      : null) ||
    "";
  const selectedProgram = availablePrograms.find(
    (program) => program.id === programId,
  );
  const selectedManufacturer = selectedProduct?.manufacturer?.trim() || "";
  const showProgramChooser =
    Boolean(selectedProduct) &&
    availablePrograms.length > 1 &&
    (!selectedProgram || selectedManufacturer.toLowerCase() !== "norman");
  const catalogManufacturerStamp = manufacturerStampFromLabel(
    selectedProduct?.manufacturer,
  );
  const displayStamp =
    manufacturerStamp ?? catalogManufacturerStamp ?? {
      label: "Choose",
      tone: "generic" as const,
    };
  const displayManufacturer =
    manufacturerStamp?.label ?? catalogManufacturerStamp?.label;
  // A fresh design has no manufacturer stamp yet. Keep the chooser in the
  // exact header position anyway so selecting the catalog identity can create
  // the first persisted design instead of requiring that identity up front.
  const showProductChooser =
    !selectedProduct || availableProducts.length > 1;
  const selectedProductLabel = selectedProduct
    ? selectedProduct.system ?? selectedProduct.name
    : null;

  const stamp = (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-label={`Manufacturer: ${displayStamp.label}`}
        className={cn(
          "quote-line-manufacturer-stamp",
          `quote-line-manufacturer-stamp--${displayStamp.tone}`,
        )}
        data-manufacturer={displayManufacturer}
        data-testid="manufacturer-stamp"
        title={`Manufacturer: ${displayStamp.label}`}
      >
        <span className="quote-line-manufacturer-stamp-caption">MFR</span>
        <span className="quote-line-manufacturer-stamp-name">
          {displayStamp.label}
        </span>
      </span>
      {selectedProductLabel && (
        <span
          className="max-w-[240px] truncate rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 shadow-sm"
          data-testid="catalog-product-stamp"
          title={selectedProductLabel}
        >
          {selectedProductLabel}
        </span>
      )}
    </span>
  );

  if (!showProductChooser) return stamp;

  return (
    <>
      <Select
        disabled={availableProducts.length === 0}
        value={selectedProduct?.id ?? ""}
        onValueChange={(nextProductId) => {
          const product = availableProducts.find(
            (candidate) => candidate.id === nextProductId,
          );
          if (!product) return;
          onUpdateFields(buildCatalogSelectionPatch(options, product, undefined, true));
        }}
      >
        <SelectTrigger
          aria-label={
            manufacturerStamp
              ? `Change manufacturer or product. Current manufacturer: ${manufacturerStamp.label}`
              : "Choose manufacturer or product"
          }
          className={cn(
            "quote-line-manufacturer-stamp h-8 w-auto cursor-pointer justify-start pr-2 focus:ring-2 focus:ring-offset-1",
            `quote-line-manufacturer-stamp--${displayStamp.tone}`,
          )}
          data-catalog-chooser="product"
          data-manufacturer={displayManufacturer}
          data-selection-state={selectedProduct ? "selected" : "empty"}
          data-testid="manufacturer-stamp"
          title={
            selectedProduct
              ? `Change manufacturer / product: ${selectedProduct.manufacturer ?? "Manufacturer"} - ${selectedProduct.system ?? selectedProduct.name}`
              : "Choose manufacturer / product"
          }
        >
          <span className="quote-line-manufacturer-stamp-caption">MFR</span>
          <span className="quote-line-manufacturer-stamp-name">
            {displayStamp.label}
          </span>
          {selectedProductLabel && (
            <span className="ml-1 max-w-[190px] truncate border-l border-current/25 pl-2 text-[10px] font-bold">
              {selectedProductLabel}
            </span>
          )}
        </SelectTrigger>
        <SelectContent>
          {availableProducts.map((product) => (
            <SelectItem
              key={product.id}
              data-manufacturer-product-id={product.id}
              value={product.id}
            >
              {product.manufacturer ?? "Manufacturer"} - {product.system ?? product.name}
              {product.priceBasis === "manual_required"
                ? " (manual quote required)"
                : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selectedProduct && showProgramChooser && (
        <Select
          value={selectedProgram?.id ?? ""}
          onValueChange={(nextProgramId) => {
            onUpdateFields(
              buildCatalogSelectionPatch(
                options,
                selectedProduct,
                nextProgramId,
                true,
              ),
            );
          }}
        >
          <SelectTrigger
            aria-label={`Price program for ${selectedProduct.manufacturer ?? "manufacturer"} ${selectedProduct.system ?? selectedProduct.name}`}
            aria-invalid={!selectedProgram}
            className={cn(
              "h-8 w-auto max-w-[240px] gap-1 rounded-md border bg-white px-2 text-[11px] font-bold shadow-sm",
              !selectedProgram && "border-amber-500 text-amber-900",
            )}
            data-testid="manufacturer-program-chooser"
            title="Select the exact manufacturer price program"
          >
            <SelectValue placeholder="Select price program" />
          </SelectTrigger>
          <SelectContent>
            {availablePrograms.map((program) => (
              <SelectItem
                key={program.id}
                data-manufacturer-program-id={program.id}
                value={program.id}
              >
                {program.name}
                {program.priceBasis === "manual_required"
                  ? " (manual quote required)"
                  : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </>
  );
}

function QuoteLabCatalogControls({
  productType,
  lineItem,
  design,
  onUpdateFields,
}: {
  productType: string;
  lineItem: SalesQuoteLineItem;
  design: SalesQuoteDesign | undefined;
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void;
}) {
  const injectedCatalogProducts = useContext(QuoteBuilderCatalogProductsContext);
  const [products, setProducts] = useState<QuoteLabCatalogProduct[]>(() => [...(injectedCatalogProducts ?? [])]);
  const options = (design?.options_json as Record<string, unknown> | undefined) || {};
  const productId = typeof options.quote_lab_product_id === "string" ? options.quote_lab_product_id : "";
  const programId = typeof options.quote_lab_program_id === "string" ? options.quote_lab_program_id : "";
  const selectedProduct = products.find((product) => product.id === productId);
  const selectedProgram = selectedProduct?.programs.find((program) => program.id === programId);
  const availableProducts = products.filter((product) =>
    product.productType === productType || (productType === "Roller Shades" && product.id === "roller"),
  );
  const selectedSurcharges = Array.isArray(options.surcharges)
    ? (options.surcharges as Array<{ id?: string; quantity?: number }>).filter((entry) => entry?.id)
    : [];

  useEffect(() => {
    if (injectedCatalogProducts) {
      setProducts([...injectedCatalogProducts]);
      return;
    }
    let active = true;
    loadQuoteBuilderCatalog()
      .then((payload: QuoteBuilderCatalogResponse) => { if (active) setProducts(payload.products); })
      .catch(() => { if (active) setProducts([]); });
    return () => { active = false; };
  }, [injectedCatalogProducts]);

  if (availableProducts.length === 0) return null;

  const chooseProductProgram = (nextId: string, nextProgramId?: string) => {
    const product = products.find((candidate) => candidate.id === nextId);
    if (!product || product.priceBasis === "unavailable") return;
    if (product.manufacturer?.trim().toLowerCase() === "lotus") {
      onUpdateFields(buildCatalogSelectionPatch(options, product, nextProgramId));
      return;
    }
    const program = product.programs.find((candidate) => candidate.id === nextProgramId) ?? product.programs[0];
    onUpdateFields({
      supplier: product.manufacturer,
      material: program?.name ?? product.system ?? product.name,
      fabric: null,
      motor_type: null,
      remote_type: null,
      options_json: buildLegacyQuoteLabCatalogSelectionOptions(
        options,
        product,
        program?.id ?? null,
      ),
    });
  };

  const chooseProduct = (nextId: string) => chooseProductProgram(nextId);

  const addSurcharge = (id: string) => {
    if (!id || selectedSurcharges.some((entry) => entry.id === id)) return;
    onUpdateFields({ options_json: { ...options, surcharges: [...selectedSurcharges, { id, quantity: 1 }] } });
  };

  const statusText = selectedProgram?.priceBasis === "manual_required"
    ? "Manual price required; source price is missing"
    : selectedProduct?.priceBasis === "manual_required"
    ? "Manual price required by source"
    : selectedProduct?.priceBasis === "dealer_net"
      ? "Dealer-net only; customer retail undefined"
      : null;

  return (
    <div className="space-y-3 border-y border-slate-200 py-3" data-testid="quote-lab-catalog-controls">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Manufacturer / product</Label>
          <Select value={productId} onValueChange={chooseProduct}>
            <SelectTrigger aria-label="Manufacturer and product"><SelectValue placeholder="Select required">{selectedProduct ? `${selectedProduct.manufacturer ?? "Norman"} - ${selectedProduct.system ?? selectedProduct.name}` : undefined}</SelectValue></SelectTrigger>
            <SelectContent>
              {availableProducts.map((product) => (
                <SelectItem key={product.id} value={product.id} disabled={product.priceBasis === "unavailable"}>
                  {product.manufacturer ?? "Norman"} - {product.system ?? product.name}{product.priceBasis === "unavailable" ? " (unavailable)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedProduct && selectedProduct.programs.length > 1 && (
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Price program</Label>
            <Select value={programId} onValueChange={(next) => {
              const program = selectedProduct.programs.find((candidate) => candidate.id === next);
              onUpdateFields({ material: program?.name ?? null, fabric: null, options_json: { ...options, quote_lab_program_id: next, catalog_program_id: next } });
            }}>
              <SelectTrigger aria-label="Price program"><SelectValue placeholder="Select required" /></SelectTrigger>
              <SelectContent>{selectedProduct.programs.map((program) => <SelectItem key={program.id} value={program.id}>{program.name}{program.priceBasis === "manual_required" ? " (manual price required)" : ""}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        )}

        {selectedProduct && (selectedProduct.fabrics?.length ?? 0) > 0 && (
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Fabric collection</Label>
            <Select value={design?.fabric || ""} onValueChange={(fabric) => {
              const choice = selectedProduct.fabrics?.find((candidate) => candidate.name === fabric);
              onUpdateFields({ fabric, material: choice ? `Price Group ${choice.programId.replace("group_", "")}` : null, options_json: { ...options, fabric_program_id: choice?.programId ?? null, fabric_color_collection: fabric, quote_lab_program_id: choice?.programId ?? null, catalog_program_id: choice?.programId ?? null } });
            }}>
              <SelectTrigger aria-label="Fabric collection"><SelectValue placeholder="Select fabric" /></SelectTrigger>
              <SelectContent>{selectedProduct.fabrics?.map((fabric) => <SelectItem key={fabric.name} value={fabric.name}>{fabric.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        )}

        {selectedProduct && selectedProduct.surcharges.length > 0 && (
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Add accessory</Label>
            <Select value="" onValueChange={addSurcharge}>
              <SelectTrigger aria-label="Add accessory"><SelectValue placeholder="Choose accessory" /></SelectTrigger>
              <SelectContent>{selectedProduct.surcharges.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        )}

        {selectedProduct?.motorizationGroups.flatMap((group) => group.options).length ? (
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Motor / control</Label>
            <Select value={design?.motor_type || ""} onValueChange={(motor_type) => onUpdateFields({ motor_type })}>
              <SelectTrigger aria-label="Motor or control"><SelectValue placeholder="Manual / none" /></SelectTrigger>
              <SelectContent>{selectedProduct.motorizationGroups.flatMap((group) => group.options.map((item) => <SelectItem key={`${group.groupId}:${item.id}`} value={item.id}>{item.name}</SelectItem>))}</SelectContent>
            </Select>
          </div>
        ) : null}
          </div>
          {selectedSurcharges.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedSurcharges.map((entry) => {
                const item = selectedProduct?.surcharges.find((candidate) => candidate.id === entry.id);
                return <Button key={entry.id} type="button" variant="outline" size="sm" onClick={() => onUpdateFields({ options_json: { ...options, surcharges: selectedSurcharges.filter((candidate) => candidate.id !== entry.id) } })}>{item?.name ?? entry.id}<X className="ml-1 h-3 w-3" /></Button>;
              })}
            </div>
          )}
          {statusText && <div role="alert" className="text-sm font-semibold text-amber-800">{statusText}</div>}
        </div>
        {availableProducts.length > 1 && (
          <ManufacturerComparisonPanel
            productType={productType}
            products={availableProducts}
            selectedProductId={productId}
            selectedProgramId={programId}
            widthInches={measurementToInches(lineItem.width_whole, lineItem.width_fraction)}
            heightInches={measurementToInches(lineItem.height_whole, lineItem.height_fraction)}
            quantity={lineItem.quantity}
            onChoose={chooseProductProgram}
          />
        )}
      </div>
    </div>
  );
}

function comparisonRange(
  programs: ManufacturerComparisonProgram[],
  field: "customerRetail" | "dealerCost",
): string | null {
  const totals = programs.flatMap((program) => program[field]?.total ?? []);
  if (totals.length === 0) return null;
  const low = Math.min(...totals);
  const high = Math.max(...totals);
  const format = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD" });
  return low === high ? format(low) : `${format(low)} - ${format(high)}`;
}

function ManufacturerComparisonPanel({
  productType,
  products,
  selectedProductId,
  selectedProgramId,
  widthInches,
  heightInches,
  quantity,
  onChoose,
}: {
  productType: string;
  products: QuoteLabCatalogProduct[];
  selectedProductId: string;
  selectedProgramId: string;
  widthInches: number;
  heightInches: number;
  quantity: number;
  onChoose: (productId: string, programId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [comparison, setComparison] = useState<ManufacturerComparisonResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || widthInches <= 0 || heightInches <= 0) return;
    const controller = new AbortController();
    setComparison(null);
    setError(null);
    fetch("/api/quote-lab/manufacturer-comparison", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productType, widthInches, heightInches, quantity, selectedProductId }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Comparison unavailable");
        setComparison(payload as ManufacturerComparisonResponse);
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Comparison unavailable");
      });
    return () => controller.abort();
  }, [heightInches, open, productType, quantity, selectedProductId, widthInches]);

  const manufacturerCount = new Set(products.map((product) => product.manufacturer ?? "Norman")).size;
  if (manufacturerCount < 2) return null;

  return (
    <aside className="border-t border-slate-200 pt-3 xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0" aria-label="Manufacturer price comparison">
      <Button type="button" variant="outline" className="w-full justify-between" onClick={() => setOpen((value) => !value)}>
        <span className="flex items-center gap-2"><Scale className="h-4 w-4" />Compare manufacturers</span>
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </Button>
      {open && (
        <div className="mt-3 space-y-3" data-testid="manufacturer-comparison-panel">
          <div className="text-xs text-slate-600">
            {widthInches}&quot; x {heightInches}&quot;, qty {quantity}. Base product only; add-ons are excluded.
          </div>
          {!comparison && !error && <div className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" />Calculating catalog prices</div>}
          {error && <div role="alert" className="text-sm font-semibold text-red-700">{error}</div>}
          {comparison?.products.map((product) => {
            const retailRange = comparisonRange(product.programs, "customerRetail");
            const costRange = comparisonRange(product.programs, "dealerCost");
            return (
              <details key={product.productId} className="border-b border-slate-200 pb-3" open={product.selected}>
                <summary className="cursor-pointer list-none space-y-1">
                  <div className="flex items-center justify-between gap-2 text-sm font-bold">
                    <span>{product.manufacturer} - {product.system ?? product.productName}</span>
                    {product.selected && <span className="text-xs font-semibold text-blue-700">Current</span>}
                  </div>
                  {product.provisional && <div className="text-xs font-semibold text-amber-800">Provisional pricing source</div>}
                  {product.priceBasis === "unavailable" && <div className="text-xs font-semibold text-red-700">Unavailable from source</div>}
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    <span>Retail: <strong>{retailRange ?? "Not defined"}</strong></span>
                    <span>Dealer cost: <strong>{costRange ?? "Not available"}</strong></span>
                  </div>
                </summary>
                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {product.programs.map((program) => {
                    const isCurrent = product.productId === selectedProductId && program.programId === selectedProgramId;
                    return (
                      <div key={program.programId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-slate-100 pt-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900">{program.programName}</div>
                          {program.customerRetail && <div>Retail {program.customerRetail.total.toLocaleString("en-US", { style: "currency", currency: "USD" })}</div>}
                          {program.dealerCost && <div>Dealer cost {program.dealerCost.total.toLocaleString("en-US", { style: "currency", currency: "USD" })}</div>}
                          {program.status !== "priced" && <div className="text-amber-800">{program.message ?? "Not priced at this size"}</div>}
                          {program.status === "priced" && !program.customerRetail && <div className="text-amber-800">Customer retail undefined</div>}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title={isCurrent ? "Current quote product" : `Use ${product.manufacturer} ${program.programName}`}
                          disabled={isCurrent || program.status !== "priced"}
                          onClick={() => onChoose(product.productId, program.programId)}
                        >
                          <ArrowLeftRight className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </aside>
  );
}

// --- Shutter Design Options (restructured with pills + grid) ---

export function ShutterDesignOptions({
  design,
  displayedUnitPrice,
  activeVariant,
  productType,
  onUpdate,
  onUpdateFields,
  authoritativeV2,
}: {
  design: SalesQuoteDesign | undefined;
  displayedUnitPrice: number;
  activeVariant: string;
  productType: string;
  onUpdate: (field: string, value: unknown) => void;
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void;
  authoritativeV2: boolean;
}) {
  const mobilePresentation = useContext(MobileDesignCardContext);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [openOptionField, setOpenOptionField] = useState<string | null>(null);
  const draftDesign = useMemo(
    () => buildDraftShutterDesign(activeVariant, authoritativeV2),
    [activeVariant, authoritativeV2],
  );
  const workingDesign = design ?? draftDesign;
  const autoRoutePatchKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const currentProgram = workingDesign.supplier === "Norman" ? (workingDesign.options_json as Record<string, unknown>)?.catalog_program_id : null;
    const patch = authoritativeV2 && normanShutterProgram(currentProgram) ? null : getAutoShutterRoutePatch(activeVariant);
    if (
      !design ||
      !shouldApplyAutomaticShutterRoutePatch(authoritativeV2, design, patch)
    ) return;

    const routeKey = shutterRoutePatchStateKey(activeVariant, design, patch);

    if (autoRoutePatchKeyRef.current === routeKey) return;
    autoRoutePatchKeyRef.current = routeKey;
    applyShutterRoutePatch(patch, design, onUpdateFields);
  }, [activeVariant, authoritativeV2, design, onUpdateFields]);

  const handleUpdate = (field: string, value: unknown) => {
    const currentProgram = workingDesign.supplier === "Norman" ? (workingDesign.options_json as Record<string, unknown>)?.catalog_program_id : null;
    const patch = authoritativeV2 && normanShutterProgram(currentProgram) ? null : getAutoShutterRoutePatch(activeVariant);
    if (patch && needsShutterRoutePatch(design, patch, authoritativeV2)) {
      if (authoritativeV2) {
        onUpdateFields(
          buildAuthoritativeShutterRouteUpdate(
            patch,
            design,
            field,
            value,
          ),
        );
      } else {
        onUpdateFields(
          buildLegacyShutterRouteUpdate(patch, workingDesign, field, value),
        );
      }
      return;
    }

    if (authoritativeV2 && workingDesign.supplier === "Onyx") {
      const currentJson =
        (workingDesign.options_json as Record<string, unknown> | undefined) || {};
      if (field === "panel_config") {
        const nextJson = { ...currentJson };
        for (let index = 1; index <= 4; index += 1) {
          nextJson[`onyx_panel_${index}_width_inches`] = null;
          nextJson[`onyx_panel_${index}_height_inches`] = null;
        }
        for (let index = 1; index <= 12; index += 1) {
          nextJson[`onyx_tilt_section_${index}_inches`] = null;
        }
        nextJson.onyx_tilt_section_count = null;
        onUpdateFields({ panel_config: value as string, options_json: nextJson });
        return;
      }
      if (field === "tilt_type") {
        const nextJson: Record<string, unknown> = {
          ...currentJson,
          offset_tilt_distance_inches: null,
        };
        for (let index = 1; index <= 12; index += 1) {
          nextJson[`onyx_tilt_section_${index}_inches`] = null;
        }
        nextJson.onyx_tilt_section_count = null;
        onUpdateFields({ tilt_type: value as string, options_json: nextJson });
        return;
      }
      if (field === "json:onyx_tilt_section_count") {
        const count = Math.min(12, Math.max(0, Number(value) || 0));
        const nextJson: Record<string, unknown> = {
          ...currentJson,
          onyx_tilt_section_count: value,
        };
        for (let index = count + 1; index <= 12; index += 1) {
          nextJson[`onyx_tilt_section_${index}_inches`] = null;
        }
        onUpdateFields({ options_json: nextJson });
        return;
      }
      if (field === "json:onyx_mount") {
        onUpdateFields({
          options_json: {
            ...currentJson,
            onyx_mount: value,
            ...(value === "IM" ? {} : { opening_diagonal_difference_inches: null }),
          },
        });
        return;
      }
      if (field === "json:size_type") {
        onUpdateFields({
          options_json: {
            ...currentJson,
            size_type: value,
            ...(value === "W - Window Size" ? {} : { frame_sides: null }),
          },
        });
        return;
      }
      if (field === "json:onyx_t_post_count") {
        const count = Math.min(3, Math.max(0, Number(value) || 0));
        const nextJson: Record<string, unknown> = {
          ...currentJson,
          onyx_t_post_count: value,
        };
        for (let index = count + 1; index <= 3; index += 1) {
          nextJson[`onyx_t_post_${index}_position_inches`] = null;
        }
        onUpdateFields({ options_json: nextJson });
        return;
      }
      if (field === "json:onyx_order_type") {
        onUpdateFields({
          options_json: {
            ...currentJson,
            onyx_order_type: value,
            ...(value === "French Door"
              ? {}
              : {
                  flat_mounting_area_inches: null,
                  hardware_clearance_inches: null,
                  french_door_cutout: null,
                  french_door_cutout_type: null,
                  handle_side: null,
                  top_shape: null,
                  quarter_arch_side: null,
                  handle_center_from_bottom_inches: null,
                  lock_center_from_bottom_inches: null,
                }),
          },
        });
        return;
      }
      if (field === "json:french_door_cutout") {
        onUpdateFields({
          options_json: {
            ...currentJson,
            french_door_cutout: value,
            ...(value === "Yes"
              ? {}
              : {
                  french_door_cutout_type: null,
                  handle_side: null,
                  top_shape: null,
                  quarter_arch_side: null,
                  handle_center_from_bottom_inches: null,
                  lock_center_from_bottom_inches: null,
                }),
          },
        });
        return;
      }
      if (field === 'json:french_door_cutout_type' && /^Type [EF]\b/.test(String(value))) {
        onUpdateFields({options_json:{...currentJson,french_door_cutout_type:value,top_shape:'Rectangular',quarter_arch_side:null}});
        return;
      }
      if (field === 'json:top_shape' && value !== 'Quarter arch') {
        onUpdateFields({options_json:{...currentJson,top_shape:value,quarter_arch_side:null}});
        return;
      }
    }
    const pricingSafeWorkingDesign = {
      ...workingDesign,
      options_json: stripPriceFreezeMetadata(
        (workingDesign.options_json as Record<string, unknown> | undefined) || {},
      ),
    };
    setFieldValue(field, value, pricingSafeWorkingDesign, onUpdate);
  };

  const handleDefiningStepSelect = (step: DefiningStep, value: string) => {
    if (authoritativeV2 && step.key === "norman_program") {
      const patch = getNormanShutterRoutePatch(value);
      if (patch) applyShutterRoutePatch(patch, design, onUpdateFields);
      return;
    }
    if (step.field === "json:wood_route") {
      const patch = getWoodShutterRoutePatch(value as WoodShutterRoute);
      if (authoritativeV2) {
        applyShutterRoutePatch(patch, design, onUpdateFields);
      } else {
        onUpdateFields(buildLegacyShutterRouteUpdate(patch, workingDesign));
      }
      return;
    }

    handleUpdate(step.field, value);
  };

  const allDefiningSteps = getDefiningSteps(workingDesign, authoritativeV2);
  const definingSteps = mobilePresentation
    ? allDefiningSteps.filter((step) => !authoritativeV2 || step.key !== 'norman_program')
    : allDefiningSteps;
  const standardComplete = isStandardShutterComplete(workingDesign, authoritativeV2);
  const useOldSteps = isTrackedOrSpecialty(workingDesign);
  const optionsJson = (workingDesign.options_json as Record<string, unknown>) || {};
  const definingOptions: GridOption[] = definingSteps.map((step) => ({
    key: `define-${step.key}`,
    label: step.label,
    field: step.field,
    type: "buttons",
    options: step.options,
  }));


  const mobileMaterialOptions: GridOption[] = mobilePresentation && !authoritativeV2 && ["Norman", "Onyx"].includes(workingDesign.supplier || "")
    ? [{
        key: "mobile-shutter-material",
        label: "Material",
        field: "json:material_type",
        type: "buttons",
        options: workingDesign.supplier === "Norman" ? ["Wood", "Composite"] : ["Wood", "Poly"],
      }]
    : [];
  const gridOptions = standardComplete && !useOldSteps
    ? mobilePresentation ? getStandardShutterGridOptions(workingDesign, authoritativeV2) : quotePricingInputs(getStandardShutterGridOptions(workingDesign, authoritativeV2))
    : [];
  // Keep split tilt in its own persistent control, including after selection.
  const splitTiltOption = gridOptions.find((option) => option.field === "json:split_tilt");
  const slotOptions = standardComplete && !useOldSteps ? [...mobileMaterialOptions, ...definingOptions, ...gridOptions.filter((option) => option !== splitTiltOption)] : [...mobileMaterialOptions, ...definingOptions];
  const optionRows = partitionOptionSlots(slotOptions, [
    ...mobileMaterialOptions.map((option) => option.field),
    ...definingOptions.map((option) => option.field),
    ...getShutterMandatoryFields(gridOptions),
  ]);
  const confirmedOptions = getConfirmedOptionItems(workingDesign, [
    ...optionRows.mandatory,
    ...optionRows.optional,
  ]);
  const editableOptionRows = mobilePresentation
    ? optionRows
    : getEditableOptionRows(optionRows, workingDesign, openOptionField);

  const handleMobileMaterialSelect = (value: string) => {
    const patch = mobileShutterMaterialRoutePatch(workingDesign.supplier, value);
    if (!patch) return;
    if (authoritativeV2) applyShutterRoutePatch(patch, design, onUpdateFields);
    else onUpdateFields(buildLegacyShutterRouteUpdate(patch, workingDesign));
  };

  const renderOptionControl = (opt: GridOption) => {
    const value = getFieldValue(workingDesign, opt.field);

    if (opt.type === "buttons") {
      return (
        <GridButtonGroup
          label={opt.label}
          options={opt.options}
          value={value}
          hideLabel
          onChange={(v) => {
            if (mobilePresentation && opt.key === "mobile-shutter-material") {
              handleMobileMaterialSelect(v);
            } else if (definingOptions.some((option) => option.field === opt.field)) {
              const step = definingSteps.find((candidate) => candidate.field === opt.field);
              if (step) handleDefiningStepSelect(step, v);
            } else {
              handleUpdate(opt.field, v);
            }
            setOpenOptionField(null);
          }}
        />
      );
    }

    if (opt.type === "select") {
      if (mobilePresentation && opt.field === "json:color") {
        return (
          <GridButtonGroup
            label={opt.label}
            options={opt.options}
            value={value}
            hideLabel
            onChange={(v) => {
              handleUpdate(opt.field, v);
              setOpenOptionField(null);
            }}
          />
        );
      }

      return (
        <GridSelect
          label={opt.label}
          options={opt.options}
          value={value}
          hideLabel
          onChange={(v) => {
            handleUpdate(opt.field, v);
            setOpenOptionField(null);
          }}
        />
      );
    }

    if (opt.type === "text") return <GridTextInput label={opt.label} value={value} placeholder={opt.placeholder} onChange={v=>handleUpdate(opt.field,v)} />;

    if (opt.type === "number") {
      return (
        <GridNumberInput
          label={opt.label}
          value={value}
          min={opt.min}
          max={opt.max}
          step={opt.step}
          placeholder={opt.placeholder}
          unit={opt.unit}
          hideLabel
          onChange={(v) => {
            handleUpdate(opt.field, v);
            setOpenOptionField(null);
          }}
          onClear={authoritativeV2 ? () => handleUpdate(opt.field, null) : undefined}
        />
      );
    }

    return (
      <GridYesNo
        label={opt.label}
        value={value}
        hideLabel
        noFirst={opt.noFirst}
        onChange={(v) => {
          handleUpdate(opt.field, v);
          setOpenOptionField(null);
        }}
      />
    );
  };

  const renderOptionSlot = (opt: GridOption, requirement: OptionSlotRequirement) => (
    <OptionSlot
      key={opt.key}
      option={opt}
      value={getOptionSlotValue(workingDesign, opt.field)}
      requirement={requirement}
      isOpen={openOptionField === opt.field}
      onToggle={() => setOpenOptionField((field) => (field === opt.field ? null : opt.field))}
      renderSelectedDirect={mobilePresentation || opt.type === "select" || opt.type === "number" || opt.type === "text"}
    >
      {renderOptionControl(opt)}
    </OptionSlot>
  );

  const handleConfirmedOptionReset = (field: string) => {
    handleUpdate(field, null);
    setOpenOptionField(field);
  };

  return (
    <div className="space-y-3">
      {!mobilePresentation && <ConfirmedOptionStrip
        items={confirmedOptions}
        editingField={openOptionField}
        onReset={handleConfirmedOptionReset}
      />}

      {(editableOptionRows.mandatory.length > 0 || editableOptionRows.optional.length > 0) && (
        <OptionSlotRows
          mandatoryOptions={editableOptionRows.mandatory}
          optionalOptions={editableOptionRows.optional}
          renderSlot={renderOptionSlot}
        />
      )}

      {isInvisibleTiltPanelSelectionMissing(workingDesign) && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Select the panel configuration to calculate the invisible-tilt surcharge.
        </div>
      )}

      {/* For Tracked/Specialty shutters, use the old step-by-step flow */}
      {useOldSteps && <LegacyShutterSteps design={workingDesign} onUpdate={onUpdate} />}

      {splitTiltOption && (
        <fieldset aria-label="Split Tilt" data-option-requirement="required" className="rounded-lg border border-[#d9d5cc] bg-[#faf9f6] px-3 py-2.5 [&_button]:min-h-11 [&_button]:min-w-14">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#292722]"><span>Split Tilt</span> <span className="quote-option-requirement">Required</span></p>
              <p className="mt-0.5 text-[11px] text-[#6b675e]">Separate upper and lower louver control.</p>
            </div>
            <GridYesNo
              label="Split Tilt"
              value={getFieldValue(workingDesign, "json:split_tilt")}
              hideLabel
              onChange={(value) => handleUpdate("json:split_tilt", value)}
            />
          </div>
        </fieldset>
      )}

      {/* Show More section (divider rail, etc.) */}
      {standardComplete && !useOldSteps && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {mobilePresentation ? <h3 className="text-sm font-bold">Additional product and installation options</h3> : <button
              type="button"
              aria-expanded={showMoreOptions}
              onClick={() => setShowMoreOptions((value) => !value)}
              className="quote-more-options-button"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              More Options
            </button>}
          </div>

          {(mobilePresentation || showMoreOptions) && (
            <div className="quote-style-option-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-3 gap-y-2">
              {mobilePresentation ? (
                <MobileInstallOptions
                  options={INSTALL_MORE_OPTIONS.map((opt) => ({
                    field: opt.field,
                    label: MOBILE_INSTALL_LABELS[opt.field as keyof typeof MOBILE_INSTALL_LABELS],
                    value: getFieldValue(workingDesign, opt.field),
                  }))}
                  onChange={handleUpdate}
                />
              ) : (
                INSTALL_MORE_OPTIONS.map((opt) => (
                  <GridYesNo
                    key={opt.key}
                    label={opt.label}
                    value={getFieldValue(workingDesign, opt.field)}
                    onChange={(v) => handleUpdate(opt.field, v)}
                    noFirst={opt.noFirst}
                  />
                ))
              )}
              <GridYesNo
                label="Divider Rail"
                value={getFieldValue(workingDesign, "json:divider_rail")}
                onChange={(v) => handleUpdate("json:divider_rail", v)}
              />
              {(design?.options_json as Record<string, string>)?.divider_rail === "Yes" && (
                <>
                  <GridButtonGroup
                    label="Divider Rail Location"
                    options={ONYX_DIVIDER_RAIL_LOCATIONS}
                    value={getFieldValue(design, "json:divider_rail_location")}
                    onChange={(v) => handleUpdate("json:divider_rail_location", v)}
                  />
                  {(design?.options_json as Record<string, string>)?.divider_rail_location ===
                    "Custom" && (
                    <div className="quote-style-option-field space-y-1">
                      <Label className="quote-style-option-label text-[10px] font-bold uppercase tracking-[0.12em] text-[#77746d]">
                        Divider Rail Height
                      </Label>
                      <div className="flex items-center gap-1.5">
                        <DeferredTextInput
                          placeholder="Enter height"
                          className="quote-style-input h-6 min-h-0 w-24 text-[11px]"
                          value={
                            (design?.options_json as Record<string, string>)?.divider_rail_height ||
                            ""
                          }
                          onCommit={(value) => handleUpdate("json:divider_rail_height", value)}
                        />
                        <span className="text-sm font-medium">&quot;</span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}


    </div>
  );
}

// --- Legacy step-by-step for Tracked/Specialty Shutters ---

function LegacyShutterSteps({
  design,
  onUpdate,
}: {
  design: SalesQuoteDesign | undefined;
  onUpdate: (field: string, value: unknown) => void;
}) {
  const handleUpdate = (field: string, value: unknown) => {
    setFieldValue(field, value, design, onUpdate);
  };

  const shutterType = (design?.options_json as Record<string, string>)?.shutter_type;
  if (!shutterType) return null;

  if (shutterType === "Specialty Shutter") {
    const selectedShape = (design?.options_json as Record<string, string>)?.specialty_shape;
    if (selectedShape) {
      return (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleUpdate("json:specialty_shape", null)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-background text-sm font-medium hover:bg-accent transition-all cursor-pointer group"
            title="Click to change"
          >
            {(() => { const sketch = specialtyShutterSketch('Shutters', [`Specialty shape: ${selectedShape}`]); return sketch ? <span className="inline-block w-8"><SpecialtyShutterSketch sketch={sketch}/></span> : null; })()}
            <span className="text-muted-foreground">Shape:</span>
            <span className="font-semibold">{selectedShape}</span>
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <p className="text-lg text-muted-foreground font-medium italic">Specialty Shape</p>
        <SpecialtyShapeGrid
          shapes={ONYX_SPECIALTY_SHAPES}
          categories={ONYX_SPECIALTY_CATEGORIES}
          onSelect={(label) => handleUpdate("json:specialty_shape", label)}
        />
      </div>
    );
  }

  if (shutterType === "Tracked Shutter") {
    return <TrackedShutterSteps design={design} onUpdate={onUpdate} handleUpdate={handleUpdate} />;
  }

  return null;
}

function TrackedShutterSteps({
  design,
  onUpdate: _onUpdate,
  handleUpdate,
}: {
  design: SalesQuoteDesign | undefined;
  onUpdate: (field: string, value: unknown) => void;
  handleUpdate: (field: string, value: unknown) => void;
}) {
  const opts = (design?.options_json as Record<string, string>) || {};

  // Build steps list for tracked shutter
  interface TrackedStep {
    key: string;
    label: string;
    field: string;
    options: readonly string[];
  }

  const steps: TrackedStep[] = [
    { key: "track_type", label: "Track Type", field: "json:track_type", options: ONYX_TRACK_TYPES },
  ];

  if (!opts.track_type) {
    return <StepWizard step={steps[0]} onSelect={(v) => handleUpdate(steps[0].field, v)} />;
  }

  if (opts.track_type === "Bypass") {
    steps.push({
      key: "bypass_type",
      label: "Bypass Type",
      field: "json:bypass_type",
      options: ONYX_BYPASS_TYPES,
    });
    if (!opts.bypass_type) {
      return (
        <div className="space-y-3">
          <CompletedPills steps={steps.slice(0, -1)} design={design} onClear={handleUpdate} />
          <StepWizard
            step={steps[steps.length - 1]}
            onSelect={(v) => handleUpdate(steps[steps.length - 1].field, v)}
          />
        </div>
      );
    }
  }

  steps.push({
    key: "folding_direction",
    label: "Folding Direction",
    field: "json:folding_direction",
    options: ONYX_FOLDING_DIRECTIONS,
  });
  if (!opts.folding_direction) {
    return (
      <div className="space-y-3">
        <CompletedPills steps={steps.slice(0, -1)} design={design} onClear={handleUpdate} />
        <StepWizard
          step={steps[steps.length - 1]}
          onSelect={(v) => handleUpdate(steps[steps.length - 1].field, v)}
        />
      </div>
    );
  }

  steps.push({
    key: "facia_type",
    label: "Facia Type",
    field: "json:facia_type",
    options: ONYX_FACIA_TYPES,
  });
  if (!opts.facia_type) {
    return (
      <div className="space-y-3">
        <CompletedPills steps={steps.slice(0, -1)} design={design} onClear={handleUpdate} />
        <StepWizard
          step={steps[steps.length - 1]}
          onSelect={(v) => handleUpdate(steps[steps.length - 1].field, v)}
        />
      </div>
    );
  }

  steps.push({
    key: "divider_rail",
    label: "Divider Rail",
    field: "json:divider_rail",
    options: ["Yes", "No"] as const,
  });
  if (!opts.divider_rail) {
    return (
      <div className="space-y-3">
        <CompletedPills steps={steps.slice(0, -1)} design={design} onClear={handleUpdate} />
        <StepWizard
          step={steps[steps.length - 1]}
          onSelect={(v) => handleUpdate(steps[steps.length - 1].field, v)}
        />
      </div>
    );
  }

  if (opts.divider_rail === "Yes") {
    steps.push({
      key: "divider_rail_location",
      label: "Divider Rail Location",
      field: "json:divider_rail_location",
      options: ONYX_DIVIDER_RAIL_LOCATIONS,
    });
    if (!opts.divider_rail_location) {
      return (
        <div className="space-y-3">
          <CompletedPills steps={steps.slice(0, -1)} design={design} onClear={handleUpdate} />
          <StepWizard
            step={steps[steps.length - 1]}
            onSelect={(v) => handleUpdate(steps[steps.length - 1].field, v)}
          />
        </div>
      );
    }
  }

  steps.push({
    key: "color",
    label: "Color",
    field: "json:color",
    options: ONYX_COLORS,
  });
  if (!opts.color) {
    return (
      <div className="space-y-3">
        <CompletedPills steps={steps.slice(0, -1)} design={design} onClear={handleUpdate} />
        <StepWizard
          step={steps[steps.length - 1]}
          onSelect={(v) => handleUpdate(steps[steps.length - 1].field, v)}
        />
      </div>
    );
  }

  // All tracked steps complete
  return <CompletedPills steps={steps} design={design} onClear={handleUpdate} />;
}

function CompletedPills({
  steps,
  design,
  onClear,
}: {
  steps: { key: string; label: string; field: string }[];
  design: SalesQuoteDesign | undefined;
  onClear: (field: string, value: unknown) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {steps.map((step) => {
        const value = getCompletedDisplayValue(design, step.field);
        if (!value) return null;
        return (
          <button
            key={step.key}
            onClick={() => onClear(step.field, null)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-background text-sm font-medium hover:bg-accent transition-all cursor-pointer group"
            title="Click to change"
          >
            <span className="text-muted-foreground">{step.label}:</span>
            <span className="font-semibold">{value}</span>
          </button>
        );
      })}
    </div>
  );
}

function StepWizard({
  step,
  onSelect,
}: {
  step: { label: string; options: readonly string[] };
  onSelect: (v: string) => void;
}) {
  if (!step.options) return null;
  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-700 font-semibold">{step.label}</p>
      <div className="inline-flex gap-1.5 p-1 rounded-md border border-border bg-accent/30 flex-row flex-wrap">
        {step.options.map((opt) => (
          <button
            key={opt}
            onClick={() => onSelect(opt)}
            className="quote-style-option-button rounded-md border border-border bg-background text-[11px] font-semibold text-gray-900 hover:bg-accent hover:border-primary/50 transition-all"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

// --- Shades and Blinds Design Options ---

function PolarInteriorDesignOptions({
  design,
  productId,
  onUpdateFields,
}: {
  design: SalesQuoteDesign | undefined;
  productId: string;
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void;
}) {
  const injectedCatalogProducts = useContext(QuoteBuilderCatalogProductsContext);
  const [product, setProduct] = useState<QuoteLabCatalogProduct | null>(
    () => injectedCatalogProducts?.find((candidate) => candidate.id === productId) ?? null,
  );
  const options =
    (design?.options_json as Record<string, unknown> | undefined) || {};
  const selectedSurcharges = Array.isArray(options.surcharges)
    ? options.surcharges
    : [];
  const selectedSurchargeIds = new Set(
    selectedSurcharges.flatMap((entry) =>
      entry &&
      typeof entry === "object" &&
      typeof (entry as Record<string, unknown>).id === "string"
        ? [String((entry as Record<string, unknown>).id)]
        : [],
    ),
  );
  const selectedFabric =
    (typeof options.fabric_color_collection === "string"
      ? options.fabric_color_collection
      : design?.fabric) || "";
  const orientation =
    typeof options[POLAR_INTERIOR_FABRIC_ORIENTATION_FIELD] === "string"
      ? String(options[POLAR_INTERIOR_FABRIC_ORIENTATION_FIELD])
      : "";
  const motorSelections = Array.isArray(
    options[POLAR_INTERIOR_MOTORIZATION_FIELD],
  )
    ? (options[POLAR_INTERIOR_MOTORIZATION_FIELD] as unknown[])
    : [];
  const canonicalMotorSelections = motorSelections.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const source = entry as Record<string, unknown>;
    return typeof source.groupId === "string" &&
      typeof source.optionId === "string"
      ? [{ groupId: source.groupId, optionId: source.optionId }]
      : [];
  });

  useEffect(() => {
    if (injectedCatalogProducts) {
      setProduct(injectedCatalogProducts.find((candidate) => candidate.id === productId) ?? null);
      return;
    }
    let active = true;
    loadQuoteBuilderCatalog()
      .then((payload) => {
        if (active) {
          setProduct(
            payload.products.find((candidate) => candidate.id === productId) ??
              null,
          );
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      });
    return () => {
      active = false;
    };
  }, [injectedCatalogProducts, productId]);

  const updateOptions = (
    patch: Record<string, unknown>,
    designPatch: Partial<SalesQuoteDesign> = {},
  ) => {
    onUpdateFields({
      ...designPatch,
      options_json: { ...options, ...patch },
    });
  };
  const selectFabric = (fabricName: string) => {
    const source = product?.fabrics?.find(
      (candidate) => candidate.name === fabricName,
    );
    updateOptions(
      {
        fabric_color_collection: fabricName,
        catalog_program_id: source?.programId ?? null,
        quote_lab_program_id: source?.programId ?? null,
      },
      { fabric: fabricName },
    );
  };
  const toggleSurcharge = (id: string, checked: boolean) => {
    const retained = selectedSurcharges.filter(
      (entry) =>
        !entry ||
        typeof entry !== "object" ||
        (entry as Record<string, unknown>).id !== id,
    );
    updateOptions({
      surcharges: checked ? [...retained, { id, quantity: 1 }] : retained,
    });
  };
  const selectLiftSystem = (liftSystem: string) => {
    const liftSurcharges = new Set([
      "cordless_coulisse",
      "cordless_zero_gravity",
    ]);
    const retained = selectedSurcharges.filter(
      (entry) =>
        !entry ||
        typeof entry !== "object" ||
        !liftSurcharges.has(
          String((entry as Record<string, unknown>).id ?? ""),
        ),
    );
    const required =
      liftSystem === "cordless_coulisse"
        ? "cordless_coulisse"
        : liftSystem === "cordless_zero_gravity"
          ? "cordless_zero_gravity"
          : null;
    updateOptions(
      {
        surcharges: required
          ? [...retained, { id: required, quantity: 1 }]
          : retained,
        ...(liftSystem === "motorized"
          ? {}
          : { [POLAR_INTERIOR_MOTORIZATION_FIELD]: [] }),
      },
      { lift_system: liftSystem },
    );
  };
  const motorOptions =
    product?.motorizationGroups.flatMap((group) =>
      group.options.map((option) => ({ ...option, groupId: group.groupId })),
    ) ?? [];
  const addMotorization = (value: string) => {
    const separator = value.indexOf("::");
    if (separator < 1) return;
    const next = {
      groupId: value.slice(0, separator),
      optionId: value.slice(separator + 2),
    };
    const nextOption = motorOptions.find(
      (candidate) =>
        candidate.groupId === next.groupId &&
        candidate.id === next.optionId,
    );
    const retained =
      nextOption?.role === "motor"
        ? canonicalMotorSelections.filter((selection) => {
            const selected = motorOptions.find(
              (candidate) =>
                candidate.groupId === selection.groupId &&
                candidate.id === selection.optionId,
            );
            return selected?.role !== "motor";
          })
        : canonicalMotorSelections;
    if (
      retained.some(
        (selection) =>
          selection.groupId === next.groupId &&
          selection.optionId === next.optionId,
      )
    ) {
      return;
    }
    updateOptions({
      [POLAR_INTERIOR_MOTORIZATION_FIELD]: [...retained, next],
    });
  };
  const removeMotorization = (groupId: string, optionId: string) => {
    updateOptions({
      [POLAR_INTERIOR_MOTORIZATION_FIELD]:
        canonicalMotorSelections.filter(
          (selection) =>
            selection.groupId !== groupId ||
            selection.optionId !== optionId,
        ),
    });
  };
  const selectedMotor = canonicalMotorSelections
    .map((selection) =>
      motorOptions.find(
        (candidate) =>
          candidate.groupId === selection.groupId &&
          candidate.id === selection.optionId,
      ),
    )
    .find((option) => option?.role === "motor");
  const selectedMotorTechnology = selectedMotor?.technology;
  const complexAssemblyIds = new Set([
    "coupler_manual",
    "coupler_motor_min_gap",
    "coupler_motor_adjustable",
    "duo_5_manual",
    "duo_5_motorized",
    "duo_7",
  ]);
  const selectedFabricMetadata = product?.fabricMetadata?.find(
    (fabric) => fabric.name === selectedFabric,
  );

  return (
    <div
      className="space-y-4 rounded-lg border border-slate-200 bg-white p-4"
      data-testid="polar-interior-options"
    >
      <div>
        <h4 className="text-sm font-bold text-slate-900">
          Polar Interior Roller configuration
        </h4>
        <p className="mt-1 text-xs text-slate-600">
          Fabric groups, dimensional grids, hardware, and motor/control adders
          come from the current Polar dealer book. Blank or incompatible choices
          remain blocked.
        </p>
        {product && (
          <div
            className="mt-2 rounded-md bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
            data-testid="polar-interior-source-legend"
          >
            <p className="font-semibold">
              Source: {product.source ?? "Polar dealer book"}; pages{" "}
              {product.sourcePages?.join(", ") || "20–53"}
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {product.notes?.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Published fabric style</Label>
          <Select value={selectedFabric} onValueChange={selectFabric}>
            <SelectTrigger data-testid="polar-interior-fabric">
              <SelectValue placeholder="Select an exact fabric style" />
            </SelectTrigger>
            <SelectContent>
              {product?.fabrics?.map((fabric) => (
                <SelectItem key={fabric.name} value={fabric.name}>
                  {fabric.name} — Group {fabric.programId.replace("group_", "")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedFabricMetadata && (
            <p className="text-xs text-slate-600">
              {selectedFabricMetadata.openness || "Openness not stated"}; roll{" "}
              {selectedFabricMetadata.rollWidthInches ?? "—"}&quot;; railroad{" "}
              {selectedFabricMetadata.railroadAllowed ? "permitted" : "not permitted"}.
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Fabric orientation</Label>
          <Select
            value={orientation}
            onValueChange={(value) =>
              updateOptions({
                [POLAR_INTERIOR_FABRIC_ORIENTATION_FIELD]: value,
                fabric_orientation: value,
              })
            }
          >
            <SelectTrigger data-testid="polar-interior-orientation">
              <SelectValue placeholder="Select orientation" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">Standard</SelectItem>
              <SelectItem
                value="railroaded"
                disabled={selectedFabricMetadata?.railroadAllowed === false}
              >
                Railroaded
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Color / source code</Label>
          <Input
            value={
              typeof options.fabric_color_name === "string"
                ? options.fabric_color_name
                : ""
            }
            onChange={(event) =>
              updateOptions({ fabric_color_name: event.target.value })
            }
            placeholder="Copy from the selected fabric card"
            data-testid="polar-interior-color"
          />
          <p className="text-xs text-amber-800">
            The dealer book lists fabric styles, not a color inventory. This
            field is retained for ordering but is not used to infer availability.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>Lift / control</Label>
          <Select
            value={design?.lift_system || ""}
            onValueChange={selectLiftSystem}
          >
            <SelectTrigger data-testid="polar-interior-lift-system">
              <SelectValue placeholder="Select exact lift system" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="manual_clutch">Manual clutch</SelectItem>
              <SelectItem value="cordless_coulisse">Coulisse cordless (+$125)</SelectItem>
              <SelectItem value="cordless_zero_gravity">Zero Gravity cordless (+$160)</SelectItem>
              <SelectItem value="motorized">Motorized</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Published hardware / finish adders</Label>
        <div className="grid gap-2 md:grid-cols-2">
          {product?.surcharges.map((surcharge) => {
            const complex = complexAssemblyIds.has(surcharge.id);
            const ral = surcharge.id.startsWith("ral_");
            const sourcePriced =
              surcharge.value != null ||
              surcharge.widthGraduated ||
              surcharge.heightGraduated;
            return (
              <label
                key={surcharge.id}
                className="flex items-start gap-2 rounded-md border border-slate-200 p-2 text-xs"
              >
                <Checkbox
                  checked={selectedSurchargeIds.has(surcharge.id)}
                  disabled={!sourcePriced || complex || ral}
                  onCheckedChange={(checked) =>
                    toggleSurcharge(surcharge.id, checked === true)
                  }
                />
                <span>
                  <span className="font-semibold">{surcharge.name}</span>
                  <span className="ml-1 text-slate-600">
                    {!sourcePriced
                      ? "Price unavailable — manual review"
                      : complex
                        ? "Component pricing required — manual review"
                        : ral
                          ? "Approved RAL chart evidence required — manual review"
                        : surcharge.widthGraduated || surcharge.heightGraduated
                          ? "Published size-based adder"
                          : formatMoney(surcharge.value)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {design?.lift_system === "motorized" && (
        <div className="space-y-2">
          <Label>Published motor / control / power adders</Label>
          <Select onValueChange={addMotorization}>
            <SelectTrigger data-testid="polar-interior-motorization">
              <SelectValue placeholder="Add an exact source item" />
            </SelectTrigger>
            <SelectContent>
              {motorOptions.map((option) => {
                const incompatible =
                  option.role !== "motor" &&
                  Boolean(
                    selectedMotorTechnology &&
                      option.compatibleTechnologies?.length &&
                      !option.compatibleTechnologies.includes(
                        selectedMotorTechnology,
                      ),
                  );
                return (
                  <SelectItem
                    key={`${option.groupId}:${option.id}`}
                    disabled={option.price == null || incompatible}
                    value={`${option.groupId}::${option.id}`}
                  >
                    {option.role ? `${option.role}: ` : ""}
                    {option.name} —{" "}
                    {option.price == null
                      ? "Price unavailable"
                      : formatMoney(option.price)}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          {canonicalMotorSelections.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {canonicalMotorSelections.map((selection) => {
                const selected = motorOptions.find(
                  (candidate) =>
                    candidate.groupId === selection.groupId &&
                    candidate.id === selection.optionId,
                );
                return (
                  <button
                    type="button"
                    key={`${selection.groupId}:${selection.optionId}`}
                    onClick={() =>
                      removeMotorization(
                        selection.groupId,
                        selection.optionId,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold"
                    title="Remove source item"
                  >
                    {selected?.name ?? selection.optionId}
                    <X className="h-3 w-3" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PolarPublishedRetailOptions({
  design,
  productId,
  widthInches,
  onUpdateFields,
}: {
  design: SalesQuoteDesign | undefined;
  productId: string;
  widthInches: number;
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void;
}) {
  const injectedCatalogProducts = useContext(QuoteBuilderCatalogProductsContext);
  const [product, setProduct] = useState<QuoteLabCatalogProduct | null>(
    () => injectedCatalogProducts?.find((candidate) => candidate.id === productId) ?? null,
  );
  const options =
    (design?.options_json as Record<string, unknown> | undefined) || {};
  const isDrapery = productId === "polar_drapery_track";
  const canonicalField = isDrapery
    ? POLAR_DRAPERY_MOTORIZATION_FIELD
    : POLAR_AWNING_MOTORIZATION_FIELD;
  const selectedSurcharges = Array.isArray(options.surcharges)
    ? options.surcharges
    : [];
  const selectedSurchargeIds = new Set(
    selectedSurcharges.flatMap((entry) =>
      entry &&
      typeof entry === "object" &&
      typeof (entry as Record<string, unknown>).id === "string"
        ? [String((entry as Record<string, unknown>).id)]
        : [],
    ),
  );
  const selections = Array.isArray(options[canonicalField])
    ? (options[canonicalField] as unknown[]).flatMap((entry) => {
        if (!entry || typeof entry !== "object") return [];
        const source = entry as Record<string, unknown>;
        return typeof source.groupId === "string" &&
          typeof source.optionId === "string"
          ? [{ groupId: source.groupId, optionId: source.optionId }]
          : [];
      })
    : [];

  useEffect(() => {
    if (injectedCatalogProducts) {
      setProduct(injectedCatalogProducts.find((candidate) => candidate.id === productId) ?? null);
      return;
    }
    let active = true;
    loadQuoteBuilderCatalog()
      .then((payload) => {
        if (active) {
          setProduct(
            payload.products.find((candidate) => candidate.id === productId) ??
              null,
          );
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      });
    return () => {
      active = false;
    };
  }, [injectedCatalogProducts, productId]);

  const updateOptions = (patch: Record<string, unknown>) =>
    onUpdateFields({ options_json: { ...options, ...patch } });
  const replaceSurcharge = (
    idsToRemove: ReadonlySet<string>,
    next?: { id: string; quantity: number },
  ) => {
    const retained = selectedSurcharges.filter(
      (entry) =>
        !entry ||
        typeof entry !== "object" ||
        !idsToRemove.has(String((entry as Record<string, unknown>).id ?? "")),
    );
    updateOptions({
      surcharges: next ? [...retained, next] : retained,
    });
  };
  const toggleSurcharge = (id: string, checked: boolean) => {
    replaceSurcharge(
      new Set([id]),
      checked ? { id, quantity: 1 } : undefined,
    );
  };
  const catalogOptions =
    product?.motorizationGroups.flatMap((group) =>
      group.options.map((option) => ({ ...option, groupId: group.groupId })),
    ) ?? [];
  const addComponent = (value: string) => {
    const [groupId, optionId] = value.split("::");
    const next = catalogOptions.find(
      (candidate) =>
        candidate.groupId === groupId && candidate.id === optionId,
    );
    if (!next) return;
    const retained =
      next.role === "motor"
        ? selections.filter((selection) => {
            const selected = catalogOptions.find(
              (candidate) =>
                candidate.groupId === selection.groupId &&
                candidate.id === selection.optionId,
            );
            return selected?.role !== "motor";
          })
        : selections;
    if (
      retained.some(
        (selection) =>
          selection.groupId === groupId && selection.optionId === optionId,
      )
    ) {
      return;
    }
    updateOptions({ [canonicalField]: [...retained, { groupId, optionId }] });
  };
  const removeComponent = (groupId: string, optionId: string) =>
    updateOptions({
      [canonicalField]: selections.filter(
        (selection) =>
          selection.groupId !== groupId || selection.optionId !== optionId,
      ),
    });

  const bracketIds = new Set([
    "bracket_one_touch",
    "bracket_swivel",
    "bracket_adjustable_white",
    "bracket_adjustable_bronze",
    "bracket_double_white",
    "bracket_double_bronze",
  ]);
  const awningMotorIds = new Set([
    "somfy_sunea_cmo_535",
    "somfy_sunea_cmo_550",
    "alpha_remote_cmo_50",
    "somfy_orea_550",
    "somfy_altus_510",
    "somfy_altus_535",
    "somfy_altus_550",
    "alpha_remote_cassette_50",
    "alpha_remote_50",
    "somfy_std_535",
    "somfy_std_550",
    "alpha_manual_50",
  ]);
  const requiredBracketCount =
    widthInches <= 96 ? 3 : 3 + Math.ceil((widthInches - 96) / 36);
  const selectedAwningMotor = product?.surcharges.find(
    (surcharge) =>
      awningMotorIds.has(surcharge.id) &&
      selectedSurchargeIds.has(surcharge.id),
  );
  const awningTechnology =
    selectedAwningMotor?.id.includes("sunea_cmo")
      ? "cmo"
      : selectedAwningMotor?.id.startsWith("alpha_")
        ? "alpha"
        : selectedAwningMotor?.id.includes("std_")
          ? "standard"
          : selectedAwningMotor
            ? "rts"
            : null;
  const selectedDraperyMotor = selections
    .map((selection) =>
      catalogOptions.find(
        (candidate) =>
          candidate.groupId === selection.groupId &&
          candidate.id === selection.optionId,
      ),
    )
    .find((option) => option?.role === "motor");
  const selectedTechnology = isDrapery
    ? selectedDraperyMotor?.technology ?? null
    : awningTechnology;
  const nonMotorAdders =
    product?.surcharges.filter((surcharge) => {
      if (bracketIds.has(surcharge.id) || awningMotorIds.has(surcharge.id)) {
        return false;
      }
      if (
        ["recover", "valance_recover_up_to_8", "valance_recover_over_8"].includes(
          surcharge.id,
        )
      ) {
        return false;
      }
      if (
        ["premium_fabric", "drop_valance_motor"].includes(surcharge.id) &&
        !product.surcharges.some((candidate) => candidate.id === "drop_valance")
      ) {
        return false;
      }
      return true;
    }) ?? [];

  return (
    <div
      className="space-y-4 rounded-lg border border-slate-200 bg-white p-4"
      data-testid={
        isDrapery ? "polar-drapery-options" : "polar-awning-options"
      }
    >
      <div>
        <h4 className="text-sm font-bold text-slate-900">
          {product?.name ?? "Polar published retail configuration"}
        </h4>
        <p className="mt-1 text-xs text-slate-600">
          Only exact suggested-retail grids and compatible published adders are
          selectable. Blank, NA, contact-for-price, or incompatible choices
          remain blocked.
        </p>
        {product && (
          <div
            className="mt-2 rounded-md bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
            data-testid="polar-published-retail-source-legend"
          >
            <p className="font-semibold">
              Source: {product.source}; pages{" "}
              {product.sourcePages?.join(", ") || "listed in price book"}
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {product.notes?.map((note) => <li key={note}>{note}</li>)}
            </ul>
          </div>
        )}
      </div>

      {isDrapery ? (
        <div className="space-y-1.5">
          <Label>Required bracket type</Label>
          <Select
            value={
              [...bracketIds].find((id) => selectedSurchargeIds.has(id)) || ""
            }
            onValueChange={(id) =>
              replaceSurcharge(bracketIds, {
                id,
                quantity: requiredBracketCount,
              })
            }
          >
            <SelectTrigger data-testid="polar-drapery-bracket">
              <SelectValue placeholder="Select exact bracket type" />
            </SelectTrigger>
            <SelectContent>
              {product?.surcharges
                .filter((surcharge) => bracketIds.has(surcharge.id))
                .map((surcharge) => (
                  <SelectItem key={surcharge.id} value={surcharge.id}>
                    {surcharge.name} — {formatMoney(surcharge.value)} each
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-slate-600">
            Published quantity for this width: {requiredBracketCount}.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Frame color</Label>
            <Select
              value={
                typeof options.polar_awning_frame_color === "string"
                  ? options.polar_awning_frame_color
                  : ""
              }
              onValueChange={(value) =>
                updateOptions({
                  polar_awning_frame_color: value,
                  frame_color: value,
                })
              }
            >
              <SelectTrigger data-testid="polar-awning-frame-color">
                <SelectValue placeholder="Select published frame color" />
              </SelectTrigger>
              <SelectContent>
                {["white", "sandstone", "ebony", "brown"].map((color) => (
                  <SelectItem key={color} value={color}>
                    {color[0].toUpperCase() + color.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Operation</Label>
            <Select
              value={
                typeof options.polar_awning_operation === "string"
                  ? options.polar_awning_operation
                  : ""
              }
              onValueChange={(value) => {
                const patch: Record<string, unknown> = {
                  polar_awning_operation: value,
                  operation: value,
                };
                if (value === "manual") {
                  patch.surcharges = selectedSurcharges.filter(
                    (entry) =>
                      !entry ||
                      typeof entry !== "object" ||
                      !awningMotorIds.has(
                        String((entry as Record<string, unknown>).id ?? ""),
                      ),
                  );
                  patch[POLAR_AWNING_MOTORIZATION_FIELD] = [];
                }
                updateOptions(patch);
              }}
            >
              <SelectTrigger data-testid="polar-awning-operation">
                <SelectValue placeholder="Select operation" />
              </SelectTrigger>
              <SelectContent>
                {!["polar_awning_premium_pro", "polar_awning_premium"].includes(
                  productId,
                ) && <SelectItem value="manual">Manual</SelectItem>}
                <SelectItem value="motorized">Motorized</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {options.polar_awning_operation === "motorized" && (
            <div className="space-y-1.5 md:col-span-2">
              <Label>Published compatible motor</Label>
              <Select
                value={selectedAwningMotor?.id || ""}
                onValueChange={(id) =>
                  replaceSurcharge(awningMotorIds, { id, quantity: 1 })
                }
              >
                <SelectTrigger data-testid="polar-awning-motor">
                  <SelectValue placeholder="Select exact motor" />
                </SelectTrigger>
                <SelectContent>
                  {product?.surcharges
                    .filter(
                      (surcharge) =>
                        awningMotorIds.has(surcharge.id) &&
                        surcharge.value != null,
                    )
                    .map((surcharge) => (
                      <SelectItem key={surcharge.id} value={surcharge.id}>
                        {surcharge.name} — {formatMoney(surcharge.value)}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label>Published options</Label>
        <div className="grid gap-2 md:grid-cols-2">
          {nonMotorAdders.map((surcharge) => {
            const manualOnly =
              surcharge.value == null ||
              surcharge.id === "custom_frame_color" ||
              surcharge.id.startsWith("led_arm_") ||
              surcharge.id === "led_motor_package";
            return (
              <label
                key={surcharge.id}
                className="flex items-start gap-2 rounded-md border border-slate-200 p-2 text-xs"
              >
                <Checkbox
                  checked={selectedSurchargeIds.has(surcharge.id)}
                  disabled={manualOnly}
                  onCheckedChange={(checked) =>
                    toggleSurcharge(surcharge.id, checked === true)
                  }
                />
                <span>
                  <span className="font-semibold">{surcharge.name}</span>
                  <span className="ml-1 text-slate-600">
                    {manualOnly
                      ? "Manual quoting only"
                      : surcharge.widthGraduated || surcharge.heightGraduated
                        ? "Published size-based retail"
                        : formatMoney(surcharge.value)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {(isDrapery || options.polar_awning_operation === "motorized") && (
        <div className="space-y-2">
          <Label>Published motor components / controls</Label>
          <Select onValueChange={addComponent}>
            <SelectTrigger
              data-testid={
                isDrapery
                  ? "polar-drapery-motorization"
                  : "polar-awning-controls"
              }
            >
              <SelectValue placeholder="Add exact source item" />
            </SelectTrigger>
            <SelectContent>
              {catalogOptions.map((option) => {
                const incompatible =
                  !isDrapery &&
                  Boolean(
                    selectedTechnology &&
                      option.compatibleTechnologies?.length &&
                      !option.compatibleTechnologies.includes(
                        selectedTechnology as never,
                      ),
                  );
                return (
                  <SelectItem
                    key={`${option.groupId}:${option.id}`}
                    value={`${option.groupId}::${option.id}`}
                    disabled={option.price == null || incompatible}
                  >
                    {option.role ? `${option.role}: ` : ""}
                    {option.name} —{" "}
                    {option.price == null
                      ? "Price unavailable"
                      : formatMoney(option.price)}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <div className="flex flex-wrap gap-2">
            {selections.map((selection) => {
              const selected = catalogOptions.find(
                (candidate) =>
                  candidate.groupId === selection.groupId &&
                  candidate.id === selection.optionId,
              );
              return (
                <button
                  type="button"
                  key={`${selection.groupId}:${selection.optionId}`}
                  onClick={() =>
                    removeComponent(selection.groupId, selection.optionId)
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold"
                >
                  {selected?.name ?? selection.optionId}
                  <X className="h-3 w-3" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function PolarExteriorDesignOptions({
  design,
  productId,
  onUpdateFields,
}: {
  design: SalesQuoteDesign | undefined;
  productId: string;
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void;
}) {
  const injectedCatalogProducts = useContext(QuoteBuilderCatalogProductsContext);
  const [product, setProduct] = useState<QuoteLabCatalogProduct | null>(
    () => injectedCatalogProducts?.find((candidate) => candidate.id === productId) ?? null,
  );
  const options =
    (design?.options_json as Record<string, unknown> | undefined) || {};
  const guide =
    typeof options[POLAR_EXTERIOR_GUIDE_FIELD] === "string"
      ? String(options[POLAR_EXTERIOR_GUIDE_FIELD])
      : "";
  const selectedSurcharges = Array.isArray(options.surcharges)
    ? options.surcharges
    : [];
  const selectedSurchargeIds = new Set(
    selectedSurcharges.flatMap((entry) =>
      entry &&
      typeof entry === "object" &&
      typeof (entry as Record<string, unknown>).id === "string"
        ? [String((entry as Record<string, unknown>).id)]
        : [],
    ),
  );
  const motorSelections = Array.isArray(
    options[POLAR_EXTERIOR_MOTORIZATION_FIELD],
  )
    ? (options[POLAR_EXTERIOR_MOTORIZATION_FIELD] as unknown[])
    : [];
  const canonicalMotorSelections = motorSelections.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const source = entry as Record<string, unknown>;
    return typeof source.groupId === "string" &&
      typeof source.optionId === "string"
      ? [{ groupId: source.groupId, optionId: source.optionId }]
      : [];
  });

  useEffect(() => {
    if (injectedCatalogProducts) {
      setProduct(injectedCatalogProducts.find((candidate) => candidate.id === productId) ?? null);
      return;
    }
    let active = true;
    loadQuoteBuilderCatalog()
      .then((payload) => {
        if (active) {
          setProduct(
            payload.products.find((candidate) => candidate.id === productId) ??
              null,
          );
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      });
    return () => {
      active = false;
    };
  }, [injectedCatalogProducts, productId]);

  const updateOptions = (patch: Record<string, unknown>) => {
    onUpdateFields({ options_json: { ...options, ...patch } });
  };
  const toggleSurcharge = (id: string, checked: boolean) => {
    const retained = selectedSurcharges.filter(
      (entry) =>
        !entry ||
        typeof entry !== "object" ||
        (entry as Record<string, unknown>).id !== id,
    );
    updateOptions({
      surcharges: checked ? [...retained, { id, quantity: 1 }] : retained,
    });
  };
  const addMotorization = (value: string) => {
    const separator = value.indexOf("::");
    if (separator < 1) return;
    const next = {
      groupId: value.slice(0, separator),
      optionId: value.slice(separator + 2),
    };
    if (
      canonicalMotorSelections.some(
        (entry) =>
          entry.groupId === next.groupId && entry.optionId === next.optionId,
      )
    ) {
      return;
    }
    updateOptions({
      [POLAR_EXTERIOR_MOTORIZATION_FIELD]: [
        ...canonicalMotorSelections,
        next,
      ],
    });
  };
  const removeMotorization = (groupId: string, optionId: string) => {
    updateOptions({
      [POLAR_EXTERIOR_MOTORIZATION_FIELD]:
        canonicalMotorSelections.filter(
          (entry) =>
            entry.groupId !== groupId || entry.optionId !== optionId,
        ),
    });
  };
  const motorLabel = (groupId: string, optionId: string) =>
    product?.motorizationGroups
      .find((group) => group.groupId === groupId)
      ?.options.find((option) => option.id === optionId)?.name ?? optionId;

  return (
    <div
      className="space-y-4 rounded-lg border border-slate-200 bg-white p-4"
      data-testid="polar-exterior-options"
    >
      <div>
        <h4 className="text-sm font-bold text-slate-900">
          Polar exterior configuration
        </h4>
        <p className="mt-1 text-xs text-slate-600">
          Guide hardware is included in the base grid. Vortex, U-channel,
          valance/cassette, RAL, motors, and controls use the published adders.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`polar-guide-${design?.id ?? productId}`}>
          Exterior configuration <span className="text-red-600">*</span>
        </Label>
        <Select
          value={guide}
          onValueChange={(value) =>
            updateOptions({ [POLAR_EXTERIOR_GUIDE_FIELD]: value })
          }
        >
          <SelectTrigger
            id={`polar-guide-${design?.id ?? productId}`}
            data-testid="polar-exterior-guide"
          >
            <SelectValue placeholder="Select Cable Guide, Track, or Rod" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cable_guide">Cable Guide</SelectItem>
            <SelectItem value="track">Track</SelectItem>
            <SelectItem value="rod">Rod</SelectItem>
          </SelectContent>
        </Select>
        {!guide && (
          <p className="text-xs font-semibold text-red-700">
            Required before authoritative pricing.
          </p>
        )}
        {productId === "polar_mega_exterior" && guide === "rod" && (
          <p className="text-xs font-semibold text-red-700">
            The Mega product description does not publish Rod as an available
            guide. This selection requires review and cannot be priced.
          </p>
        )}
      </div>

      {product && product.surcharges.length > 0 && (
        <div className="space-y-2">
          <Label>Published hardware and finish adders</Label>
          <div className="grid gap-2 md:grid-cols-2">
            {product.surcharges.map((surcharge) => (
              <label
                key={surcharge.id}
                className="flex items-start gap-2 rounded-md border border-slate-200 p-2 text-xs"
              >
                <Checkbox
                  checked={selectedSurchargeIds.has(surcharge.id)}
                  disabled={surcharge.value == null}
                  onCheckedChange={(checked) =>
                    toggleSurcharge(surcharge.id, checked === true)
                  }
                />
                <span>
                  <span className="font-semibold">{surcharge.name}</span>
                  <span className="ml-1 text-slate-600">
                    {surcharge.value == null
                      ? "Price unavailable - review required"
                      : formatMoney(surcharge.value)}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label>Published motor / control adders</Label>
        <Select onValueChange={addMotorization}>
          <SelectTrigger data-testid="polar-exterior-motorization">
            <SelectValue placeholder="Add a motor, remote, control, or accessory" />
          </SelectTrigger>
          <SelectContent>
            {product?.motorizationGroups.flatMap((group) =>
              group.options.map((option) => (
                <SelectItem
                  key={`${group.groupId}:${option.id}`}
                  disabled={option.price == null}
                  value={`${group.groupId}::${option.id}`}
                >
                  {option.name} -{" "}
                  {option.price == null
                    ? "Price unavailable"
                    : formatMoney(option.price)}
                </SelectItem>
              )),
            )}
          </SelectContent>
        </Select>
        {canonicalMotorSelections.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {canonicalMotorSelections.map((selection) => (
              <button
                type="button"
                key={`${selection.groupId}:${selection.optionId}`}
                onClick={() =>
                  removeMotorization(selection.groupId, selection.optionId)
                }
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold"
                title="Remove motorization item"
              >
                {motorLabel(selection.groupId, selection.optionId)}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ShadesAndBlindsOptions({
  design,
  productType,
  lineItem: _lineItem,
  onUpdate,
  onUpdateFields,
  authoritativeV2,
  sideBySideLineOptions,
  onSideBySidePairChange,
  onClearSideBySidePartner,
}: {
  design: SalesQuoteDesign | undefined;
  productType: string;
  lineItem: SalesQuoteLineItem;
  onUpdate: (field: string, value: unknown) => void;
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void;
  authoritativeV2: boolean;
  sideBySideLineOptions: readonly SideBySideLineOption[];
  onSideBySidePairChange: (
    lineId: string | null,
    position?: string | null,
  ) => void;
  onClearSideBySidePartner: () => void;
}) {
  const mobilePresentation = useContext(MobileDesignCardContext);
  const [openOptionField, setOpenOptionField] = useState<string | null>(null);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const requestedOpenOptionFieldRef = useRef<string | null | undefined>(undefined);
  const motorizationEligibility = resolveMotorizationUiEligibility(
    design,
    productType,
    (design?.options_json as Record<string, unknown> | undefined) || {},
  );

  const requestOpenOptionField = (field: string | null) => {
    requestedOpenOptionFieldRef.current = field;
  };
  const selectedCatalogProductId =
    stringOption(
      (design?.options_json as Record<string, unknown> | undefined) || {},
      "catalog_product_id",
    ) ||
    stringOption(
      (design?.options_json as Record<string, unknown> | undefined) || {},
      "quote_lab_product_id",
    );
  const lotusFauxWood =
    productType === "Faux Wood Blinds" &&
    selectedCatalogProductId === LOTUS_FAUX_WOOD_PRODUCT_ID;
  // Legacy Norman lines also use the server-side V2 pricing engine.
  const collectsV2PricingFields =
    authoritativeV2 || String(design?.supplier ?? "").trim().toLowerCase() === "norman";

  const handleUpdate = (field: string, value: unknown) => {
    requestedOpenOptionFieldRef.current = undefined;
    const currentJson = productType === "Roller Shades" && collectsV2PricingFields
      ? rollerPricingOptions(design)
      : (design?.options_json as Record<string, unknown>) || {};
    const emptyValue = value === null || value === undefined || value === "";

    if (authoritativeV2 && ((productType === "Wood Blinds" && /^json:wood_cutout_(left|right)_type$/.test(field)) || (productType === "Faux Wood Blinds" && currentJson.product_line === "Ultimate" && /^json:ultimate_cutout_(left|right)_type$/.test(field)))) {
      const key = field.slice(5);
      const prefix = key.replace(/_type$/, "");
      onUpdateFields({ options_json: {
        ...currentJson, [key]: value,
        ...(value !== "Side (Middle)" ? { [`${prefix}_bottom`]: null } : {}),
        ...(value === "None" || emptyValue ? { [`${prefix}_width`]: null, [`${prefix}_top`]: null } : {}),
        cut_out_sides: null,
      } });
      return;
    }

    if (
      authoritativeV2 &&
      field === "json:side_by_side_position" &&
      (productType === "Honeycomb Shades" || productType === "Vertical Blinds")
    ) {
      const nextPosition = typeof value === "string" ? value : null;
      const activePosition =
        nextPosition !== null &&
        nextPosition !== "Not Side-by-Side" &&
        nextPosition !== "None";
      if (!activePosition) {
        onClearSideBySidePartner();
        onUpdateFields({
          options_json: {
            ...currentJson,
            side_by_side_position: nextPosition,
            side_by_side_match_line_id: null,
            side_by_side_matches: null,
          },
        });
        return;
      }

      const pairedLineId = stringOption(
        currentJson,
        "side_by_side_match_line_id",
      );
      if (pairedLineId) {
        onSideBySidePairChange(pairedLineId, nextPosition);
      } else {
        onUpdateFields({
          options_json: {
            ...currentJson,
            side_by_side_position: nextPosition,
            side_by_side_matches: null,
          },
        });
      }
      return;
    }

    if (
      authoritativeV2 &&
      ["Roman Shades", "Mini Blinds", "Wood Blinds"].includes(productType) &&
      field === "json:side_by_side"
    ) {
      const enabled = value === "Yes" || value === true;
      if (!enabled) onClearSideBySidePartner();
      onUpdateFields({
        options_json: {
          ...currentJson,
          side_by_side: enabled ? "Yes" : "No",
          ...(!enabled
            ? {
                side_by_side_match_line_id: null,
                side_by_side_matches: null,
              }
            : { side_by_side_matches: null }),
        },
      });
      return;
    }

    if (
      productType === "Roller Shades" &&
      field === "fabric" &&
      emptyValue
    ) {
      onUpdateFields({
        fabric: null,
        ...baseProgramMaterial(clearBaseFabricOptions(currentJson)),
        options_json: clearBaseFabricOptions(withoutProductColorDetails(currentJson)),
      });
      return;
    }

    if (productType === "Roller Shades" && field === "json:roller_application") {
      const application = typeof value === "string" ? value : null;
      const nextJson: Record<string, unknown> = {
        ...currentJson,
        roller_application: application,
      };
      if (!application?.includes("Coupled")) {
        nextJson.coupling_arrangement = null;
        nextJson.coupled_shade_count = null;
      }
      if (application !== "LightGuard 360 with T-Post") {
        nextJson.lightguard_360_shade_count = null;
      }
      for (let componentIndex = 1; componentIndex <= 4; componentIndex += 1) {
        nextJson[`roller_component_width_${componentIndex}`] = null;
      }
      const isLightGuardApplication = Boolean(application?.startsWith("LightGuard 360"));
      if (isLightGuardApplication) {
        nextJson.top_treatment_class = "LightGuard 360 Housing";
        nextJson.roller_top_treatment = "LightGuard 360 Housing";
      } else if (nextJson.top_treatment_class === "LightGuard 360 Housing") {
        nextJson.top_treatment_class = null;
        nextJson.roller_top_treatment = null;
      }
      const pruned = collectsV2PricingFields
        ? pruneRollerV2UiSelection({
            application,
            couplingArrangement: stringOption(nextJson, "coupling_arrangement"),
            componentCount:
              Number(nextJson.coupled_shade_count ?? nextJson.lightguard_360_shade_count) || null,
            topTreatment: stringOption(nextJson, "top_treatment_class"),
            liftSystem: design?.lift_system,
            tubeClass: stringOption(nextJson, "tube_class"),
            powerConfiguration: stringOption(nextJson, "power_configuration"),
          })
        : null;
      const previousPower = stringOption(currentJson, "power_configuration");
      let nextMotor = design?.motor_type ?? null;
      if (pruned) {
        nextJson.tube_class = pruned.tubeClass;
        nextMotor = setRollerPowerConfiguration(nextJson, pruned.powerConfiguration);
      }
      onUpdateFields({
        shade_type: getRollerShadeTypeForApplication(application),
        ...(pruned ? { lift_system: pruned.liftSystem, motor_type: nextMotor } : {}),
        ...(pruned && previousPower !== pruned.powerConfiguration
          ? { remote_type: null }
          : {}),
        ...(isLightGuardApplication ? { valance: "No Valance" } : {}),
        options_json: nextJson,
      });
      return;
    }

    if (productType === "Roller Shades" && field === "json:coupling_arrangement") {
      const nextJson = { ...currentJson };
      for (let componentIndex = 1; componentIndex <= 4; componentIndex += 1) {
        nextJson[`roller_component_width_${componentIndex}`] = null;
      }
      const currentApplication = stringOption(currentJson, "roller_application");
      const isLightGuardTPost = currentApplication === "LightGuard 360 with T-Post";
      const nextApplication = isLightGuardTPost
        ? currentApplication
        : value === "Independently Operated"
          ? "Independently Operated Coupled Shades"
          : "Coupled Shades";
      const updatedJson: Record<string, unknown> = {
        ...nextJson,
        coupling_arrangement: value,
        roller_application: nextApplication,
      };
      const pruned = collectsV2PricingFields
        ? pruneRollerV2UiSelection({
            application: nextApplication,
            couplingArrangement: typeof value === "string" ? value : null,
            componentCount:
              Number(
                updatedJson.coupled_shade_count ??
                  updatedJson.lightguard_360_shade_count,
              ) || null,
            topTreatment: stringOption(updatedJson, "top_treatment_class"),
            liftSystem: design?.lift_system,
            tubeClass: stringOption(updatedJson, "tube_class"),
            powerConfiguration: stringOption(updatedJson, "power_configuration"),
          })
        : null;
      const previousPower = stringOption(currentJson, "power_configuration");
      let nextMotor = design?.motor_type ?? null;
      if (pruned) {
        updatedJson.tube_class = pruned.tubeClass;
        nextMotor = setRollerPowerConfiguration(updatedJson, pruned.powerConfiguration);
      }
      onUpdateFields({
        shade_type: isLightGuardTPost ? "LightGuard 360 with T-Post" : "Coupled Shades",
        ...(pruned ? { lift_system: pruned.liftSystem, motor_type: nextMotor } : {}),
        ...(pruned && previousPower !== pruned.powerConfiguration
          ? { remote_type: null }
          : {}),
        options_json: updatedJson,
      });
      return;
    }

    if (
      productType === "Roller Shades" &&
      (field === "json:coupled_shade_count" || field === "json:lightguard_360_shade_count")
    ) {
      const count = Math.min(4, Math.max(0, Number(value)));
      const nextJson: Record<string, unknown> = { ...currentJson, [field.slice(5)]: value };
      if (count !== 2) nextJson.coupling_arrangement = null;
      if (count !== 3) nextJson.roller_coupled_grouping = null;
      for (let componentIndex = count + 1; componentIndex <= 4; componentIndex += 1) {
        nextJson[`roller_component_width_${componentIndex}`] = null;
      }
      const pruned = collectsV2PricingFields
        ? pruneRollerV2UiSelection({
            application: stringOption(nextJson, "roller_application"),
            couplingArrangement: stringOption(nextJson, "coupling_arrangement"),
            componentCount: count,
            topTreatment: stringOption(nextJson, "top_treatment_class"),
            liftSystem: design?.lift_system,
            tubeClass: stringOption(nextJson, "tube_class"),
            powerConfiguration: stringOption(nextJson, "power_configuration"),
          })
        : null;
      const previousPower = stringOption(currentJson, "power_configuration");
      let nextMotor = design?.motor_type ?? null;
      if (pruned) {
        nextJson.tube_class = pruned.tubeClass;
        nextMotor = setRollerPowerConfiguration(nextJson, pruned.powerConfiguration);
      }
      onUpdateFields({
        ...(pruned ? { lift_system: pruned.liftSystem, motor_type: nextMotor } : {}),
        ...(pruned && previousPower !== pruned.powerConfiguration
          ? { remote_type: null }
          : {}),
        options_json: nextJson,
      });
      return;
    }

    if (productType === "Roller Shades" && field === "json:top_treatment_class") {
      const topTreatment = typeof value === "string" ? value : null;
      if (!collectsV2PricingFields) {
        onUpdateFields(
          buildLegacyRollerTopTreatmentUpdate(currentJson, topTreatment),
        );
        return;
      }
      const mappedValance = getRollerValanceForTopTreatment(topTreatment);
      const transition = reconcileRollerTopTreatmentSelection(
        currentJson,
        topTreatment,
        design?.lift_system,
      );
      onUpdateFields({
        ...(mappedValance
          ? { valance: mappedValance }
          : topTreatment === "LightGuard 360 Housing"
            ? { valance: null }
            : {}),
        lift_system: transition.liftSystem,
        motor_type: transition.motorType,
        ...(transition.powerChanged ? { remote_type: null } : {}),
        options_json: transition.optionsJson,
      });
      return;
    }

    if (productType === "Roller Shades" && field === "lift_system") {
      if (!collectsV2PricingFields) {
        onUpdateFields(
          buildLegacyRollerLiftSystemUpdate(currentJson, design, value),
        );
        return;
      }
      let nextJson = { ...currentJson };
      if (value !== "Continuous Cord Loop") {
        nextJson.cord_loop_release = null;
        if ("control_side" in nextJson) nextJson.control_side = null;
      }
      if (value !== "Motorized") {
        nextJson = clearMotorizationOptions(nextJson);
      } else if (nextJson.tube_class === "All Tubes") {
        nextJson.tube_class = null;
      }

      const nextLift = typeof value === "string" ? value : null;
      const pruned = pruneRollerV2UiSelection({
        application: stringOption(nextJson, "roller_application"),
        couplingArrangement: stringOption(nextJson, "coupling_arrangement"),
        componentCount:
          Number(nextJson.coupled_shade_count ?? nextJson.lightguard_360_shade_count) || null,
        topTreatment: stringOption(nextJson, "top_treatment_class"),
        liftSystem: nextLift,
        tubeClass: stringOption(nextJson, "tube_class"),
        powerConfiguration: stringOption(nextJson, "power_configuration"),
      });
      nextJson.tube_class =
        pruned.tubeClass === "All Tubes" && nextLift === "Motorized"
          ? null
          : pruned.tubeClass;
      if (
        nextLift !== "Motorized" &&
        pruned.facets?.tubeClasses.includes("All Tubes")
      ) {
        nextJson.tube_class = "All Tubes";
      }
      setRollerPowerConfiguration(nextJson, pruned.powerConfiguration);

      if (nextLift === "Motorized") {
        requestOpenOptionField("json:power_configuration");
      }

      onUpdateFields({
        lift_system: nextLift,
        motor_type:
          nextLift === "Motorized"
            ? expectedRollerMotorForPowerConfiguration(nextJson.power_configuration)
            : null,
        remote_type: null,
        options_json: nextJson,
      });
      return;
    }

    if (productType === "Roller Shades" && collectsV2PricingFields && field === "shade_type") {
      const shadeType = typeof value === "string" ? value : null;
      const nextJson: Record<string, unknown> = {
        ...currentJson,
        roller_application: getRollerApplicationForShadeType(
          shadeType,
          stringOption(currentJson, "roller_application"),
        ),
      };
      if (shadeType !== "Coupled Shades") {
        nextJson.coupling_arrangement = null;
        nextJson.coupled_shade_count = null;
        nextJson.roller_coupled_grouping = null;
      }
      if (shadeType !== "LightGuard 360 with T-Post") {
        nextJson.lightguard_360_shade_count = null;
        nextJson.roller_coupled_grouping = null;
      }
      for (let componentIndex = 1; componentIndex <= 4; componentIndex += 1) {
        nextJson[`roller_component_width_${componentIndex}`] = null;
      }
      const previousPower = stringOption(currentJson, "power_configuration");
      const pruned = pruneRollerV2UiSelection({
        application: stringOption(nextJson, "roller_application"),
        couplingArrangement: stringOption(nextJson, "coupling_arrangement"),
        componentCount:
          Number(nextJson.coupled_shade_count ?? nextJson.lightguard_360_shade_count) || null,
        topTreatment: stringOption(nextJson, "top_treatment_class"),
        liftSystem: design?.lift_system,
        tubeClass: stringOption(nextJson, "tube_class"),
        powerConfiguration: previousPower,
      });
      nextJson.tube_class = pruned.tubeClass;
      const nextMotor = setRollerPowerConfiguration(
        nextJson,
        pruned.powerConfiguration,
      );
      const powerChanged = previousPower !== pruned.powerConfiguration;
      onUpdateFields({
        shade_type: shadeType,
        lift_system: pruned.liftSystem,
        motor_type: nextMotor,
        ...(powerChanged ? { remote_type: null } : {}),
        options_json: nextJson,
      });
      return;
    }

    if (productType === "Roller Shades" && !collectsV2PricingFields && isNormanGridDesign(design) && field === "valance") {
      const valance = typeof value === "string" ? value : null;
      const topTreatment = getRollerTopTreatmentForValance(valance);
      onUpdateFields({valance, options_json: {...currentJson, valance,
        top_treatment_class: topTreatment, roller_top_treatment: topTreatment}});
      return;
    }

    if (productType === "Roller Shades" && collectsV2PricingFields && field === "valance") {
      const valance = typeof value === "string" ? value : null;
      const application = stringOption(currentJson, "roller_application");
      const topTreatment = application?.startsWith("LightGuard 360")
        ? "LightGuard 360 Housing"
        : getRollerTopTreatmentForValance(valance);
      const transition = reconcileRollerTopTreatmentSelection(
        currentJson,
        topTreatment,
        design?.lift_system,
      );
      onUpdateFields({
        valance,
        lift_system: transition.liftSystem,
        motor_type: transition.motorType,
        ...(transition.powerChanged ? { remote_type: null } : {}),
        options_json: transition.optionsJson,
      });
      return;
    }

    if (productType === "Roller Shades" && collectsV2PricingFields && field === "motor_type") {
      // The exact motor is derived from the documented operating-system row.
      // It is not an independently editable price choice in V2.
      const expectedMotor = expectedRollerMotorForPowerConfiguration(currentJson.power_configuration);
      onUpdateFields({ motor_type: expectedMotor });
      return;
    }

    if (
      productType === "Roller Shades" &&
      collectsV2PricingFields &&
      field === "json:power_configuration"
    ) {
      const powerConfiguration = typeof value === "string" ? value : null;
      const nextJson = { ...currentJson };
      const motorType = setRollerPowerConfiguration(nextJson, powerConfiguration);
      onUpdateFields({
        motor_type: motorType,
        remote_type: null,
        options_json: nextJson,
      });
      return;
    }

    if (productType === "Roller Shades" && field === "json:premium_hardware") {
      onUpdateFields({
        options_json: {
          ...currentJson,
          premium_hardware: value,
          ...(value === "Yes" ? {} : { premium_hardware_color: null }),
        },
      });
      return;
    }

    if (productType === "Mini Blinds" && authoritativeV2 && ["mount_type","json:citylights_mount_fit","json:side_mount_bracket"].includes(field)) {
      const options={...currentJson,citylights_bracket_installation:null};
      if(field==="mount_type"){Object.assign(options,{citylights_mount_fit:null,mount_depth_inches:null,citylights_shim_layers:null,side_mount_bracket:null});onUpdateFields({mount_type:value as string,options_json:options});return;}
      if(field==="json:citylights_mount_fit"){Object.assign(options,{citylights_mount_fit:value,mount_depth_inches:null,...(value==="Shallow Mounting Holes"?{side_mount_bracket:null}:{})});}
      else Object.assign(options,{side_mount_bracket:value});
      onUpdateFields({options_json:options});return;
    }
    if (productType === "Mini Blinds" && field === "json:slat_size") {
      const slatSize = typeof value === "string" ? value : null;
      if (slatSize) requestOpenOptionField("json:color");
      onUpdateFields({
        options_json: {
          ...withoutProductColorDetails(currentJson),
          slat_size: slatSize,
          citylights_wand_drop:null, citylights_mount_fit:null, mount_depth_inches:null, citylights_bracket_installation:null, control_side:null,
          color: null,
          light_control: getMiniBlindDefaultLightControl(slatSize),
          side_mount_bracket: slatSize === '2"' ? currentJson.side_mount_bracket : null,
        },
      });
      return;
    }

    // Roman Shades cascades — mirror Norman's dependency rules, but clear a
    // dependent field only when its current value becomes invalid (Norman
    // wipes style + fabric unconditionally; we keep what still fits).
    if (productType === "Roman Shades" && field === "shade_type") {
      const nextShadeType = typeof value === "string" ? value : null;
      let nextJson = { ...currentJson };
      let clearFabric = false;

      const fold = String(nextJson.fold_style || "");
      if (fold && !getRomanFoldStylesFor(nextShadeType).includes(fold)) {
        nextJson.fold_style = null;
      }
      const category = String(nextJson.roman_fabric_category || "");
      if (
        category &&
        !getRomanFabricCategoryNamesFor(String(nextJson.fold_style || ""), nextShadeType).includes(
          category
        )
      ) {
        nextJson.roman_fabric_category = null;
        clearFabric = true;
      }
      if (authoritativeV2 && nextShadeType === "Day & Night") nextJson.roman_shim_layers = "0";
      if (nextShadeType !== "Day & Night") {
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null;
        nextJson.back_hem_bar = null;
      }
      if (nextShadeType !== "Common Valance") {
        nextJson.common_valance_panel_1_width = null;
        nextJson.common_valance_panel_2_width = null;
        nextJson.common_valance_gap = null;
      }
      if (
        authoritativeV2 &&
        (nextShadeType === "Day & Night" || nextShadeType === "Common Valance") &&
        (nextJson.side_by_side === true || nextJson.side_by_side === "Yes")
      ) {
        onClearSideBySidePartner();
        nextJson.side_by_side = "No";
        nextJson.side_by_side_match_line_id = null;
        nextJson.side_by_side_matches = null;
      }

      onUpdateFields({
        shade_type: nextShadeType,
        // Norman forces a valance on Common Valance shades.
        ...(nextShadeType === "Common Valance" ? { valance: "Fabric Valance" } : {}),
        ...(clearFabric ? { fabric: null } : {}),
        options_json: clearFabric ? withoutProductColorDetails(nextJson) : nextJson,
      });
      return;
    }

    if (productType === "Roman Shades" && field === "lift_system") {
      if (!authoritativeV2) {
        onUpdateFields(
          buildLegacyRomanLiftSystemUpdate(currentJson, design, value),
        );
        return;
      }
      const nextControl = typeof value === "string" ? value : null;
      let nextJson = { ...currentJson };
      if (!(nextControl === "Continuous Cord Loop" || nextControl === "SmartRelease")) {
        nextJson.chain_type = null;
        nextJson.chain_color = null;
        nextJson.chain_location = null;
        nextJson.chain_length = null;
        nextJson.roman_chain_length = null;
        nextJson.roman_chain_unobstructed = null;
      }
      if (nextControl !== "Continuous Cord Loop") {
        nextJson.headrail_size = null;
      }
      if (nextControl !== "Cordless") {
        nextJson.poles = null;
        nextJson.pole_length = null;
        nextJson.roman_pole_quantity = null; nextJson.roman_pole_total_quantity = null;
      }
      if (nextControl !== "Motorized") {
        nextJson = {...clearMotorizationOptions(nextJson),...Object.fromEntries(ROMAN_MOTOR_ACCESSORY_KEYS.map(key=>[key,null]))};
      }
      onUpdateFields({
        lift_system: nextControl,
        motor_type: nextControl === "Motorized" ? design?.motor_type || null : null,
        remote_type: nextControl === "Motorized" ? design?.remote_type || null : null,
        options_json: nextJson,
      });
      return;
    }

    if (
      productType === "Sheer Shades" &&
      authoritativeV2 &&
      field === "lift_system"
    ) {
      const nextControl = typeof value === "string" ? value : null;
      const nextJson: Record<string, unknown> =
        nextControl === "Motorized"
          ? { ...currentJson }
          : clearMotorizationOptions(currentJson);
      if (nextControl !== "Continuous Cord Loop") {nextJson.perfectsheer_chain_length=null;nextJson.perfectsheer_chain_unobstructed=null;}
      onUpdateFields({
        lift_system: nextControl,
        motor_type: nextControl === "Motorized" ? design?.motor_type ?? null : null,
        remote_type: nextControl === "Motorized" ? design?.remote_type ?? null : null,
        options_json: nextJson,
      });
      return;
    }

    if (
      productType === "Smart Drapes" &&
      authoritativeV2 &&
      field === "json:control_type"
    ) {
      const nextControl = typeof value === "string" ? value : null;
      const nextJson = {
        ...clearMotorizationOptions(currentJson),
        control_type: nextControl,
        control_side: nextControl === "Motorized" ? "Left" : null,
        stack_option: null,
        hub_required: null,
        application: null,
        smartdrape_pair_id: null,
        smartdrape_pair_position: null,
        smartdrape_center_keystone: null,
        smartdrape_extra_wands: null,
        smartdrape_wand_color: null,
        wand_drop_inches: null,
        smartdrape_charging_wand_color: null,
        smartdrape_charging_wand_length: null,
        smartdrape_extra_charging_kits: null,
        smartdrape_remote_quantity: null,
        smartdrape_remote_channel: null,
        smartdrape_color_ring_sets: null,
        smartdrape_hub_quantity: null,
        smartdrape_repeaters: null,
        smartdrape_motor_network: null,
        existing_remote_work_order_number: null,
        motorization_selections: null,
      };
      onUpdateFields({ motor_type: null, remote_type: null, options_json: nextJson });
      return;
    }

    if (productType === "Roman Shades" && field === "json:fold_style") {
      const nextStyle = typeof value === "string" ? value : null;
      const nextJson: Record<string, unknown> = { ...currentJson, fold_style: nextStyle };
      if (nextStyle !== "Edge Banded" && nextStyle !== "Ribbon Banded") {
        nextJson.banding_color = null;
        nextJson.roman_banding_layout = null;
      } else if (currentJson.fold_style !== nextStyle) {
        nextJson.banding_color = null;
      }
      if (
        authoritativeV2 &&
        /without seams|banded/i.test(nextStyle || "") &&
        (nextJson.side_by_side === true || nextJson.side_by_side === "Yes")
      ) {
        onClearSideBySidePartner();
        nextJson.side_by_side = "No";
        nextJson.side_by_side_match_line_id = null;
        nextJson.side_by_side_matches = null;
      }
      const category = String(nextJson.roman_fabric_category || "");
      const allowed = getRomanFabricCategoryNamesFor(
        nextStyle,
        design?.shade_type || null
      );
      if (category && !allowed.includes(category)) {
        nextJson.roman_fabric_category = null;
        onUpdateFields({
          fabric: null,
          options_json: withoutProductColorDetails(nextJson),
        });
      } else {
        onUpdateFields({ options_json: nextJson });
      }
      return;
    }

    if (productType === "Roman Shades" && field === "json:fabric_orientation") {
      const orientation = typeof value === "string" ? value : null;
      const currentSeaming = stringOption(currentJson, "seaming");
      const allowedSeaming =
        orientation === "Railroaded"
          ? (["No Seams", "Horizontal Seams"] as const)
          : (["No Seams", "Vertical Seams"] as const);
      onUpdateFields({
        options_json: {
          ...currentJson,
          fabric_orientation: orientation,
          seaming:
            currentSeaming && (allowedSeaming as readonly string[]).includes(currentSeaming)
              ? currentSeaming
              : null,
        },
      });
      return;
    }

    if (
      (productType === "Roman Shades" || productType === "Honeycomb Shades") &&
      field === "json:back_fabric"
    ) {
      onUpdateFields({
        options_json: {
          ...withoutBackFabricColorDetails(currentJson),
          back_fabric: typeof value === "string" ? value : null,
        },
      });
      if (!emptyValue) requestOpenOptionField("json:back_fabric_color");
      return;
    }

    if (
      productType === "Honeycomb Shades" &&
      authoritativeV2 &&
      field === "json:rear_cell_size"
    ) {
      const nextRearCell = typeof value === "string" ? value : null;
      const allowedRearFabrics = getV2HoneycombFabricFamiliesForCellSize(nextRearCell);
      const currentBackFabric = stringOption(currentJson, "back_fabric");
      onUpdateFields({
        options_json: {
          ...withoutBackFabricColorDetails(currentJson),
          rear_cell_size: nextRearCell,
          back_fabric:
            currentBackFabric && allowedRearFabrics.includes(currentBackFabric)
              ? currentBackFabric
              : null,
        },
      });
      return;
    }

    if (productType === "Roman Shades" && authoritativeV2 && field === "remote_type") {
      onUpdateFields({remote_type:typeof value === "string"?value:null,options_json:{...currentJson,roman_remote_quantity:null,roman_remote_channel:null,roman_color_ring_sets:null,motorization_selections:null}});
      return;
    }

    if (productType === "Roman Shades" && field === "motor_type") {
      const nextSource = typeof value === "string" ? value : null;
      const remotes = nextSource
        ? ROMAN_AUTOMATE_POWER_SOURCES.has(nextSource)
          ? ROMAN_REMOTES_AUTOMATE
          : ROMAN_REMOTES_NORMAN
        : [];
      const keepRemote =
        design?.remote_type && (remotes as readonly string[]).includes(design.remote_type);
      onUpdateFields({
        motor_type: nextSource,
        ...(keepRemote ? {} : { remote_type: null }),
        options_json: { ...(authoritativeV2 ? {...clearNormanMotorPowerConnection(currentJson), ...Object.fromEntries(ROMAN_MOTOR_ACCESSORY_KEYS.map(key=>[key,null]))} : currentJson), ...(nextSource === "AutoWand" ? { hub_required: null } : {}) },
      });
      return;
    }

    if (productType === "Roman Shades" && field === "mount_type") {
      const nextMount = typeof value === "string" ? value : null;
      const nextJson = { ...currentJson };
      if (authoritativeV2) nextJson.valance_returns = null;
      if (nextMount !== "Outside Mount") {
        if (authoritativeV2) nextJson.roman_shim_layers = "0";
        nextJson.hold_downs = null;
        nextJson.magnet_color = null;
        // Pleated returns are an outside-mount option at Norman.
        if (nextJson.valance_returns === "Pleated Returns") nextJson.valance_returns = null;
      }
      // Preserve the legacy picker policy; September V2 accepts measured custom chains.
      if (
        !authoritativeV2 && nextMount === "Inside Mount" &&
        design?.lift_system === "Continuous Cord Loop" &&
        nextJson.chain_length &&
        nextJson.chain_length !== "Standard"
      ) {
        nextJson.chain_length = "Standard";
      }
      onUpdateFields({ mount_type: nextMount, options_json: nextJson });
      return;
    }

    if (productType === "Roman Shades" && field === "valance") {
      const nextValance = typeof value === "string" ? value : null;
      onUpdateFields({
        valance: nextValance,
        ...(authoritativeV2 || nextValance !== "Fabric Valance"
          ? { options_json: { ...currentJson, valance_returns: null } }
          : {}),
      });
      return;
    }

    if (authoritativeV2 && productType === "Roman Shades" && field === "json:roman_chain_length") {
      onUpdateFields({options_json:{...currentJson,roman_chain_length:value,chain_length:null}}); return;
    }
    if (authoritativeV2 && productType === "Roman Shades" && field === "json:roman_pole_total_quantity") {
      onUpdateFields({options_json:{...currentJson,roman_pole_total_quantity:value,roman_pole_quantity:null}}); return;
    }
    if (productType === "Roman Shades" && field === "json:chain_type") {
      onUpdateFields({
        options_json: {
          ...currentJson,
          chain_type: value,
          ...(value === "Standard (Plastic)" ? {} : { chain_color: null }),
        },
      });
      return;
    }

    if (productType === "Roman Shades" && field === "json:poles") {
      onUpdateFields({
        options_json: {
          ...currentJson,
          poles: value,
          ...(value === "Pole with Attachment" ? {} : { pole_length: null }),
          ...(value && value !== "None" ? (authoritativeV2 ? {roman_pole_total_quantity:1,roman_pole_quantity:null} : {}) : {roman_pole_quantity:null,roman_pole_total_quantity:null}),
        },
      });
      return;
    }

    if (productType === "Roman Shades" && field === "json:hold_downs") {
      onUpdateFields({
        options_json: {
          ...currentJson,
          hold_downs: value,
          ...(value === "Magnetic" ? {} : { magnet_color: null }),
        },
      });
      return;
    }

    if (authoritativeV2 && productType === "Honeycomb Shades" && field === "json:vertical_pair_mode") {
      onUpdateFields({options_json: {...currentJson, vertical_pair_mode: value, vertical_pair_group: null, vertical_pair_position: null, vertical_honeycomb_pair_v1: null}}); return;
    }
    if (authoritativeV2 && productType === "Honeycomb Shades" && field === "json:vertical_pair_position") {
      onUpdateFields({options_json: {...currentJson, vertical_pair_position: value, stacking_configuration: null, split_splice: value === "Left" ? "Left Stack" : value === "Right" ? "Right Stack" : null, vertical_honeycomb_pair_v1: null}}); return;
    }
    if (authoritativeV2 && productType === "Honeycomb Shades" && field === "json:vertical_mounting" && value === "Pre-Drilled Headrail") {
      onUpdateFields({options_json: {...currentJson, vertical_mounting: value, vertical_shim_layers: "0"}});
      return;
    }

    // Honeycomb Shades cascades — mirror Norman's dependency rules with
    // validity-based clearing (see docs/norman-honeycomb-order-map.md).
    if (productType === "Honeycomb Shades" && field === "json:honeycomb_application") {
      const application = typeof value === "string" ? value : null;
      let nextJson: Record<string, unknown> = {
        ...currentJson,
        honeycomb_application: application,
      };
      const frameApplication = Boolean(
        application && (HONEYCOMB_FRAME_APPLICATIONS as readonly string[]).includes(application),
      );
      if (authoritativeV2 && (frameApplication || application === "Specialty Shapes" || application === "Motorized Skylights")) {
        nextJson.honeycomb_shim_layers = "0"; nextJson.honeycomb_mounting_plate = null;
        nextJson.honeycomb_light_guard = "No"; nextJson.honeycomb_light_guard_color = null;
        nextJson.honeycomb_side_mount_kit = "No"; nextJson.installation_method = null;
        nextJson.hold_downs = null; nextJson.honeycomb_magnet_color = null;
        for (const key of HONEYCOMB_MOTOR_ACCESSORY_KEYS) nextJson[key] = null;
        if (!frameApplication) { nextJson.poles = null; nextJson.honeycomb_pole_quantity = null; nextJson.honeycomb_pole_length = null; }
      }
      const frameCellSize = getHoneycombCellSizeForApplication(application);
      const allowedFrameTypes = getHoneycombFrameTypesForApplication(application || "");
      const patch: Partial<SalesQuoteDesign> = {};
      if (frameCellSize) nextJson.cell_size = frameCellSize;
      if (frameCellSize) {
        const previousCellSize = canonicalizeHoneycombCellSize(
          typeof currentJson.cell_size === "string" ? currentJson.cell_size : null,
        );
        if (previousCellSize && !isHoneycombFrameCellSize(previousCellSize)) {
          nextJson.honeycomb_actual_cell_size = previousCellSize;
        }
      }
      if (
        !frameApplication &&
        isHoneycombFrameCellSize(canonicalizeHoneycombCellSize(String(nextJson.cell_size || "")))
      ) {
        nextJson.cell_size = null;
      }
      if (
        frameApplication &&
        nextJson.honeycomb_frame_type &&
        !allowedFrameTypes.includes(String(nextJson.honeycomb_frame_type))
      ) {
        nextJson.honeycomb_frame_type = null;
      }
      const effectiveCellSize =
        frameCellSize ||
        (typeof nextJson.cell_size === "string" ? nextJson.cell_size : null);
      if (
        application !== "Specialty Shapes" &&
        design?.lift_system &&
        !getHoneycombOperatingSystemsFor(effectiveCellSize).includes(design.lift_system)
      ) {
        patch.lift_system = null;
        patch.motor_type = null;
        patch.remote_type = null;
        patch.shade_type = null;
        nextJson.chain_location = null;
        nextJson.chain_length = null;
        nextJson.poles = null;
        nextJson.hub_required = null;
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null;
      }
      if (!authoritativeV2) {
        nextJson = buildLegacyHoneycombApplicationFrameOptions(
          nextJson,
          application,
          frameApplication,
        );
      } else if (!frameApplication) {
        nextJson = resetHoneycombFrameOptions(nextJson, "none");
      } else if (application === "SmartFit for Sloped Windows with Frame") {
        nextJson = resetHoneycombFrameOptions(nextJson, "sloped");
      } else {
        nextJson = resetHoneycombFrameOptions(nextJson, "standard");
      }
      if (application === "Specialty Shapes") {
        const currentCellSize = String(nextJson.cell_size || "");
        const specialtyCellIsInvalid =
          currentCellSize === '1 1/4" Single Cell' ||
          currentCellSize === '3/4" Double Cell';
        if (specialtyCellIsInvalid) {
          nextJson.cell_size = null;
          patch.fabric = null;
          nextJson = withoutProductColorDetails(nextJson);
          nextJson = withoutBackFabricColorDetails(nextJson);
          nextJson.back_fabric = null;
        }
        patch.mount_type = "Inside Mount";
        patch.lift_system = null;
        patch.motor_type = null;
        patch.remote_type = null;
        patch.shade_type = null;
        nextJson.chain_location = null;
        nextJson.chain_length = null;
        nextJson.poles = null;
        nextJson.hub_required = null;
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null;
        nextJson.rear_cell_size = null;
        nextJson.non_operable = "Yes";
      } else {
        nextJson.specialty_shape = null;
        nextJson.specialty_net_width_inches = null;
        nextJson.specialty_net_height_inches = null;
        nextJson.specialty_net_measurements_confirmed = null;
        nextJson.specialty_leg_height = null;
        nextJson.specialty_left_leg_height = null;
        nextJson.specialty_right_leg_height = null;
        nextJson.non_operable = null;
      }
      if (application === "Patio Door Vertical") {
        patch.lift_system = "Patio Door Vertical";
        patch.motor_type = null; patch.remote_type = null; patch.shade_type = null;
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null; nextJson.rear_cell_size = null; nextJson.day_night_top_layer = null;
        nextJson.poles = null; nextJson.chain_location = null; nextJson.chain_length = null; nextJson.hub_required = null;
        nextJson.honeycomb_side_mount_kit = null; nextJson.installation_method = null; nextJson.honeycomb_shim_layers = null; nextJson.honeycomb_mounting_plate = null; nextJson.honeycomb_light_guard = null; nextJson.honeycomb_light_guard_color = null; nextJson.honeycomb_pole_length = null; nextJson.honeycomb_pole_quantity = null;
        nextJson.hold_downs = null; nextJson.magnetic_hold_down = false; nextJson.light_guard = null; nextJson.basic_light_guard = false; nextJson.light_guard_rails = null;
        if (!['3/4" Single Cell', '1 1/4" Single Cell'].includes(String(nextJson.cell_size))) nextJson.cell_size = null;
      }
      if (application !== "Patio Door Vertical") {
        nextJson.vertical_pair_mode = null; nextJson.vertical_pair_group = null; nextJson.vertical_pair_position = null; nextJson.vertical_honeycomb_pair_v1 = null;
        nextJson.vertical_mounting = null;
        nextJson.vertical_shim_layers = null;
        nextJson.split_splice = null;
        nextJson.split_location = null;
        nextJson.vertical_left_width_inches = null;
        nextJson.vertical_right_width_inches = null;
        nextJson.vertical_cutout_rail = null;
      }
      if (application !== "Side-by-Side") {
        if (authoritativeV2) onClearSideBySidePartner();
        nextJson.side_by_side_position = null;
        nextJson.side_by_side_match_line_id = null;
        nextJson.side_by_side_matches = null;
      }
      const effectiveLiftSystem =
        patch.lift_system !== undefined ? patch.lift_system : design?.lift_system ?? null;
      const selectedFrontCode = stringOption(currentJson, PRODUCT_COLOR_CODE_DETAIL);
      const selectedFrontCollection = stringOption(
        currentJson,
        PRODUCT_COLOR_COLLECTION_DETAIL,
      );
      if (
        authoritativeV2 &&
        selectedFrontCode &&
        !isMtsProductColorSelectionAvailableForContext(
          "Honeycomb Shades",
          { ...nextJson, lift_system: effectiveLiftSystem },
          selectedFrontCollection,
          selectedFrontCode,
        )
      ) {
        patch.fabric = null;
        nextJson = withoutProductColorDetails(nextJson);
      }
      const selectedRearCode = stringOption(currentJson, BACK_FABRIC_CODE_DETAIL);
      const selectedRearCollection = stringOption(
        currentJson,
        BACK_FABRIC_COLLECTION_DETAIL,
      );
      if (
        authoritativeV2 &&
        selectedRearCode &&
        !isMtsProductColorSelectionAvailableForContext(
          "Honeycomb Shades",
          {
            ...nextJson,
            cell_size: nextJson.rear_cell_size ?? nextJson.cell_size,
            light_control: null,
            lift_system: effectiveLiftSystem,
          },
          selectedRearCollection,
          selectedRearCode,
        )
      ) {
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null;
      }
      onUpdateFields({ ...patch, options_json: nextJson });
      return;
    }

    if (productType === "Honeycomb Shades" && field === "json:cell_size") {
      const nextSize = typeof value === "string" ? value : null;
      let nextJson: Record<string, unknown> = { ...currentJson, cell_size: nextSize };
      const patch: Partial<SalesQuoteDesign> = {};
      const inferredFrameApplication = authoritativeV2
        ? getHoneycombApplicationForCellSize(nextSize)
        : null;
      if (authoritativeV2) {
        if (inferredFrameApplication) {
          nextJson.honeycomb_application = inferredFrameApplication;
        } else if (
          (HONEYCOMB_FRAME_APPLICATIONS as readonly string[]).includes(
            String(nextJson.honeycomb_application || ""),
          )
        ) {
          nextJson.honeycomb_application = "Standard";
        }
      }

      // Frame (SmartFit/Decoflex) sizes only take the SmartFit systems.
      const allowedSystems = nextJson.honeycomb_application === "Patio Door Vertical" ? ["Patio Door Vertical", "Patio Door Vertical Day & Night"] : getHoneycombOperatingSystemsFor(nextSize);
      if (design?.lift_system && !allowedSystems.includes(design.lift_system)) {
        patch.lift_system = null;
        patch.motor_type = null;
        patch.remote_type = null;
        patch.shade_type = null;
        nextJson.chain_location = null;
        nextJson.chain_length = null;
        nextJson.poles = null;
        nextJson.hub_required = null;
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null;
      }

      if (authoritativeV2) {
        const frameMode = !isHoneycombFrameCellSize(canonicalizeHoneycombCellSize(nextSize))
          ? "none"
          : inferredFrameApplication === "SmartFit for Sloped Windows with Frame"
            ? "sloped"
            : "standard";
        nextJson = resetHoneycombFrameOptions(nextJson, frameMode);
      } else {
        nextJson = buildLegacyHoneycombCellSizeFrameOptions(nextJson, nextSize);
      }

      // The back (Day & Night) fabric list is per shade size.
      const backFabric = String(nextJson.back_fabric || "");
      const allowedBackFabrics = authoritativeV2
        ? getV2HoneycombFabricFamiliesForCellSize(
            String(nextJson.rear_cell_size || nextSize || ""),
          )
        : getHoneycombDealerFabricTypesFor(nextSize);
      if (backFabric && !allowedBackFabrics.includes(backFabric)) {
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null;
      }

      // Clear the fabric only when its color is no longer offered for the
      // new size on the Norman dealer form.
      const fabricColorCode = stringOption(currentJson, PRODUCT_COLOR_CODE_DETAIL);
      const fabricCollection = stringOption(currentJson, PRODUCT_COLOR_COLLECTION_DETAIL);
      const clearFabric = Boolean(
        design?.fabric &&
          fabricColorCode &&
          nextSize &&
          (authoritativeV2
            ? !isMtsProductColorSelectionAvailableForContext(
                "Honeycomb Shades",
                { ...nextJson, lift_system: patch.lift_system ?? design?.lift_system ?? null },
                fabricCollection,
                fabricColorCode,
              )
            : !isHoneycombDealerColorAvailable(nextSize, fabricColorCode))
      );
      const backFabricColorCode = stringOption(currentJson, BACK_FABRIC_CODE_DETAIL);
      const backFabricCollection = stringOption(
        currentJson,
        BACK_FABRIC_COLLECTION_DETAIL,
      );
      if (
        authoritativeV2 &&
        backFabricColorCode &&
        nextSize &&
        !isMtsProductColorSelectionAvailableForContext(
          "Honeycomb Shades",
          {
            ...nextJson,
            cell_size: nextJson.rear_cell_size ?? nextSize,
            light_control: null,
            lift_system: patch.lift_system ?? design?.lift_system ?? null,
          },
          backFabricCollection,
          backFabricColorCode,
        )
      ) {
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null;
      }
      if (clearFabric) requestOpenOptionField("fabric");

      onUpdateFields({
        ...patch,
        ...(clearFabric ? { fabric: null } : {}),
        options_json: clearFabric ? withoutProductColorDetails(nextJson) : nextJson,
      });
      return;
    }

    if (
      productType === "Honeycomb Shades" &&
      authoritativeV2 &&
      field === "json:honeycomb_actual_cell_size"
    ) {
      onUpdateFields({
        fabric: null,
        options_json: {
          ...withoutProductColorDetails(currentJson),
          honeycomb_actual_cell_size: value,
        },
      });
      return;
    }

    if (productType === "Honeycomb Shades" && authoritativeV2 && ["json:installation_method", "json:honeycomb_side_mount_kit", "json:honeycomb_light_guard", "json:poles"].includes(field)) {
      const nextJson = {...currentJson, [field.slice(5)]:value};
      if (field === "json:installation_method" && value === "Side Mount") nextJson.honeycomb_side_mount_kit = "Yes";
      if (field === "json:honeycomb_side_mount_kit" && value !== "Yes" && currentJson.installation_method === "Side Mount") nextJson.installation_method = "Regular Support Brackets";
      if (field === "json:honeycomb_light_guard" && value !== "Yes") nextJson.honeycomb_light_guard_color = null;
      if (field === "json:poles" && value !== "Pole with Attachment") nextJson.honeycomb_pole_length = null;
      if (field === "json:poles" && (!value || value === "None")) nextJson.honeycomb_pole_quantity = null;
      onUpdateFields({options_json:nextJson}); return;
    }
    if (productType === "Honeycomb Shades" && authoritativeV2 && field === "shade_type") {
      onUpdateFields({shade_type:value as string | null,options_json:{...currentJson,...(value === "2 on 1" ? {honeycomb_shim_layers:"0",honeycomb_light_guard:"No",honeycomb_light_guard_color:null} : {})}}); return;
    }
    if (productType === "Honeycomb Shades" && field === "lift_system") {
      const nextOs = typeof value === "string" ? value : null;
      let nextJson = { ...currentJson };
      if (authoritativeV2) {
        if (nextOs !== "Patio Door Vertical") {nextJson.vertical_pair_mode = null; nextJson.vertical_pair_group = null; nextJson.vertical_pair_position = null; nextJson.vertical_honeycomb_pair_v1 = null;}
        if (nextOs?.startsWith("SmartFit") || currentJson.honeycomb_application === "Motorized Skylights" || currentJson.honeycomb_application === "Specialty Shapes") nextJson.hold_downs = null;
        if (nextOs?.startsWith("SmartFit") && (design?.mount_type === "Inside Mount" || nextOs.includes("Sloped"))) nextJson.honeycomb_shim_layers = "0";
        if (!nextOs?.startsWith("SmartFit")) nextJson.honeycomb_mounting_plate = null;
        if (nextOs?.startsWith("SmartFit")) {nextJson.honeycomb_side_mount_kit = "No"; nextJson.installation_method = null;}
        if (!isHoneycombCordlessPoleOperatingSystem(nextOs)) {nextJson.honeycomb_pole_quantity = null; nextJson.honeycomb_pole_length = null;}
      }
      if (!isHoneycombChainOperatingSystem(nextOs)) {
        nextJson.chain_location = null;
        nextJson.chain_length = null;
      }
      if (!isHoneycombCordlessPoleOperatingSystem(nextOs)) {
        nextJson.poles = null;
      }
      const motorized = isHoneycombMotorizedOperatingSystem(nextOs);
      if (!motorized) nextJson.hub_required = null;
      if (!(authoritativeV2 ? isHoneycombTwoFabricOperatingSystem(nextOs) : isHoneycombDayNightOperatingSystem(nextOs))) {
        nextJson.day_night_top_layer = null;
        nextJson = withoutBackFabricColorDetails(nextJson);
        nextJson.back_fabric = null;
        nextJson.rear_cell_size = null;
      }
      const selectedFrontCode = stringOption(currentJson, PRODUCT_COLOR_CODE_DETAIL);
      const selectedFrontCollection = stringOption(
        currentJson,
        PRODUCT_COLOR_COLLECTION_DETAIL,
      );
      const clearFrontFabric = Boolean(
        authoritativeV2 &&
          selectedFrontCode &&
          !isMtsProductColorSelectionAvailableForContext(
            "Honeycomb Shades",
            { ...nextJson, lift_system: nextOs },
            selectedFrontCollection,
            selectedFrontCode,
          )
      );
      if (clearFrontFabric) nextJson = withoutProductColorDetails(nextJson);

      // Keep the power source / remote only while they stay valid for the
      // new system's motor family.
      const motors = motorized ? getHoneycombMotorsFor(nextOs) : [];
      const keepMotor = Boolean(
        design?.motor_type && (motors as readonly string[]).includes(design.motor_type)
      );
      const remotes =
        keepMotor && design?.motor_type && design.motor_type !== "AutoWand"
          ? HONEYCOMB_AUTOMATE_POWER_SOURCES.has(design.motor_type)
            ? ROMAN_REMOTES_AUTOMATE
            : ROMAN_REMOTES_NORMAN
          : ([] as readonly string[]);
      const keepRemote = Boolean(
        design?.remote_type && (remotes as readonly string[]).includes(design.remote_type)
      );
      if (authoritativeV2 && !keepMotor) for (const key of HONEYCOMB_MOTOR_ACCESSORY_KEYS) nextJson[key] = null;
      // "2 on 1" is only offered on a few operating systems.
      const clearShadeType =
        design?.shade_type === "2 on 1" && !honeycombOperatingSystemAllows2On1(nextOs);

      onUpdateFields({
        lift_system: nextOs,
        ...(clearFrontFabric ? { fabric: null } : {}),
        motor_type: keepMotor ? design?.motor_type || null : null,
        remote_type: keepRemote ? design?.remote_type || null : null,
        ...(clearShadeType ? { shade_type: null } : {}),
        options_json: nextJson,
      });
      return;
    }

    if (productType === "Honeycomb Shades" && field === "motor_type") {
      const nextSource = typeof value === "string" ? value : null;
      const remotes =
        nextSource && nextSource !== "AutoWand"
          ? HONEYCOMB_AUTOMATE_POWER_SOURCES.has(nextSource)
            ? ROMAN_REMOTES_AUTOMATE
            : ROMAN_REMOTES_NORMAN
          : ([] as readonly string[]);
      const keepRemote =
        design?.remote_type && (remotes as readonly string[]).includes(design.remote_type);
      const nextJson = {...currentJson};
      if (authoritativeV2) for (const key of [...HONEYCOMB_MOTOR_ACCESSORY_KEYS, "dc_power_supply", "shared_power_panel_id"]) nextJson[key] = null;
      if (nextSource === "AutoWand") nextJson.hub_required = null;
      onUpdateFields({
        motor_type: nextSource,
        ...(keepRemote ? {} : { remote_type: null }),
        options_json: nextJson,
      });
      return;
    }

    if (productType === "Honeycomb Shades" && field === "mount_type") {
      const nextMount = typeof value === "string" ? value : null;
      onUpdateFields({
        mount_type: nextMount,
        // Changing mount clears incompatible magnetic hold-downs and inside-only accessories.
        options_json: {...currentJson,
          ...(nextMount !== "Outside Mount" ? {hold_downs:null} : {honeycomb_light_guard:"No",honeycomb_light_guard_color:null,honeycomb_side_mount_kit:"No",installation_method:null}),
          ...(authoritativeV2 && nextMount === "Inside Mount" && design?.lift_system?.startsWith("SmartFit") ? {honeycomb_shim_layers:"0"} : {}),
        },
      });
      return;
    }

    if (productType === "Honeycomb Shades" && field === "json:split_splice") {
      onUpdateFields({
        options_json: {
          ...currentJson,
          split_splice: value,
          ...(value === "Center Opening - Custom Split"
            ? {}
            : {
                split_location: null,
                vertical_left_width_inches: null,
                vertical_right_width_inches: null,
              }),
        },
      });
      return;
    }

    if (productType === "Honeycomb Shades" && ["json:specialty_net_width_inches", "json:specialty_net_height_inches", "json:specialty_leg_height", "json:specialty_left_leg_height", "json:specialty_right_leg_height"].includes(field)) {
      onUpdateFields({options_json:{...currentJson,[field.slice(5)]:value,specialty_net_measurements_confirmed:null}});
      return;
    }

    if (productType === "Honeycomb Shades" && field === "json:specialty_shape") {
      const shape = typeof value === "string" ? value : "";
      onUpdateFields({
        options_json: {
          ...currentJson,
          specialty_shape: value,
          specialty_net_measurements_confirmed: null,
          non_operable: authoritativeV2 ? "Yes" : currentJson.non_operable,
          ...(honeycombSpecialtyShapeNeedsLegHeight(shape)
            ? {}
            : { specialty_leg_height: null }),
          ...(shape === "Elongated Eyebrow"
            ? {}
            : {
                specialty_left_leg_height: null,
                specialty_right_leg_height: null,
              }),
        },
      });
      return;
    }

    if (productType === "Honeycomb Shades" && field === "json:frame_t_post_count") {
      const nextPanelCount = Math.min(4, Math.max(1, Number(value) + 1 || 1));
      const panelClears: Record<string, null> = {};
      for (let panelIndex = nextPanelCount + 1; panelIndex <= 4; panelIndex += 1) {
        panelClears[`honeycomb_panel_${panelIndex}_net_width`] = null;
        panelClears[`honeycomb_panel_${panelIndex}_net_height`] = null;
      }
      onUpdateFields({
        options_json: {
          ...currentJson,
          frame_t_post_count: value,
          ...(Number(value) >= 1 ? {} : { frame_t_post_1_location: null }),
          ...(Number(value) >= 2 ? {} : { frame_t_post_2_location: null }),
          ...(Number(value) >= 3 ? {} : { frame_t_post_3_location: null }),
          ...panelClears,
        },
      });
      return;
    }

    if (productType === "Honeycomb Shades" && field === "json:cutout") {
      onUpdateFields({
        options_json: {
          ...currentJson,
          cutout: value,
          ...(value === "Yes"
            ? {}
            : {
                cutout_type: null,
                cutout_width_inches: null,
                cutout_height_inches: null,
                vertical_cutout_rail: null,
              }),
        },
      });
      return;
    }

    if (productType === "Honeycomb Shades" && field === "json:frame_notch_out") {
      onUpdateFields({
        options_json: {
          ...currentJson,
          frame_notch_out: value,
          ...(value === "Yes"
            ? {}
            : { frame_notch_a_inches: null, frame_notch_b_inches: null }),
        },
      });
      return;
    }

    if (productType === "SmartFold Shades" && field === "json:smartfold_common_valance_id") {
      onUpdateFields({options_json:{...currentJson,smartfold_common_valance_id:value === "None"?null:value,smartfold_common_position:null,smartfold_common_gap_after:null}});
      return;
    }
    if (productType === "SmartFold Shades" && field === "json:smartfold_fascia_style") {
      onUpdateFields({options_json:{...currentJson,smartfold_fascia_style:value,smartfold_fascia_color:null,smartfold_fascia_end_cap:null,smartfold_valance_fabric_code:null}});
      return;
    }
    if (productType === "SmartFold Shades" && field === "json:smartfold_hem_style") {
      onUpdateFields({options_json:{...currentJson,smartfold_hem_style:value,smartfold_hem_end_cap:null}});
      return;
    }
    if (productType === "SmartFold Shades" && field === "json:premium_hem_bar") {
      onUpdateFields({options_json:{...currentJson,premium_hem_bar:value,smartfold_hem_color:null,smartfold_hem_end_cap:null}});
      return;
    }
    if (productType === "Smart Drapes" && field === "json:application") {
      onUpdateFields({options_json:{...currentJson,application:value,smartdrape_pair_id:null,smartdrape_pair_position:null,smartdrape_center_keystone:null,stack_option:null,control_side:null}});return;
    }
    if (productType === "Smart Drapes" && field === "json:smartdrape_pair_position") {
      onUpdateFields({options_json:{...currentJson,smartdrape_pair_position:value,stack_option:value === "Right"?"Stack Right":"Stack Left",control_side:value === "Right"?"Left":"Right"}});return;
    }
    if (productType === "Smart Drapes" && field === "json:installation_method") {
      onUpdateFields({options_json:{...currentJson,installation_method:value,smartdrape_ceiling_attachment:null,pocket_depth_inches:null,pocket_height_inches:null,aluminum_shim:null,long_l_bracket:null}});return;
    }
    if (productType === "Smart Drapes" && ["json:long_l_bracket","json:aluminum_shim"].includes(field)) {
      onUpdateFields({options_json:{...currentJson,[field.slice(5)]:value,...([true,"Yes"].includes(value as string|boolean)?{[field==="json:long_l_bracket"?"aluminum_shim":"long_l_bracket"]:null}:{})}});return;
    }
    if (authoritativeV2 && ((productType === "SmartFold Shades" && field === "json:smartfold_keystone_layout") || (productType === "Sheer Shades" && field === "json:perfectsheer_keystone_layout"))) {
      const prefix = productType === "SmartFold Shades" ? "smartfold" : "perfectsheer";
      const cleared = {...currentJson, [`${prefix}_keystone_layout`]: value, [`${prefix}_keystone_locations`]: null};
      for (let i = 1; i <= 5; i++) cleared[`${prefix}_keystone_location_${i}`] = null;
      onUpdateFields({options_json: cleared}); return;
    }
    if (productType === "Smart Drapes" && field === "json:smartdrape_keystone_joints") {
      onUpdateFields({options_json:{...currentJson,smartdrape_keystone_joints:value,keystone:null,keystone_quantity:null}});return;
    }
    if (productType === "Smart Drapes" && ["json:smartdrape_extra_vane_packs", "json:smartdrape_extra_wands"].includes(field)) {
      const nextJson = { ...currentJson, [field.slice(5)]: value };
      for (const key of Object.keys(nextJson)) {
        if (field === "json:smartdrape_extra_wands" ? key === "additional_wand" : key.startsWith("additional_vanes_pack_of_6_length_")) delete nextJson[key];
      }
      onUpdateFields({ options_json: nextJson });
      return;
    }
    if (productType === "Smart Drapes" && field === "motor_type") {
      onUpdateFields({motor_type:typeof value === "string"?value:null,options_json:{...currentJson,smartdrape_charging_wand_length:null,smartdrape_charging_wand_color:null,smartdrape_extra_charging_kits:null,motorization_selections:null}});return;
    }
    if (productType === "Smart Drapes" && field === "remote_type") {
      onUpdateFields({remote_type:typeof value === "string"?value:null,options_json:{...currentJson,smartdrape_remote_channel:null,smartdrape_color_ring_sets:null,motorization_selections:null}});return;
    }
    if (productType === "Smart Drapes" && field === "json:smartdrape_charging_wand_length") {
      onUpdateFields({options_json:{...currentJson,smartdrape_charging_wand_length:value,smartdrape_charging_wand_color:null}});return;
    }
    if (productType === "Smart Drapes" && field === "json:hub_required") {
      onUpdateFields({options_json:{...currentJson,hub_required:value,smartdrape_hub_quantity:null}});return;
    }
    if (productType === "Smart Drapes" && field === "json:stack_option") {
      const side=currentJson.control_type === "Motorized"?"Left":value === "Stack Left"?"Right":value === "Stack Right"?"Left":value === "Traveling Center Stack"?"Both":null;
      onUpdateFields({options_json:{...currentJson,stack_option:value,control_side:side}});return;
    }
    if (productType === "Smart Drapes" && field === "json:vane_style") {
      onUpdateFields({options_json:{...currentJson,vane_style:value,smartdrape_second_color:null}});return;
    }
    if (productType === "Sheer Shades" && field === "remote_type") {
      onUpdateFields({remote_type:typeof value === "string"?value:null,options_json:{...currentJson,motorization_selections:null,perfectsheer_remote_channel:null,perfectsheer_color_ring_sets:null}});
      return;
    }
    if (productType === "Sheer Shades" && field === "motor_type") {
      onUpdateFields({motor_type:typeof value === "string"?value:null,remote_type:null,options_json:{...currentJson,hub_required:null,dc_power_supply:null,shared_power_panel_id:null,motorization_selections:null,perfectsheer_wand_length:null,perfectsheer_installed_on_door:null,perfectsheer_extra_charging_kits:null,perfectsheer_extension_cables:null,perfectsheer_extension_color:null,perfectsheer_extra_harnesses:null,perfectsheer_repeaters:null,perfectsheer_solar_panel:null,perfectsheer_shared_hub_id:null,perfectsheer_remote_quantity:null,perfectsheer_remote_channel:null,perfectsheer_color_ring_sets:null,existing_remote_work_order_number:null}});
      return;
    }
    if (productType === "Sheer Shades" && field === "json:perfectsheer_installed_on_door") {
      onUpdateFields({options_json:{...currentJson,perfectsheer_installed_on_door:value,...(value === "Yes" && currentJson.perfectsheer_magnetic_hold_down == null ? {perfectsheer_magnetic_hold_down:"Yes"} : {})}});
      return;
    }
    if (productType === "Sheer Shades" && field === "json:perfectsheer_light_guard") {
      onUpdateFields({options_json:{...currentJson,perfectsheer_light_guard:value,perfectsheer_light_guard_color:null,light_guard:null,basic_light_guard:false,premium_wood_light_guard:false}});
      return;
    }
    if (productType === "Sheer Shades" && field === "json:perfectsheer_magnetic_hold_down") {
      onUpdateFields({options_json:{...currentJson,perfectsheer_magnetic_hold_down:value,perfectsheer_magnet_color:null,magnetic_hold_down:false,...(value !== "Yes"?{magnet_left_clearance_inches:null,magnet_right_clearance_inches:null,magnet_bottom_clearance_inches:null}:{})}});
      return;
    }
    if (productType === "Sheer Shades" && field === "json:perfectsheer_common_valance_id") {
      onUpdateFields({options_json:{...currentJson,perfectsheer_common_valance_id:value === "None"?null:value,perfectsheer_common_position:null,perfectsheer_common_gap_after:null}});
      return;
    }
    if (productType === "Sheer Shades" && field === "mount_type") {
      onUpdateFields({mount_type:typeof value === "string"?value:null,options_json:{...currentJson,perfectsheer_valance_returns:null,perfectsheer_valance_return_size:null}});
      return;
    }
    if (productType === "Sheer Shades" && field === "valance") {
      onUpdateFields({valance:typeof value === "string" ? value : null, options_json:{...currentJson,perfectsheer_valance_height:null,perfectsheer_valance_fabric:null,perfectsheer_wood_finish:null,perfectsheer_valance_returns:null,perfectsheer_valance_return_size:null,perfectsheer_valance_width:null,perfectsheer_valance_joinery:null,perfectsheer_keystone_count:null,perfectsheer_keystone_layout:null,perfectsheer_keystone_location_1:null,perfectsheer_keystone_location_2:null,perfectsheer_keystone_location_3:null,perfectsheer_keystone_location_4:null,perfectsheer_keystone_location_5:null}});
      return;
    }

    if (productType === "SmartFold Shades" && authoritativeV2 && field === "motor_type") {
      onUpdateFields({ motor_type: typeof value === "string" ? value : null, remote_type: null, options_json: clearSmartfoldMotorizationOptions(currentJson) });
      return;
    }

    if (productType === "SmartFold Shades" && field === "valance") {
      onUpdateFields({valance:typeof value === "string"?value:null,options_json:{...currentJson,smartfold_fascia_style:null,smartfold_fascia_color:null,smartfold_fascia_end_cap:null,smartfold_valance_fabric_code:null,smartfold_wood_valance_color:null,smartfold_valance_returns:null,smartfold_valance_return_size:null,smartfold_valance_width:null,smartfold_valance_joinery:null,smartfold_keystone_count:null,smartfold_keystone_layout:null,smartfold_keystone_location_1:null,smartfold_keystone_location_2:null,smartfold_keystone_location_3:null}});
      return;
    }
    if (productType === "SmartFold Shades" && field === "mount_type") {
      const outside=value === "Outside Mount";
      onUpdateFields({mount_type:typeof value === "string" ? value : null,options_json:{...currentJson,smartfold_fascia_recess:null,smartfold_fascia_recess_depth_inches:null,smartfold_installation:outside?SMARTFOLD_INSTALLATIONS[1]:null,smartfold_valance_returns:null,smartfold_valance_return_size:null,...(value !== "Inside Mount"?{basic_light_guard:"No",light_guard:"none",smartfold_light_guard_color:null,smartfold_light_guard_recess:null,smartfold_full_recess_depth_inches:null}:{})}});
      return;
    }
    if (productType === "SmartFold Shades" && field === "lift_system") {
      const motor=value === "Motorized";
      const cordless=/cordless/i.test(String(value));
      onUpdateFields({lift_system:typeof value === "string" ? value : null,motor_type:motor?design?.motor_type??null:null,remote_type:motor?design?.remote_type??null:null,options_json:{...(motor?currentJson:clearSmartfoldMotorizationOptions(currentJson)),...(!cordless?{smartfold_pole:"None",additional_fiberglass_pole:false,cordless_operating_pole:false,pole_attachment_only:false}:{}),...(value !== "Continuous Cord Loop"?{smartfold_chain_length:null,smartfold_chain_unobstructed:null}:{})}});
      return;
    }
    if (productType === "SmartFold Shades" && field === "json:smartfold_hold_down") {
      onUpdateFields({options_json:{...currentJson,smartfold_hold_down:value,magnetic_hold_down:false,...(value !== "Magnetic"?{smartfold_magnet_color:null,magnet_left_clearance_inches:null,magnet_right_clearance_inches:null,magnet_bottom_clearance_inches:null}:{})}});
      return;
    }
    if (productType === "SmartFold Shades" && field === "json:smartfold_pole") {
      onUpdateFields({options_json:{...currentJson,smartfold_pole:value,additional_fiberglass_pole:false,cordless_operating_pole:false,pole_attachment_only:false}});
      return;
    }
    if (productType === "SmartFold Shades" && field === "json:basic_light_guard") {
      onUpdateFields({options_json:{...currentJson,basic_light_guard:value,light_guard:"none",...(value !== "Yes"?{smartfold_light_guard_color:null,smartfold_light_guard_recess:null,smartfold_full_recess_depth_inches:null}:{})}});
      return;
    }
    if (productType === "Vertical Blinds" && authoritativeV2 && field === "mount_type") {
      const mountType = typeof value === "string" ? value : null;
      onUpdateFields({
        mount_type: mountType,
        options_json: {
          ...currentJson,
          ...(mountType === "Inside Mount" ? { vertical_shim_layers: "0", shim_quantity: 0, shim: false, shims: 0 } : { mount_depth_inches: null }),
        },
      });
      return;
    }

    if (productType === "Vertical Blinds" && authoritativeV2 && field === "json:control_type") {
      onUpdateFields({
        lift_system: value === "Cordless Wand Operation" ? "Wand" : null,
        motor_type: null,
        remote_type: null,
        options_json: { ...clearMotorizationOptions(currentJson), control_type: value },
      });
      return;
    }

    if (productType === "Vertical Blinds" && authoritativeV2 && field === "json:stack_option") {
      const stack = typeof value === "string" ? value : null;
      onUpdateFields({
        options_json: {
          ...currentJson,
          stack_option: stack,
          draw_direction:
            stack === "Stack Left" ? "Left Draw" : stack === "Stack Right" ? "Right Draw" : null,
        },
      });
      return;
    }

    if (productType === "Faux Wood Blinds" && authoritativeV2 && currentJson.product_line === "SmartPrivacy" && ["mount_type", "valance", "json:smartprivacy_mount_fit", "json:smartprivacy_side_mount", "json:smartprivacy_valance_returns", "json:faux_blind_count"].includes(field)) {
      const options = {...currentJson};
      if (field.startsWith("json:")) options[field.slice(5)] = value;
      if (field === "mount_type") {
        options.smartprivacy_shim_layers = "0";
        options.smartprivacy_side_mount = "No";
        options.smartprivacy_bracket_installation = "Top Support";
        options.mount_depth_inches = null;
        options.smartprivacy_mount_fit = null;
        options.smartprivacy_valance_returns = null;
        options.smartprivacy_return_inches = null;
      }
      if (["valance", "json:smartprivacy_mount_fit"].includes(field)) {
        options.smartprivacy_valance_returns = null;
        options.smartprivacy_return_inches = null;
        options.smartprivacy_valance_width_inches = null;
        if (field === "valance" && value === "None" && options.smartprivacy_mount_fit === "Bracket Flush") options.smartprivacy_mount_fit = "Minimum Depth";
      }
      if (field === "json:smartprivacy_side_mount") options.smartprivacy_bracket_installation = "Top Support";
      if (field === "json:smartprivacy_valance_returns") options.smartprivacy_return_inches = null;
      if (field === "json:faux_blind_count") options.smartprivacy_valance_width_inches = null;
      onUpdateFields({...(!field.startsWith("json:") ? {[field]: value} : {}), options_json: options});
      return;
    }
    if (productType === "Wood Blinds" && authoritativeV2 && field === "json:wood_common_group") {
      onUpdateFields({options_json:{...currentJson,wood_common_group:value,wood_common_position:null,wood_common_gap_after:null,wood_valance_width_inches:null}});return;
    }
    if (productType === "Wood Blinds" && authoritativeV2 && ["mount_type", "valance", "json:wood_mount_fit", "json:side_mount_bracket", "json:wood_valance_returns", "json:faux_blind_count"].includes(field)) {
      const options = {...currentJson};
      if (field.startsWith("json:")) options[field.slice(5)] = value;
      if (field === "mount_type") {
        options.wood_shim_layers = "0";
        options.side_mount_bracket = "No";
        options.wood_bracket_installation = "Top Support";
        options.mount_depth_inches = null;
        options.wood_mount_fit = null;
        options.wood_valance_returns = null;
        options.wood_return_inches = null;
      }
      if (["valance", "json:wood_mount_fit"].includes(field)) {
        options.wood_valance_returns = null;
        options.wood_return_inches = null;
        options.wood_valance_width_inches = null;
        if (field === "valance" && value === "No Valance" && options.wood_mount_fit === "Bracket Flush") options.wood_mount_fit = "Minimum Depth";
      }
      if (field === "json:side_mount_bracket") options.wood_bracket_installation = "Top Support";
      if (field === "json:wood_valance_returns") options.wood_return_inches = null;
      if (field === "json:faux_blind_count") {
        options.wood_valance_width_inches = null;
        for(const key of Object.keys(options))if(key.startsWith("wood_cutout_")||key.startsWith("wood_keystone_")||key.startsWith("wood_common_")||key==="wood_matching_group")options[key]=null;
      }
      if(field==="valance"&&value==="No Valance")for(const key of Object.keys(options))if(key.startsWith("wood_keystone_"))options[key]=null;
      onUpdateFields({...(!field.startsWith("json:") ? {[field]: value} : {}), options_json: options});
      return;
    }

    if (productType === "Faux Wood Blinds" && authoritativeV2 && currentJson.product_line === "Ultimate" && field === "json:ultimate_common_group") {
      onUpdateFields({options_json:{...currentJson,ultimate_common_group:value,ultimate_common_position:null,ultimate_common_gap_after:null,ultimate_valance_width_inches:null}});return;
    }
    if (productType === "Faux Wood Blinds" && authoritativeV2 && currentJson.product_line === "Ultimate" && ["mount_type", "valance", "json:ultimate_mount_fit", "json:ultimate_side_mount", "json:ultimate_valance_returns", "json:faux_blind_count"].includes(field)) {
      const options = {...currentJson};
      if (field.startsWith("json:")) options[field.slice(5)] = value;
      if (field === "mount_type") {
        options.ultimate_shim_layers = "0";
        options.ultimate_side_mount = "No";
        options.ultimate_bracket_installation = "Top Support";
        options.mount_depth_inches = null;
        options.ultimate_mount_fit = null;
        options.ultimate_valance_returns = null;
        options.ultimate_return_inches = null;
      }
      if (["valance", "json:ultimate_mount_fit"].includes(field)) {
        options.ultimate_valance_returns = null;
        options.ultimate_return_inches = null;
        options.ultimate_valance_width_inches = null;
        if (field === "valance" && value === "None" && options.ultimate_mount_fit === "Bracket Flush") options.ultimate_mount_fit = "Minimum Depth";
      }
      if (field === "json:ultimate_side_mount") options.ultimate_bracket_installation = "Top Support";
      if (field === "json:ultimate_valance_returns") options.ultimate_return_inches = null;
      if (field === "json:faux_blind_count") {
        options.ultimate_valance_width_inches = null;
        for(const key of Object.keys(options))if(key.startsWith("ultimate_cutout_")||key.startsWith("ultimate_keystone_")||key.startsWith("ultimate_common_")||key==="ultimate_matching_group")options[key]=null;
      }
      if(field==="valance"&&value==="None")for(const key of Object.keys(options))if(key.startsWith("ultimate_keystone_"))options[key]=null;
      onUpdateFields({...(!field.startsWith("json:") ? {[field]: value} : {}), options_json: options});
      return;
    }

    if (
      productType === "Faux Wood Blinds" &&
      authoritativeV2 &&
      field === "json:product_line" &&
      !lotusFauxWood
    ) {
      const productLine = typeof value === "string" ? value : null;
      const productId = productLine === "SmartPrivacy" ? "smartprivacy_faux" : "faux_wood";
      const programId =
        productId === "smartprivacy_faux"
          ? "smartprivacy_faux_2in_and_2_1_2in_slats_cordless"
          : "faux_wood_2in_and_2_1_2in_slats_cordless";
      if (productLine) requestOpenOptionField("json:color");
      onUpdateFields({
        supplier: "Norman",
        material: '2" & 2 1/2" Slats Cordless',
        fabric: null,
        motor_type: null,
        remote_type: null,
        options_json: {
          ...Object.fromEntries(Object.entries(withoutProductColorDetails(currentJson)).filter(([key]) => !key.startsWith("smartprivacy_") && !key.startsWith("ultimate_"))),
          product_line: productLine,
          color: null,
          quote_lab_product_id: productId,
          catalog_product_id: productId,
          quote_lab_program_id: programId,
          catalog_program_id: programId,
          catalog_manufacturer: "Norman",
          faux_configuration_version: "faux-wood-v2",
          faux_blind_count: 1,
          faux_blind_1_width_inches: null,
          faux_blind_2_width_inches: null,
          faux_blind_3_width_inches: null,
          [ROLLER_MOTORIZATION_SELECTIONS_KEY]: [],
        },
      });
      return;
    }

    if (lotusFauxWood && field === "json:product_line") {
      const profile = lotusFauxWoodProgramProfileForCode(
        typeof value === "string" ? value : null,
      );
      if (!profile) return;
      onUpdateFields({
        supplier: "Lotus",
        options_json: {
          ...currentJson,
          quote_lab_program_id: profile.programId,
          catalog_program_id: profile.programId,
          ...lotusFauxWoodConfigurationForProgram(profile.programId),
        },
      });
      return;
    }

    if (
      productType === "Faux Wood Blinds" &&
      authoritativeV2 &&
      !lotusFauxWood &&
      field === "json:faux_blind_count"
    ) {
      const blindCount = Number(value);
      onUpdateFields({
        options_json: {
          ...currentJson,
          faux_blind_count: blindCount,
          ...(blindCount === 3
            ? {}
            : {
                faux_blind_1_width_inches: null,
                faux_blind_2_width_inches: null,
                faux_blind_3_width_inches: null,
              }),
        },
      });
      return;
    }

    if (
      lotusFauxWood &&
      authoritativeV2 &&
      field === "json:lotus_blind_count"
    ) {
      const blindCount = Number(value);
      onUpdateFields({
        options_json: {
          ...currentJson,
          lotus_blind_count: blindCount,
          lotus_split_configuration_version: blindCount === 2 ? LOTUS_TWO_BLIND_VERSION : null,
          lotus_blind_widths_inches: null,
          ...(blindCount === 3
            ? {}
            : {
                lotus_blind_1_width_inches: null,
                lotus_blind_2_width_inches: null,
                lotus_blind_3_width_inches: null,
              }),
        },
      });
      return;
    }

    if (supportsMtsProductColorSearch(productType, field, currentJson) && emptyValue) {
      let nextJson = withoutProductColorDetails(currentJson);
      const jsonKey = getJsonFieldKey(field);
      if (jsonKey) {
        nextJson = { ...nextJson, [jsonKey]: null };
      }
      onUpdateFields({
        ...(field === "fabric" ? { fabric: null } : {}),
        options_json: nextJson,
      });
      return;
    }

    const dependentProductColorField = getDependentProductColorField(productType, field);
    if (dependentProductColorField) {
      if (!emptyValue) requestOpenOptionField(dependentProductColorField);

      let nextJson = withJsonField(withoutProductColorDetails(currentJson), field, value);
      if (productType === "Roman Shades" && field === "json:roman_fabric_category") {
        nextJson = { ...nextJson, banding_color: null };
      }
      const dependentJsonKey = getJsonFieldKey(dependentProductColorField);
      if (dependentJsonKey) {
        nextJson = { ...nextJson, [dependentJsonKey]: null };
      }

      onUpdateFields({
        ...(getJsonFieldKey(field) ? {} : { [field]: value }),
        ...(dependentProductColorField === "fabric" ? { fabric: null } : {}),
        options_json: nextJson,
      });
      return;
    }

    setFieldValue(field, value, design, onUpdate);

    if (
      productType === "Roman Shades" &&
      field === "fabric" &&
      typeof value === "string" &&
      !stringOption(currentJson, PRODUCT_COLOR_ID_DETAIL)
    ) {
      const category = getRomanFabricCategoryForColor(value);
      if (category && currentJson.roman_fabric_category !== category) {
        onUpdate("options_json", { ...currentJson, roman_fabric_category: category });
      }
    }
  };

  const commitOptionUpdate = (field: string, value: unknown) => {
    handleUpdate(field, value);
    const requestedField = requestedOpenOptionFieldRef.current;
    setOpenOptionField(requestedField === undefined ? null : requestedField);
  };

  useEffect(() => {
    if (productType !== "Roman Shades" || !design?.fabric) return;
    const currentJson = (design.options_json as Record<string, unknown>) || {};
    if (stringOption(currentJson, PRODUCT_COLOR_ID_DETAIL)) return;

    const canonicalFabric = getRomanFabricCanonicalLabel(design.fabric);
    const category =
      getRomanFabricCategoryForColor(design.fabric) || getRomanFabricCategoryName(design.fabric);

    if (canonicalFabric && canonicalFabric !== design.fabric) {
      onUpdate("fabric", canonicalFabric);
    }

    if (category && currentJson.roman_fabric_category !== category) {
      onUpdate("options_json", { ...currentJson, roman_fabric_category: category });
    }
  }, [productType, design?.fabric, design?.options_json, onUpdate]);

  const optionsJson = (design?.options_json as Record<string, unknown>) || {};
  const getGridOptions = (): GridOption[] => {
    switch (productType) {
      case "SmartFold Shades": {
        const fabricCode = String(optionsJson.fabric_color_code ?? "");
        const louise = ["F1708", "F1709", "F1710", "F1711"].includes(fabricCode);
        const tallLouise = louise && measurementToInches(_lineItem.height_whole, _lineItem.height_fraction) > 72;
        const premiumHem=optionsJson.premium_hem_bar === "Yes";
        const curved=design?.valance === "Curved Fascia";
        const wrapped=curved && optionsJson.smartfold_fascia_style === "Fabric-Wrapped";
        const styleChoice=(key:string,label:string,options:readonly string[]):GridOption=>({key,label,field:`json:${key}`,type:"select",options});
        const styleOptions:GridOption[]=fabricCode ? [
          ...(design?.lift_system === "Motorized" && design?.motor_type === "AutoWand" ? [styleChoice("smartfold_wand_length","AutoWand Length",SMARTFOLD_WAND_LENGTHS),styleChoice("smartfold_wand_color","AutoWand Color",SMARTFOLD_WAND_COLORS)]:[]),
          ...(SMARTFOLD_FABRICS.find(f=>f.code===fabricCode)?.collection === "Impressions" ? [styleChoice("smartfold_fabric_pattern","Fabric Pattern",["Standard","Reverse"])] : []),
          styleChoice("smartfold_hardware_color","Hardware Color",["Default",...SMARTFOLD_HARDWARE_COLORS]),
          styleChoice("smartfold_hem_style","Hem-Bar Style",["Fabric-Wrapped","Plain"]),
          styleChoice("smartfold_hem_color",premiumHem?"Premium Hem-Bar Finish":"Hem-Bar Color",premiumHem?SMARTFOLD_PREMIUM_HEM_COLORS:["Default",...SMARTFOLD_HEM_COLORS]),
          ...(!premiumHem && optionsJson.smartfold_hem_style !== "Plain" ? [styleChoice("smartfold_hem_end_cap","Hem-Bar End Caps",["Default",...SMARTFOLD_END_CAP_COLORS])] : []),
          ...(curved?[styleChoice("smartfold_fascia_style","Curved Fascia Style",["Plain","Fabric-Wrapped"])]:[]),
          ...(design?.valance === "Square Fascia" || (curved&&!wrapped) ? [styleChoice("smartfold_fascia_color","Fascia Color",["Default",...SMARTFOLD_FASCIA_COLORS])] : []),
          ...(wrapped?[styleChoice("smartfold_fascia_end_cap","Fascia End Caps",["Default",...SMARTFOLD_END_CAP_COLORS])]:[]),
          ...(wrapped || /inch Fabric/.test(String(design?.valance)) ? [styleChoice("smartfold_valance_fabric_code","Valance Fabric Override",["Default",...SMARTFOLD_FABRICS.map(f=>f.code)])]:[]),
          ...(design?.valance === "Modern Wood" ? [styleChoice("smartfold_wood_valance_color","Wood Valance Finish",SMARTFOLD_WOOD_VALANCE_COLORS)]:[]),
          ...(design?.lift_system === "Continuous Cord Loop" ? [styleChoice("smartfold_chain_color","Chain Color",["Default",...SMARTFOLD_CHAIN_COLORS]),
            {key:"chain_length",label:"Custom Chain Length",field:"json:smartfold_chain_length",type:"number",min:0.125,max:280,step:"0.125",unit:"in",placeholder:"Default"} as GridOption,
            {key:"chain_unobstructed",label:"Unobstructed Below Tension Device",field:"json:smartfold_chain_unobstructed",type:"buttons",options:["No","Yes"]} as GridOption]:[]),
        ] : [];
        const common=!!optionsJson.smartfold_common_valance_id && optionsJson.smartfold_common_valance_id !== "None";
        const hasValance=!!design?.valance && design.valance !== "No Valance";
        const hasReturns=optionsJson.smartfold_valance_returns && optionsJson.smartfold_valance_returns !== "None";
        const keystone=/Keystone/.test(String(optionsJson.smartfold_valance_joinery));
        const sfAtGaps=optionsJson.smartfold_keystone_layout === "At Gaps Between Shades";
        const sfSavedCommon=smartfoldSavedCommonValanceForDisplay(optionsJson,design?.quote_v2_selection,measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),_lineItem.quantity).smartfold_common_valance_v1 as {gaps?:number[]}|undefined;
        const sfGapIndexes=(sfSavedCommon?.gaps??[]).slice(0,-1).flatMap((gap,i)=>gap>0?[i+1]:[]);
        const valanceOptions:GridOption[]=hasValance ? [
          {key:"valance_width",label:"Custom Valance Width",field:"json:smartfold_valance_width",type:"number",min:0.125,step:"0.125",unit:"in",placeholder:"Default"},
          ...((design?.mount_type === "Outside Mount" || design?.mount_type === "Semi-Inside Mount") && (design.valance === "Modern Wood" || /inch Fabric/.test(String(design.valance))) ? [styleChoice("smartfold_valance_returns","Valance Returns",SMARTFOLD_RETURNS)] : []),
          ...(hasReturns?[{key:"valance_return_size",label:design?.mount_type === "Outside Mount"?"Extra Return Length":"Custom Return Length",field:"json:smartfold_valance_return_size",type:"number",min:design?.mount_type === "Outside Mount"?0.125:design.valance === "8-inch Fabric"?1.125:0.5,max:design?.mount_type === "Outside Mount"?1:4.5,step:"0.125",unit:"in",placeholder:"Default"} as GridOption]:[]),
          styleChoice("smartfold_valance_joinery","Valance Joinery",SMARTFOLD_JOINERY),
          ...(keystone?[styleChoice("smartfold_keystone_count","Keystone Count",["1","2","3"])]:[]),
          ...(keystone||common?[styleChoice("smartfold_keystone_layout","Splice Locations",["Equally Spaced",...(keystone?["Custom"]:[]),...(common?["At Gaps Between Shades"]:[])])]:[]),
          ...(keystone && optionsJson.smartfold_keystone_layout === "Custom"?Array.from({length:Math.min(3,Math.max(1,Number(optionsJson.smartfold_keystone_count)||1))},(_,i)=>({key:`keystone_${i+1}`,label:`Keystone ${i+1} from Left`,field:`json:smartfold_keystone_location_${i+1}`,type:"number",min:18,step:"0.125",unit:"in"} as GridOption)):[]),
          ...(sfAtGaps?[
            {key:"splice_span_offset",label:"First Shade Offset from Valance Left",field:"json:smartfold_splice_span_offset",type:"number",step:"0.0625",unit:"in",placeholder:"Required if widths differ"} as GridOption,
            ...sfGapIndexes.map(i=>({key:`gap_joint_${i}`,label:`Joint in Gap ${i} from Valance Left`,field:`json:smartfold_keystone_location_${i}`,type:"number",min:0,step:"0.0625",unit:"in"} as GridOption)),
          ]:[]),
        ]:[];
        const motorOptions: GridOption[] = design?.lift_system === "Motorized" ? [
          { key: "motor_type", label: "Power Source", field: "motor_type", type: "select", options: ["Norman Smart Rechargeable Battery (AC Charger)", "Norman Smart AC Adapter", "Norman Smart DC Low Voltage", "AutoWand"] },
          ...(design.motor_type !== "AutoWand" ? [
            { key: "remote", label: "Remote", field: "remote_type", type: "select", options: ROMAN_REMOTES_NORMAN } as GridOption,
            { key: "hub", label: "Hub Required", field: "json:hub_required", type: "yes-no", noFirst: true } as GridOption,
          ] : []),
        ] : [];
        return [
          { key: "mount", label: "Mount", field: "mount_type", type: "buttons", options: ["Inside Mount", "Semi-Inside Mount", "Outside Mount"] },
          { key: "installation", label: "Mounting Method", field: "json:smartfold_installation", type: "select", options: design?.mount_type === "Outside Mount" ? [SMARTFOLD_INSTALLATIONS[1]] : SMARTFOLD_INSTALLATIONS },
          { key: "fabric", label: "Fabric", field: "fabric", type: "select", options: [] },
          { key: "lift", label: "Lift System", field: "lift_system", type: "select", options: tallLouise ? ["Continuous Cord Loop", "Motorized"] : ["PrecisionLift Cordless", "Continuous Cord Loop", "Motorized"] },
          { key: "fold", label: "Fold Size", field: "json:fold_size", type: "buttons", options: ["6", "7", "8"] },
          { key: "valance", label: "Valance", field: "valance", type: "select", options: tallLouise ? ["6-inch Fabric", "8-inch Fabric"] : ["No Valance", "Curved Fascia", "Square Fascia", "Modern Wood", "4.5-inch Fabric", "6-inch Fabric", "8-inch Fabric"] },
          design?.mount_type !== "Inside Mount"
            ? { key: "light_guard", label: "Basic Light Guard", field: "json:basic_light_guard", type: "buttons", options: ["No"] }
            : { key: "light_guard", label: "Basic Light Guard", field: "json:basic_light_guard", type: "yes-no", noFirst: true },
          ...(optionsJson.basic_light_guard === "Yes" ? [{ key:"light_guard_color",label:"Light Guard Color",field:"json:smartfold_light_guard_color",type:"select",options:SMARTFOLD_LIGHT_GUARD_COLORS } as GridOption] : []),
          ...(design?.mount_type === "Inside Mount" && optionsJson.basic_light_guard === "Yes" ? [
            {key:"light_guard_recess",label:"Light Guard Recess Arrangement",field:"json:smartfold_light_guard_recess",type:"select",options:["Fully Recessed","Partial Projection"]} as GridOption,
            ...(optionsJson.smartfold_light_guard_recess === "Fully Recessed" ? [{key:"full_recess_depth",label:"Available Full-Assembly Recess Depth",field:"json:smartfold_full_recess_depth_inches",type:"number",min:0,step:"0.0625",unit:"in"} as GridOption]:[]),
          ]:[]),
          ...(design?.mount_type === "Inside Mount" && ["Curved Fascia","Square Fascia"].includes(design.valance || "") && optionsJson.basic_light_guard !== "Yes" ? [
            {key:"fascia_recess",label:"Fascia Recess Arrangement",field:"json:smartfold_fascia_recess",type:"select",options:["Fully Recessed","Partial Projection"]} as GridOption,
            ...(optionsJson.smartfold_fascia_recess === "Fully Recessed" ? [{key:"fascia_recess_depth",label:"Available Fascia Assembly Recess Depth",field:"json:smartfold_fascia_recess_depth_inches",type:"number",min:0,step:"any",unit:"in"} as GridOption]:[]),
          ]:[]),
          { key: "hem", label: "Premium Hem Bar", field: "json:premium_hem_bar", type: "yes-no", noFirst: true },
          { key:"hold_down",label:"Hold-Downs",field:"json:smartfold_hold_down",type:"select",options:SMARTFOLD_HOLD_DOWNS },
          ...(optionsJson.smartfold_hold_down === "Magnetic" ? [{key:"magnet_color",label:"Magnet Catch Color",field:"json:smartfold_magnet_color",type:"select",options:SMARTFOLD_MAGNET_COLORS} as GridOption] : []),
          ...(magneticHoldDownActive("smartfold",optionsJson)?MAGNET_CLEARANCE_FIELDS.map(([key,label,min])=>({key,label:`${label} (minimum ${min} inches)`,field:`json:${key}`,type:"number",min:0,step:"any",unit:"in"} as GridOption)):[]),
          ...(/cordless/i.test(String(design?.lift_system)) ? [{key:"pole",label:"Additional Pole per Shade",field:"json:smartfold_pole",type:"select",options:SMARTFOLD_POLES} as GridOption] : []),
          { key: "shim", label: "Shim Layers", field: "json:smartfold_shim_layers", type: "buttons", options: ["0", "1", "2", "3"] },
          {key:"full_fold",label:"Full Fold Required",field:"json:full_fold_required",type:"buttons",options:["No","Yes"]},
          ...styleOptions,
          ...valanceOptions,
          styleChoice("smartfold_side_by_side_id","Side-by-Side Group",["None",...Array.from({length:50},(_,i)=>`Group ${i+1}`)]),
          styleChoice("smartfold_common_valance_id","Common Valance Group",["None",...Array.from({length:50},(_,i)=>`Valance ${i+1}`)]),
          ...(common?[{key:"common_position",label:"Shade Position from Left",field:"json:smartfold_common_position",type:"number",min:1,max:4,step:"1"} as GridOption,{key:"common_gap",label:"Gap After This Shade",field:"json:smartfold_common_gap_after",type:"number",min:0,max:24,step:"0.125",unit:"in"} as GridOption]:[]),
          ...(/cord.*loop/i.test(String(design?.lift_system)) ? [{key:"control_side",label:"Control Side",field:"json:control_side",type:"buttons",options:["Left","Right"]} as GridOption] : []),
          ...motorOptions,
        ];
      }
      case "Palladian Shelf":
        return [
          { key: "mount", label: "Mount", field: "mount_type", type: "buttons", options: ["Inside Mount"] },
          { key: "depth", label: "Shelf Depth", field: "json:shelf_depth", type: "number", min: 2, max: 4, step: "0.125", unit: "in" },
          { key: "product", label: "Accompanying Product", field: "json:accompanying_product_id", type: "select", options: ["none", ...PALLADIAN_WITH_PRODUCT_IDS] },
          { key: "basis", label: "Shelf measurements", field: "json:shelf_measurement_basis", type: "select", options: optionsJson.accompanying_product_id === "none" ? ["Custom"] : ["Default", "Custom"] },
          { key: "load", label: "Supported shade weight", field: "json:shelf_supported_weight_lbs", type: "number", min: 0, max: 50, step: "0.1", unit: "lb" },
          { key: "color", label: "Shelf Color", field: "json:color", type: "select", options: PALLADIAN_COLORS },
        ];
      case "Roller Shades": {
        const liftSystem = getFieldValue(design, "lift_system");
        const shadeType = getFieldValue(design, "shade_type");
        const pricingOptions = rollerPricingOptions(design);
        const application = stringOption(pricingOptions, "roller_application");
        const premiumHardware = getFieldValue(design, "json:premium_hardware");
        const rollerComponentCount = Number(
          application === "LightGuard 360 with T-Post"
            ? (design?.options_json as Record<string, unknown> | null)
                ?.lightguard_360_shade_count
            : (design?.options_json as Record<string, unknown> | null)?.coupled_shade_count,
        );
        const rollerFacets = collectsV2PricingFields
          ? getRollerV2UiFacets({
              application,
              couplingArrangement: getFieldValue(design, "json:coupling_arrangement"),
              componentCount: rollerComponentCount,
              topTreatment: stringOption(pricingOptions, "top_treatment_class"),
            })
          : null;
        const options: GridOption[] = [
          {
            key: "mount",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: ROLLER_MOUNT_TYPES,
          },
          {
            key: "shade_type",
            label: "Shade Type",
            field: "shade_type",
            type: "buttons",
            options: ROLLER_SHADE_TYPES,
          },
          {
            key: "fabric",
            label: "Fabric",
            field: "fabric",
            type: "select",
            options: getMtsRollerFabricCollections(),
          },
          {
            key: "lift",
            label: "Control Type",
            field: "lift_system",
            type: "buttons",
            options: motorizationEligibleControlOptions(
              rollerFacets?.liftSystems ?? ROLLER_LIFT_SYSTEMS,
              motorizationEligibility,
            ),
          },
          {
            key: "valance",
            label: "Valance",
            field: "valance",
            type: "select",
            options:
              authoritativeV2 && application?.startsWith("LightGuard 360")
                ? (["No Valance"] as readonly string[])
                : ROLLER_VALANCES,
          },
          {
            key: "hem_bar",
            label: "Hem Bar",
            field: "json:hem_bar",
            type: "buttons",
            options: ROLLER_HEM_BARS,
          },
          {
            key: "light_guard_rails",
            label: "Light Guard Rails",
            field: "json:light_guard_rails",
            type: "yes-no",
            noFirst: true,
          },
          {
            key: "roll_type",
            label: "Roll Type",
            field: "json:roll_type",
            type: "buttons",
            options: ROLLER_ROLL_TYPES,
          },
          {
            key: "premium_hardware",
            label: "Premium Hardware",
            field: "json:premium_hardware",
            type: "yes-no",
            noFirst: true,
          },
        ];

        if (authoritativeV2) {
          options.splice(1, 0, {
            key: "roller_application",
            label: "Application",
            field: "json:roller_application",
            type: "select",
            options: ROLLER_APPLICATIONS,
          });
          options.push(
            {
              key: "top_treatment_class",
              label: "Top Treatment Class",
              field: "json:top_treatment_class",
              type: "select",
              options: application?.startsWith("LightGuard 360")
                ? (["LightGuard 360 Housing"] as readonly string[])
                : ROLLER_TOP_TREATMENT_CLASSES.filter(
                    (choice) => choice !== "LightGuard 360 Housing",
                  ),
            },
          );
          if (
            application?.includes("Coupled") ||
            shadeType === "Coupled Shades" ||
            (application === "LightGuard 360 with T-Post" && rollerComponentCount === 2)
          ) {
            options.push({
              key: "coupling_arrangement",
              label: "Coupling Arrangement",
              field: "json:coupling_arrangement",
              type: "select",
              options: ROLLER_COUPLING_ARRANGEMENTS,
            });
          }
        }

        if (shadeType === "Coupled Shades") {
          options.push({
            key: "coupled_shade_count",
            label: "Coupled Shade Count",
            field: "json:coupled_shade_count",
            type: "buttons",
            options: ["2", "3", "4"],
          });
        }

        if (shadeType === "LightGuard 360 with T-Post") {
          options.push({
            key: "lightguard_360_shade_count",
            label: "LightGuard 360 Shade Count",
            field: "json:lightguard_360_shade_count",
            type: "buttons",
            options: ["2", "3", "4"],
          });
        }

        if (
          authoritativeV2 &&
          Number.isInteger(rollerComponentCount) &&
          rollerComponentCount >= 2 &&
          rollerComponentCount <= 4
        ) {
          for (let componentIndex = 1; componentIndex <= rollerComponentCount; componentIndex += 1) {
            options.push({
              key: `roller_component_width_${componentIndex}`,
              label: `Shade ${componentIndex} Width`,
              field: `json:roller_component_width_${componentIndex}`,
              type: "number",
              min: 1,
              max: 250,
              step: "0.0625",
              unit: '"',
            });
          }
          if (rollerComponentCount === 3) {
            options.push({
              key: "roller_coupled_grouping",
              label: "Three-Shade Coupled Pair",
              field: "json:roller_coupled_grouping",
              type: "buttons",
              options: [
                "Coupled Left / Single Right",
                "Single Left / Coupled Right",
              ] as const,
            });
          }
        }

        if (premiumHardware === "Yes") {
          options.push({
            key: "premium_hardware_color",
            label: "Premium Color",
            field: "json:premium_hardware_color",
            type: "select",
            options: ROLLER_PREMIUM_HARDWARE_COLORS,
          });
        }

        if (liftSystem === "Continuous Cord Loop") {
          options.push({
            key: "control_side",
            label: "Control Side (from inside the room)",
            field: "json:control_side",
            type: "buttons",
            options: ["Left", "Right"],
          });
          options.push({
            key: "cord_loop_release",
            label: "Cord Loop Release",
            field: "json:cord_loop_release",
            type: "buttons",
            options: ROLLER_CORD_LOOP_RELEASES,
          });
        }

        if (liftSystem === "Motorized") {
          if (collectsV2PricingFields) {
            options.push({
              key: "power_configuration",
              label: "Motor / Power System",
              field: "json:power_configuration",
              type: "select",
              options: rollerFacets?.powerConfigurations ?? ROLLER_POWER_CONFIGURATIONS,
            });
          } else {
            options.push({
              key: "motor_type",
              label: "Motor Type",
              field: "motor_type",
              type: "select",
              options: ROLLER_MOTOR_TYPE_OPTIONS,
            });
          }
        }

        return options;
      }

      case "Roman Shades": {
        // Mirrors the Norman Roman Shades order form flow — see
        // docs/norman-roman-shades-order-map.md for the cascade source.
        const opts = (design?.options_json as Record<string, unknown>) || {};
        const mountType = getFieldValue(design, "mount_type");
        const shadeType = getFieldValue(design, "shade_type");
        const controlType = getFieldValue(design, "lift_system");
        const foldStyle = String(opts.fold_style || "");
        const fabricCategory = String(opts.roman_fabric_category || "");
        const fabricOrientation = String(opts.fabric_orientation || "");
        const chainType = String(opts.chain_type || "");
        const poles = String(opts.poles || "");
        const powerSource = getFieldValue(design, "motor_type");
        const valance = getFieldValue(design, "valance");
        const holdDowns = String(opts.hold_downs || "");
        const isDayNight = shadeType === "Day & Night";
        const isCommonValance = shadeType === "Common Valance";
        const isChainControl =
          controlType === "Continuous Cord Loop" || controlType === "SmartRelease";

        const options: GridOption[] = [
          {
            key: "mount",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: ROMAN_MOUNT_TYPES,
          },
          {
            key: "shade_type",
            label: "Shade Type",
            field: "shade_type",
            type: "buttons",
            options: ROMAN_SHADE_TYPES,
          },
          {
            key: "control",
            label: "Control Type",
            field: "lift_system",
            type: "buttons",
            options: motorizationEligibleControlOptions(
              ROMAN_LIFT_SYSTEMS,
              motorizationEligibility,
            ),
          },
        ];

        if (authoritativeV2 && mountType === "Inside Mount") {
          options.push({key:"roman_mount_fit",label:"Recess Arrangement",field:"json:roman_mount_fit",type:"buttons",options:["Semi Inside","Flush Inside"]});
          options.push({key:"mount_depth_inches",label:"Mounting Depth",field:"json:mount_depth_inches",type:"number",min:0,max:30,step:"0.0625",unit:'"'});
        }

        // Chain controls — Continuous Cord Loop and SmartRelease only.
        if (isChainControl) {
          if (authoritativeV2 && controlType === "Continuous Cord Loop") {
            options.push({
              key: "headrail_size",
              label: "Headrail Size",
              field: "json:headrail_size",
              type: "buttons",
              options: ['1 1/2" Headrail', '2" Headrail'] as const,
            });
          }
          options.push({
            key: "chain_type",
            label: "Chain Type",
            field: "json:chain_type",
            type: "buttons",
            options: ROMAN_CHAIN_TYPES,
          });
          if (chainType === "Standard (Plastic)") {
            options.push({
              key: "chain_color",
              label: "Chain Color",
              field: "json:chain_color",
              type: "buttons",
              options: ROMAN_CHAIN_COLORS,
            });
          }
          if (!authoritativeV2 || shadeType !== "Common Valance") options.push({
            key: "chain_location",
            label: "Chain Location (from inside the room)",
            field: "json:chain_location",
            type: "buttons",
            options: ROMAN_CHAIN_LOCATIONS,
          });
          if (authoritativeV2) {
            options.push({key:"roman_chain_length",label:"Custom Chain Length",field:"json:roman_chain_length",type:"number",min:0.125,max:280,step:"0.125",unit:"in",placeholder:"Default"} as GridOption);
            options.push({key:"roman_chain_unobstructed",label:"Unobstructed Below Tension Device",field:"json:roman_chain_unobstructed",type:"buttons",options:["No","Yes"]});
          } else {
            const standardOnly=controlType === "Continuous Cord Loop" && mountType === "Inside Mount";
            options.push({key:"chain_length",label:"Chain Length",field:"json:chain_length",type:"select",options:standardOnly?["Standard"]:ROMAN_CHAIN_LENGTHS});
          }
        }

        if (authoritativeV2 && mountType === "Outside Mount" && !isDayNight) options.push({key:"roman_shim_layers",label:"Shim Layers per Bracket",field:"json:roman_shim_layers",type:"select",options:["0","1","2","3"]});

        // Cordless pole options.
        if (controlType === "Cordless") {
          options.push({
            key: "poles",
            label: "Poles",
            field: "json:poles",
            type: "select",
            options: ROMAN_POLE_OPTIONS,
          });
          if (authoritativeV2 && poles && poles !== "None") options.push({key:"roman_pole_total_quantity",label:"Total Poles or Attachments for This Line",field:"json:roman_pole_total_quantity",type:"number",min:1,max:2*(isCommonValance?2:1)*(_lineItem.quantity||1),step:"1",placeholder:String(opts.roman_pole_quantity?Number(opts.roman_pole_quantity)*(isCommonValance?2:1)*(_lineItem.quantity||1):1)});
          if (poles === "Pole with Attachment") {
            options.push({
              key: "pole_length",
              label: "Pole Length",
              field: "json:pole_length",
              type: "buttons",
              options: ROMAN_POLE_LENGTHS,
            });
          }
        }

        // Motorization — power source drives which remotes/hubs apply.
        if (controlType === "Motorized") {
          options.push({
            key: "motor_type",
            label: "Power Source",
            field: "motor_type",
            type: "select",
            options: ROMAN_POWER_SOURCES,
          });
          if (powerSource && powerSource !== "AutoWand") {
            const isAutomate = ROMAN_AUTOMATE_POWER_SOURCES.has(powerSource);
            options.push({
              key: "remote_type",
              label: isAutomate ? "Remote / Wall Switch" : "Remote Type",
              field: "remote_type",
              type: "select",
              options: isAutomate ? ROMAN_REMOTES_AUTOMATE : ROMAN_REMOTES_NORMAN,
            });
            options.push({
              key: "hub_required",
              label: "Hub Required",
              field: "json:hub_required",
              type: "yes-no",
              noFirst: true,
            });
          }
        }

        if (authoritativeV2 && controlType === "Motorized" && powerSource) {
          const wand=powerSource === "AutoWand", automate=ROMAN_AUTOMATE_POWER_SOURCES.has(powerSource);
          const quantity=Math.max(1,_lineItem.quantity ?? 1), motors=quantity*(isDayNight || shadeType === "Common Valance"?2:1);
          const number=(key:string,label:string,max=999,min=0):GridOption=>({key,label,field:`json:${key}`,type:"number",min,max,step:"1"});
          const choice=(key:string,label:string,values:readonly string[]):GridOption=>({key,label,field:`json:${key}`,type:"select",options:values});
          if(wand) {
            options.push(choice("roman_wand_length","AutoWand Length",ROMAN_WAND_LENGTHS),choice("roman_wand_color","AutoWand Color",["White","Cottage White","Black"]),number("roman_extra_charging_kits","Extra Charging Kits for This Line",quantity),number("roman_extension_cables","Extension Cables for This Line",motors));
            if(Number(optionsJson.roman_extension_cables)>0)options.push(choice("roman_extension_color","Extension Cable Color",["White","Black"]));
          } else {
            options.push(number("roman_repeaters","Repeaters for This Line",automate?2:5),number("roman_motor_network","Motor Network",999,1));
            if(design?.remote_type) options.push(number("roman_remote_quantity","Remotes for This Line"),number("roman_remote_channel","Shade Remote Channel",automate && /15.Channel/.test(design.remote_type)?15:5,1));
            options.push({key:"existing_remote_work_order_number",label:"Existing Remote Work Order",field:"json:existing_remote_work_order_number",type:"text"});
            if(/SmartDial/.test(design?.remote_type || ""))options.push(number("roman_color_ring_sets","Extra Four-Color Ring Sets"));
            if(/Low Voltage|12V/i.test(powerSource))options.push(number("roman_extra_harnesses","Extra DC Harnesses for This Line"));
            if(!automate && /Rechargeable/i.test(powerSource))options.push(number("roman_extra_charging_kits","Extra Charging Kits for This Line",quantity));
            if(!automate && /Rechargeable|AC Adapter/i.test(powerSource))options.push(number("roman_extension_cables","Extension Cables for This Line"));
            if(automate && /ARC|Rechargeable/i.test(powerSource))options.push({key:"roman_solar_panel",label:"Solar Panel for Each Motor",field:"json:roman_solar_panel",type:"yes-no",noFirst:true});
          }
        }

        // Shade style filters the available fabric collections.
        options.push({
          key: "fold_style",
          label: "Shade Style",
          field: "json:fold_style",
          type: "select",
          options: getRomanFoldStylesFor(shadeType),
        });
        if (authoritativeV2) {
          options.push({
            key: "fabric_orientation",
            label: "Fabric Orientation",
            field: "json:fabric_orientation",
            type: "buttons",
            options: romanFabricConstructionChoices(opts.fabric_color_code,foldStyle,fabricOrientation).orientations,
          });
          options.push({
            key: "seaming",
            label: "Seaming",
            field: "json:seaming",
            type: "select",
            options: romanFabricConstructionChoices(opts.fabric_color_code,foldStyle,fabricOrientation).seams,
          });
        }
        options.push({
          key: "roman_fabric_category",
          label: "Fabric Category",
          field: "json:roman_fabric_category",
          type: "select",
          options: getRomanFabricCategoryNamesFor(foldStyle, shadeType),
        });
        options.push({
          key: "roman_fabric_color",
          label: isDayNight ? "Front Shade Fabric" : "Fabric Color",
          field: "fabric",
          type: "select",
          options: [] as readonly string[],
        });

        if (authoritativeV2 && (foldStyle === "Edge Banded" || foldStyle === "Ribbon Banded")) {
          options.push({key:"roman_banding_layout",label:"Banding Layout",field:"json:roman_banding_layout",type:"buttons",options:["Side Border","Wrapped Border"]});
          options.push({
            key: "banding_color",
            label: foldStyle === "Ribbon Banded" ? "Ribbon Tape Color" : "Edge Band Color",
            field: "json:banding_color",
            type: "select",
            options:
              foldStyle === "Ribbon Banded"
                ? ROMAN_RIBBON_TAPE_COLORS
                : getRomanFabricColorsForCategory(fabricCategory).filter(
                    (color) =>
                      !stringOption(opts, PRODUCT_COLOR_CODE_DETAIL) ||
                      !color
                        .toUpperCase()
                        .startsWith(
                          `${stringOption(opts, PRODUCT_COLOR_CODE_DETAIL)!.toUpperCase()} `,
                        ),
                  ),
          });
        }

        // Day & Night adds the back roller shade.
        if (isDayNight) {
          options.push({
            key: "back_fabric",
            label: "Back Shade Fabric",
            field: "json:back_fabric",
            type: "select",
            options: authoritativeV2 ? romanCurrentRearCollections : ROMAN_BACK_SHADE_FABRICS,
          });
          if (authoritativeV2 && String(opts.back_fabric || "")) {
            options.push({
              key: "back_fabric_color",
              label: "Back Shade Color",
              field: "json:back_fabric_color",
              type: "select",
              options: [] as readonly string[],
            });
          }
          options.push({
            key: "back_hem_bar",
            label: "Back Shade Hem Bar",
            field: "json:back_hem_bar",
            type: "buttons",
            options: ROMAN_BACK_HEM_BARS,
          });
        }

        // Valance — Common Valance shades must have one (Norman forces Yes).
        const valanceChoices = isCommonValance
          ? (["Fabric Valance"] as readonly string[])
          : ROMAN_VALANCES;
        options.push({
          key: "valance",
          label: "Valance",
          field: "valance",
          type: "select",
          // Keep legacy stored values selectable so old quotes still render.
          options:
            valance && !valanceChoices.includes(valance)
              ? ([...valanceChoices, valance] as readonly string[])
              : valanceChoices,
        });
        if (authoritativeV2 || valance === "Fabric Valance") {
          options.push({
            key: "valance_returns",
            label: "Valance Returns",
            field: "json:valance_returns",
            type: "select",
            options: authoritativeV2
              ? romanReturnOptions(mountType, valance, opts.fabric_collection ?? opts.roman_fabric_category, opts.fabric_color_code)
              : mountType === "Outside Mount" ? ROMAN_VALANCE_RETURNS_OUTSIDE : ROMAN_VALANCE_RETURNS_INSIDE,
          });
        }

        if (authoritativeV2 && isCommonValance) {
          options.push(
            {
              key: "common_valance_panel_1_width",
              label: "Left Panel Width",
              field: "json:common_valance_panel_1_width",
              type: "number",
              min: 1,
              max: 144,
              step: "0.0625",
              unit: '"',
            },
            {
              key: "common_valance_panel_2_width",
              label: "Right Panel Width",
              field: "json:common_valance_panel_2_width",
              type: "number",
              min: 1,
              max: 144,
              step: "0.0625",
              unit: '"',
            },
            {
              key: "common_valance_gap",
              label: "Panel Gap",
              field: "json:common_valance_gap",
              type: "number",
              min: 0.125,
              max: 6,
              step: "0.0625",
              unit: '"',
            },
          );
        }

        options.push({
          key: "lining",
          label: "Lining",
          field: "json:lining",
          type: "buttons",
          options: ROMAN_LININGS,
        });

        // Hold downs are an outside-mount option (magnetic catch).
        if (mountType === "Outside Mount") {
          options.push({
            key: "hold_downs",
            label: "Hold Down Brackets",
            field: "json:hold_downs",
            type: "buttons",
            options: ROMAN_HOLD_DOWNS,
          });
          if (holdDowns === "Magnetic") {
            options.push({
              key: "magnet_color",
              label: "Magnet Catch Color",
              field: "json:magnet_color",
              type: "select",
              options: ROMAN_MAGNET_COLORS,
            });
          }
        }

        if (authoritativeV2) {
          if (romanFabricPatternOptions(opts.fabric_color_code).includes("Reverse")) {
            options.push({key:"roman_fabric_pattern",label:"Fabric Pattern",field:"json:roman_fabric_pattern",type:"buttons",options:["Standard","Reverse"]});
          }
          options.push({
            key: "side_by_side",
            label: "Side-by-Side Match",
            field: "json:side_by_side",
            type: "yes-no",
            noFirst: true,
          });
        }

        return options;
      }

      case "Honeycomb Shades": {
        // Mirrors the Norman Portrait Honeycomb order form flow — see
        // docs/norman-honeycomb-order-map.md for the cascade source.
        const mountType = getFieldValue(design, "mount_type");
        const honeycombOptions = (design?.options_json as Record<string, unknown>) || {};
        const application = String(honeycombOptions.honeycomb_application || "");
        const verticalApplication = application === "Patio Door Vertical";
        const specialtyShapeApplication = authoritativeV2 && application === "Specialty Shapes";
        const slopedFrameApplication =
          authoritativeV2 && application === "SmartFit for Sloped Windows with Frame";
        const storedCellSize = getFieldValue(design, "json:cell_size");
        const cellSize = canonicalizeHoneycombCellSize(storedCellSize);
        const operatingSystem = getFieldValue(design, "lift_system");
        const powerSource = getFieldValue(design, "motor_type");

        // Preserve stored values on the record, but do not offer unsupported
        // combinations to the catalog pricing engine as selectable choices.
        const withStoredValue = (choices: readonly string[], stored: string | null) =>
          !collectsV2PricingFields && stored && !choices.includes(stored)
            ? ([...choices, stored] as readonly string[])
            : choices;

        const options: GridOption[] = [
          {
            key: "mount",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: specialtyShapeApplication
              ? (["Inside Mount"] as readonly string[])
              : HONEYCOMB_MOUNT_TYPES,
          },
          {
            key: "cell_size",
            label: "Shade Size",
            field: "json:cell_size",
            type: "select",
            options: withStoredValue(
              verticalApplication ? ['3/4" Single Cell', '1 1/4" Single Cell'] : specialtyShapeApplication
                ? HONEYCOMB_CELL_SIZES.filter(
                    (size) => size !== '1 1/4" Single Cell' && size !== '3/4" Double Cell',
                  )
                : HONEYCOMB_CELL_SIZES,
              storedCellSize,
            ),
          },
          {
            key: "operating_system",
            label: "Operating System",
            field: "lift_system",
            type: "select",
            options: withStoredValue(
              motorizationEligibleControlOptions(
                verticalApplication ? ["Patio Door Vertical", "Patio Door Vertical Day & Night"] : getHoneycombOperatingSystemsFor(cellSize),
                motorizationEligibility,
              ),
              motorizationEligibility.eligible ? operatingSystem : null,
            ),
          },
        ];

        if (collectsV2PricingFields) {
          options.splice(1, 0, {
            key: "honeycomb_application",
            label: "Application",
            field: "json:honeycomb_application",
            type: "select",
            options: selectedCatalogProductId === "vertical_honeycomb" ? ["Patio Door Vertical"] : HONEYCOMB_APPLICATIONS,
          });
        }

        // Specialty shapes are inside-mount and non-operable. The guide still
        // requires an exact cell/fabric selection, but no operating system.
        if (specialtyShapeApplication) {
          const operatingSystemIndex = options.findIndex(
            (option) => option.field === "lift_system",
          );
          if (operatingSystemIndex >= 0) options.splice(operatingSystemIndex, 1);
        }

        // Chain controls — the Cord Loop family and SmartRelease.
        if (!specialtyShapeApplication && isHoneycombChainOperatingSystem(operatingSystem)) {
          options.push({
            key: "chain_location",
            label: "Chain Location (from inside the room)",
            field: "json:chain_location",
            type: "buttons",
            options: HONEYCOMB_CHAIN_LOCATIONS,
          });
          options.push({
            key: "chain_length",
            label: "Chain Length",
            field: "json:chain_length",
            type: "buttons",
            options: HONEYCOMB_CHAIN_LENGTHS,
          });
        }

        // Cordless and SmartFit systems take an operating pole.
        if (!specialtyShapeApplication && isHoneycombCordlessPoleOperatingSystem(operatingSystem)) {
          options.push({
            key: "poles",
            label: "Poles",
            field: "json:poles",
            type: "select",
            options: HONEYCOMB_POLE_OPTIONS,
          });
        }

        // Motorization — power source drives which remotes/hubs apply.
        if (!specialtyShapeApplication && isHoneycombMotorizedOperatingSystem(operatingSystem)) {
          options.push({
            key: "motor_type",
            label: "Power Source",
            field: "motor_type",
            type: "select",
            options: withStoredValue(getHoneycombMotorsFor(operatingSystem).filter(source => !(authoritativeV2 && /breeze/i.test(String(honeycombOptions.fabric_color_collection ?? design?.fabric ?? "")) && source === "AutoWand")), powerSource),
          });
          if (powerSource && powerSource !== "AutoWand") {
            const isAutomate = HONEYCOMB_AUTOMATE_POWER_SOURCES.has(powerSource);
            options.push({
              key: "remote_type",
              label: isAutomate ? "Remote / Wall Switch" : "Remote Type",
              field: "remote_type",
              type: "select",
              options: isAutomate ? ROMAN_REMOTES_AUTOMATE : ROMAN_REMOTES_NORMAN,
            });
            options.push({
              key: "hub_required",
              label: "Hub Required",
              field: "json:hub_required",
              type: "yes-no",
              noFirst: true,
            });
          }
        }

        if (authoritativeV2 && isHoneycombMotorizedOperatingSystem(operatingSystem) && powerSource) {
          const wand = powerSource === "AutoWand", automate = HONEYCOMB_AUTOMATE_POWER_SOURCES.has(powerSource);
          const quantity = Math.max(1,_lineItem.quantity ?? 1);
          const number = (key:string,label:string,max=999,min=0):GridOption => ({key,label,field:`json:${key}`,type:"number",min,max,step:"1"});
          const choice = (key:string,label:string,values:readonly string[]):GridOption => ({key,label,field:`json:${key}`,type:"select",options:values});
          if (/charging wand/i.test(powerSource)) options.push(
            {key:"honeycomb_charging_port_recess_inches",label:"Charging Port Recess behind Opening Face",field:"json:honeycomb_charging_port_recess_inches",type:"number",min:0,step:"0.0625",unit:'"'},
            {key:"honeycomb_charging_opening_height_inches",label:"Clear Opening Height for Charging",field:"json:honeycomb_charging_opening_height_inches",type:"number",min:0,step:"0.0625",unit:'"'},
            {key:"honeycomb_charging_obstruction",label:"Sill or Other Charging Obstruction",field:"json:honeycomb_charging_obstruction",type:"yes-no",noFirst:true},
          );
          if (wand) {
            options.push(choice("honeycomb_wand_length","AutoWand Length",HONEYCOMB_WAND_LENGTHS),choice("honeycomb_wand_color","AutoWand Color",["White","Cottage White","Black"]),number("honeycomb_extra_charging_kits","Extra Charging Kits for This Line",quantity),number("honeycomb_extension_cables","Extension Cables for This Line",quantity));
            if(Number(honeycombOptions.honeycomb_extension_cables)>0)options.push(choice("honeycomb_extension_color","Extension Cable Color",["White","Black"]));
          } else {
            options.push(number("honeycomb_repeaters","Repeaters for This Line",automate?2:5),number("honeycomb_motor_network","Motor Network",999,1));
            if(design?.remote_type)options.push(number("honeycomb_remote_quantity","Remotes for This Line"),number("honeycomb_remote_channel","Shade Remote Channel",automate&&/15.Channel/.test(design.remote_type)?15:5,1));
            options.push({key:"existing_remote_work_order_number",label:"Existing Remote Work Order",field:"json:existing_remote_work_order_number",type:"text"});
            if(/SmartDial/.test(design?.remote_type || ""))options.push(number("honeycomb_color_ring_sets","Extra Four-Color Ring Sets"));
            if(/charging wand/i.test(powerSource))options.push(number("honeycomb_charging_extension_poles","36-inch Charging Extension Poles",quantity));
            if(!automate&&/Low Voltage/i.test(powerSource))options.push(number("honeycomb_extra_harnesses","Extra DC Harnesses for This Line"));
            if(!automate&&!/charging wand/i.test(powerSource))options.push(choice("honeycomb_power_cable_exit","Power Cable Exit",mountType==="Outside Mount"?["Front of Headrail","Back of Headrail","Top of Headrail"]:["Front of Headrail","Back of Headrail"]));
            if(automate&&/battery|rechargeable/i.test(powerSource))options.push({key:"honeycomb_solar_panel",label:"Solar Panel per Shade",field:"json:honeycomb_solar_panel",type:"yes-no",noFirst:true});
          }
        }

        // Day & Night systems add the back shade fabric (the rep records the
        // fabric line here; the front color comes from the fabric search).
        if (!specialtyShapeApplication && (authoritativeV2 ? isHoneycombTwoFabricOperatingSystem(operatingSystem) : isHoneycombDayNightOperatingSystem(operatingSystem))) {
          if (authoritativeV2) {
            options.push({
              key: "rear_cell_size",
              label: "Back Shade Cell Size",
              field: "json:rear_cell_size",
              type: "select",
              options: operatingSystem?.includes("SmartFit Dual")
                ? HONEYCOMB_CELL_SIZES.filter(size => size === String(honeycombOptions.honeycomb_actual_cell_size || cellSize))
                : HONEYCOMB_CELL_SIZES.filter((size) => !isHoneycombFrameCellSize(size)),
            });
          }
          options.push({
            key: "back_fabric",
            label: "Back Shade Fabric",
            field: "json:back_fabric",
            type: "select",
            options: authoritativeV2
              ? getV2HoneycombFabricFamiliesForCellSize(
                  String(honeycombOptions.rear_cell_size || cellSize || ""),
                ).filter(family => !operatingSystem?.includes("SmartFit Dual") || !/flame resistant|fr essentials/i.test(family))
              : getHoneycombDealerFabricTypesFor(cellSize),
          });
          if (authoritativeV2 && String(honeycombOptions.back_fabric || "")) {
            options.push({
              key: "back_fabric_color",
              label: "Back Shade Color",
              field: "json:back_fabric_color",
              type: "select",
              options: [] as readonly string[],
            });
          }
        }

        if (authoritativeV2 && isHoneycombTwoFabricOperatingSystem(operatingSystem)) {
          options.push({key: "day_night_top_layer", label: "Top Shade Selection", field: "json:day_night_top_layer", type: "select", options: ["Front", "Rear"]});
        }
        if (authoritativeV2 && ["SmartFit", "SmartFit Dual Shade"].includes(operatingSystem || "") && !isHoneycombFrameCellSize(cellSize) && !(HONEYCOMB_FRAME_APPLICATIONS as readonly string[]).includes(application)) {
          options.push({key: "slope_angle_degrees", label: "Window Slope", field: "json:slope_angle_degrees", type: "number", min: 0, max: 15, step: "0.1", unit: "°"});
        }

        // SmartFit-with-Frame (Decoflex) sizes add the frame details.
        if (
          isHoneycombFrameCellSize(cellSize) ||
          (HONEYCOMB_FRAME_APPLICATIONS as readonly string[]).includes(application)
        ) {
          if (authoritativeV2) {
            options.push({
              key: "honeycomb_actual_cell_size",
              label: "Actual Cell Size",
              field: "json:honeycomb_actual_cell_size",
              type: "select",
              options: HONEYCOMB_CELL_SIZES.filter((size) => !isHoneycombFrameCellSize(size)),
            });
            options.push({
              key: "honeycomb_frame_type",
              label: "Frame",
              field: "json:honeycomb_frame_type",
              type: "select",
              options: getHoneycombFrameTypesForApplication(application),
            });
            if (slopedFrameApplication) {
              options.push({
                key: "slope_angle_degrees",
                label: "Slope Angle",
                field: "json:slope_angle_degrees",
                type: "number",
                min: 45,
                max: 90,
                step: "0.1",
                unit: "°",
              });
            }
          }
          options.push({
            key: "frame_qty",
            label: "Frame Quantity",
            field: "json:frame_qty",
            type: "select",
            options: ["1", "2", "3"] as readonly string[],
          });
          options.push({
            key: "pre_drilled",
            label: "Pre-Drilled Frame",
            field: "json:pre_drilled",
            type: "yes-no",
            noFirst: true,
          });
          if (authoritativeV2 && !slopedFrameApplication) {
            options.push({
              key: "frame_t_post_count",
              label: "T-Post Count",
              field: "json:frame_t_post_count",
              type: "number",
              min: 0,
              max: 3,
              step: "1",
            });
            const tPostCount = Math.min(3, Math.max(0, Number(honeycombOptions.frame_t_post_count)));
            for (let tPostIndex = 1; tPostIndex <= tPostCount; tPostIndex += 1) {
              options.push({
                key: `frame_t_post_${tPostIndex}_location`,
                label: `T-Post ${tPostIndex} Location`,
                field: `json:frame_t_post_${tPostIndex}_location`,
                type: "number",
                min: 0,
                max: 250,
                step: "0.0625",
                unit: '"',
              });
            }
          }
          if (authoritativeV2) {
            const panelCount = slopedFrameApplication
              ? 1
              : Math.min(
                  4,
                  Math.max(1, Number(honeycombOptions.frame_t_post_count) + 1 || 1),
                );
            for (let panelIndex = 1; panelIndex <= panelCount; panelIndex += 1) {
              options.push(
                {
                  key: `honeycomb_panel_${panelIndex}_net_width`,
                  label: `Panel ${panelIndex} Net Width`,
                  field: `json:honeycomb_panel_${panelIndex}_net_width`,
                  type: "number",
                  min: 0.0625,
                  max: 250,
                  step: "0.0625",
                  unit: '"',
                },
                {
                  key: `honeycomb_panel_${panelIndex}_net_height`,
                  label: `Panel ${panelIndex} Net Height`,
                  field: `json:honeycomb_panel_${panelIndex}_net_height`,
                  type: "number",
                  min: 0.0625,
                  max: 250,
                  step: "0.0625",
                  unit: '"',
                },
              );
            }
            if (!slopedFrameApplication) {
              options.push({
                key: "sill_plate",
                label: "Sill Plate",
                field: "json:sill_plate",
                type: "yes-no",
                noFirst: true,
              });
              options.push({
                key: "frame_notch_out",
                label: "Frame Notch-Out",
                field: "json:frame_notch_out",
                type: "yes-no",
                noFirst: true,
              });
              if (String(honeycombOptions.frame_notch_out || "") === "Yes") {
                options.push(
                  {
                    key: "frame_notch_a_inches",
                    label: "Frame Notch A",
                    field: "json:frame_notch_a_inches",
                    type: "number",
                    min: 0,
                    max: 1.125,
                    step: "0.0625",
                    unit: '"',
                  },
                  {
                    key: "frame_notch_b_inches",
                    label: "Frame Notch B",
                    field: "json:frame_notch_b_inches",
                    type: "number",
                    min: 0,
                    max: 0.5,
                    step: "0.0625",
                    unit: '"',
                  },
                );
              }
            }
          }
        }

        if (specialtyShapeApplication) {
          const specialtyShape = String(honeycombOptions.specialty_shape || "");
          options.push({
            key: "specialty_shape",
            label: "Specialty Shape",
            field: "json:specialty_shape",
            type: "select",
            options: HONEYCOMB_SPECIALTY_SHAPES,
          });
          if (authoritativeV2) {
            options.push(
              {key:"specialty_net_width_inches",label:"Finished Net Shade Width",field:"json:specialty_net_width_inches",type:"number",min:0,step:"0.0625",unit:'"'},
              {key:"specialty_net_height_inches",label:"Finished Net Shade Height",field:"json:specialty_net_height_inches",type:"number",min:0,step:"0.0625",unit:'"'},
              {key:"specialty_net_measurements_confirmed",label:"Net Shade and Leg Measurements Confirmed",field:"json:specialty_net_measurements_confirmed",type:"yes-no",noFirst:true},
            );
            options.push({
              key: "non_operable",
              label: "Non-Operable",
              field: "json:non_operable",
              type: "yes-no",
            });
          }
          if (authoritativeV2 && specialtyShape === "Elongated Eyebrow") {
            options.push(
              {
                key: "specialty_left_leg_height",
                label: "Net Left Leg Height",
                field: "json:specialty_left_leg_height",
                type: "number",
                min: 1,
                max: 250,
                step: "0.0625",
                unit: '"',
              },
              {
                key: "specialty_right_leg_height",
                label: "Net Right Leg Height",
                field: "json:specialty_right_leg_height",
                type: "number",
                min: 1,
                max: 250,
                step: "0.0625",
                unit: '"',
              },
            );
          } else if (honeycombSpecialtyShapeNeedsLegHeight(specialtyShape)) {
            options.push({
              key: "specialty_leg_height",
              label: "Net Leg Height",
              field: "json:specialty_leg_height",
              type: "number",
              min: 1,
              max: 250,
              step: "0.0625",
              unit: '"',
            });
          }
        }

        if (application === "Patio Door Vertical") {
          if (operatingSystem === "Patio Door Vertical") options.push({key: "vertical_pair_mode", label: "Vertical Shade Arrangement", field: "json:vertical_pair_mode", type: "select", options: ["Single Shade", "Butt Together"]});
          if (operatingSystem === "Patio Door Vertical" && honeycombOptions.vertical_pair_mode === "Butt Together") options.push(
            {key: "vertical_pair_group", label: "Butt Together Group", field: "json:vertical_pair_group", type: "select", options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]},
            {key: "vertical_pair_position", label: "Position in Pair", field: "json:vertical_pair_position", type: "select", options: ["Left", "Right"]},
          );
          if (mountType === "Inside Mount") options.push({key: "vertical_mounting", label: "Vertical Mounting", field: "json:vertical_mounting", type: "select", options: ["Pre-Drilled Headrail", "Installation Brackets"]});
          if (mountType !== "Inside Mount" || honeycombOptions.vertical_mounting !== "Pre-Drilled Headrail") options.push({key: "vertical_shim_layers", label: "Shim Layers", field: "json:vertical_shim_layers", type: "buttons", options: ["0", "1", "2"]});
          options.push({
            key: "split_splice",
            label: "Stack Configuration",
            field: "json:split_splice",
            type: "select",
            options: honeycombOptions.vertical_pair_mode === "Butt Together" ? honeycombOptions.vertical_pair_position === "Left" ? ["Left Stack"] : honeycombOptions.vertical_pair_position === "Right" ? ["Right Stack"] : ["Left Stack", "Right Stack"] : HONEYCOMB_SPLIT_SPLICE_OPTIONS,
          });
          if (honeycombOptions.split_splice === "Center Opening - Custom Split") {
            options.push(
              {
                key: "vertical_left_width_inches",
                label: "Left Shade Width",
                field: "json:vertical_left_width_inches",
                type: "number",
                min: 15,
                max: 131,
                step: "0.0625",
                unit: '"',
              },
              {
                key: "vertical_right_width_inches",
                label: "Right Shade Width",
                field: "json:vertical_right_width_inches",
                type: "number",
                min: 15,
                max: 131,
                step: "0.0625",
                unit: '"',
              },
            );
          }
        }

        if (authoritativeV2 && application === "Side-by-Side") {
          options.push({
            key: "side_by_side_position",
            label: "Side-by-Side Position",
            field: "json:side_by_side_position",
            type: "buttons",
            options: HONEYCOMB_SIDE_BY_SIDE_POSITIONS,
          });
        }

        // "2 on 1" shades are only offered on a few operating systems.
        if (!specialtyShapeApplication && honeycombOperatingSystemAllows2On1(operatingSystem)) {
          options.push({
            key: "shade_type",
            label: "Shade Type",
            field: "shade_type",
            type: "buttons",
            options: HONEYCOMB_SHADE_TYPES_2ON1,
          });
        }

        if (authoritativeV2 && !specialtyShapeApplication) {
          options.push({
            key: "cutout",
            label: "Cut-Out",
            field: "json:cutout",
            type: "yes-no",
            noFirst: true,
          });
          if (String(honeycombOptions.cutout || "") === "Yes") {
            if (application === "Patio Door Vertical") {
              options.push(
                {
                  key: "cutout_type",
                  label: "Cut-Out Type",
                  field: "json:cutout_type",
                  type: "select",
                  options: ["Baseboard"] as readonly string[],
                },
                {
                  key: "cutout_height_inches",
                  label: "Baseboard Cut-Out Height",
                  field: "json:cutout_height_inches",
                  type: "number",
                  min: 0,
                  max: 6,
                  step: "0.0625",
                  unit: '"',
                },
                {
                  key: "vertical_cutout_rail",
                  label: "Cut-Out Rail",
                  field: "json:vertical_cutout_rail",
                  type: "buttons",
                  options: ["Stationary", "Movable"] as readonly string[],
                },
              );
            } else {
              options.push(
                {
                  key: "cutout_width_inches",
                  label: "Cut-Out Width",
                  field: "json:cutout_width_inches",
                  type: "number",
                  min: 0.125,
                  max: 1,
                  step: "0.0625",
                  unit: '"',
                },
                {
                  key: "cutout_height_inches",
                  label: "Cut-Out Height",
                  field: "json:cutout_height_inches",
                  type: "number",
                  min: 0.875,
                  max: 250,
                  step: "0.0625",
                  unit: '"',
                },
              );
            }
          }
        }

        options.push({
          key: "light_control",
          label: "Light Control",
          field: "json:light_control",
          type: "buttons",
          options: HONEYCOMB_LIGHT_CONTROL,
        });
        options.push({
          key: "fabric",
          label: "Fabric",
          field: "fabric",
          type: "select",
          options: [] as readonly string[],
        });
        options.push({
          key: "rail_color",
          label: "Rail Color",
          field: "json:rail_color",
          type: "select",
          options: HONEYCOMB_RAIL_COLORS,
        });

        if (authoritativeV2 && mountType === "Inside Mount" && !(HONEYCOMB_FRAME_APPLICATIONS as readonly string[]).includes(application)) {
          options.push({key:"honeycomb_mount_fit",label:"Inside Mount Arrangement",field:"json:honeycomb_mount_fit",type:"select",options:HONEYCOMB_MOUNT_FITS});
          options.push({key:"honeycomb_recess_depth_inches",label:"Unobstructed Recess Depth",field:"json:honeycomb_recess_depth_inches",type:"number",min:0,step:"0.0625",unit:'"'});
          if (["Continuous Cord Loop", "Cord Loop", "Cord Loop Top Down", "Cord Loop Day & Night", "SmartRelease"].includes(operatingSystem || "") || /Cord Loop|SmartRelease/.test(operatingSystem || "")) options.push({key:"honeycomb_semi_inside_tensioner_holder",label:"Semi-IM Cord Tensioner Holder",field:"json:honeycomb_semi_inside_tensioner_holder",type:"yes-no",noFirst:true});
        }
        const hardwareHoldAllowed = !verticalApplication && !specialtyShapeApplication && !operatingSystem?.startsWith("SmartFit") && application !== "Motorized Skylights";
        if (authoritativeV2 && !verticalApplication) {
          const smartfit = ["SmartFit", "SmartFit Dual Shade"].includes(operatingSystem || "");
          const frame = (HONEYCOMB_FRAME_APPLICATIONS as readonly string[]).includes(application);
          const shimAllowed = !specialtyShapeApplication && application !== "Motorized Skylights" && !frame && operatingSystem !== "SmartFit for Sloped Windows" && !(smartfit && mountType === "Inside Mount") && design?.shade_type !== "2 on 1";
          if (shimAllowed) options.push({key:"honeycomb_shim_layers",label:"Shim Layers",field:"json:honeycomb_shim_layers",type:"buttons",options:["0","1","2"]});
          if (smartfit && !frame) options.push({key:"honeycomb_mounting_plate",label:"Mounting Plate",field:"json:honeycomb_mounting_plate",type:"select",options: ['3/4" Double Cell','1 1/4" Single Cell'].includes(cellSize || "") ? ["With Mounting Plate"] : ["With Mounting Plate","Without Mounting Plate"]});
          if (honeycombOptions.poles && honeycombOptions.poles !== "None") {
            options.push({key:"honeycomb_pole_quantity",label:"Pole or Attachment Quantity",field:"json:honeycomb_pole_quantity",type:"select",options:["1","2"]});
            if (honeycombOptions.poles === "Pole with Attachment") options.push({key:"honeycomb_pole_length",label:"Pole Length",field:"json:honeycomb_pole_length",type:"select",options:["36","60"]});
          }
          if (mountType === "Inside Mount" && !frame && !specialtyShapeApplication && design?.shade_type !== "2 on 1" && application !== "Motorized Skylights") {
            options.push({key:"honeycomb_light_guard",label:"Light Guard",field:"json:honeycomb_light_guard",type:"yes-no",noFirst:true});
            if (honeycombOptions.honeycomb_light_guard === "Yes") options.push({key:"honeycomb_light_guard_color",label:"Light Guard Finish",field:"json:honeycomb_light_guard_color",type:"select",options:HONEYCOMB_GUARD_COLORS});
          }
          if (mountType === "Inside Mount" && hardwareHoldAllowed) {
            options.push({key:"honeycomb_side_mount_kit",label:"Side Mount Support Kit",field:"json:honeycomb_side_mount_kit",type:"yes-no",noFirst:true});
            options.push({key:"installation_method",label:"Bracket Installation",field:"json:installation_method",type:"select",options: measurementToInches(_lineItem.width_whole, _lineItem.width_fraction) <= 37 ? ["Regular Support Brackets","Side Mount"] : ["Regular Support Brackets"]});
          }
          if (honeycombOptions.hold_downs === "Magnetic") options.push({key:"honeycomb_magnet_color",label:"Magnetic Catch Finish",field:"json:honeycomb_magnet_color",type:"select",options:HONEYCOMB_MAGNET_COLORS});
        }
        if (authoritativeV2 ? hardwareHoldAllowed : mountType === "Outside Mount") {
          options.push({
            key: "hold_downs",
            label: "Hold Down Brackets",
            field: "json:hold_downs",
            type: "buttons",
            options: authoritativeV2 && mountType === "Inside Mount" ? ["None", "Standard"] : HONEYCOMB_HOLD_DOWNS,
          });
        }

        return options;
      }

      case "Sheer Shades": {
        const liftSystem = getFieldValue(design, "lift_system");
        const options: GridOption[] = [
          {
            key: "mount",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: PERFECTSHEER_MOUNT_TYPES,
          },
          {
            key: "light_control",
            label: "Light Control",
            field: "json:light_control",
            type: "buttons",
            options: PERFECTSHEER_LIGHT_CONTROL,
          },
          {
            key: "lift",
            label: "Control Type",
            field: "lift_system",
            type: "buttons",
            options: motorizationEligibleControlOptions(
              PERFECTSHEER_LIFT_SYSTEMS,
              motorizationEligibility,
            ),
          },
          {
            key: "fabric",
            label: "Fabric",
            field: "fabric",
            type: "select",
            options: [] as readonly string[],
          },
        ];

        const psChoice = (key: string, label: string, values: readonly string[]): GridOption => ({key,label,field:`json:${key}`,type:"select",options:values});
        options.push(
          psChoice("perfectsheer_installation","Mounting Method",["Top Mount","Back Mount"]),
          {key:"valance",label:"Valance",field:"valance",type:"select",options:PERFECTSHEER_VALANCES},
          psChoice("perfectsheer_valance_height","Valance Height",["Modern Wood Valance","wood"].includes(design?.valance ?? "") || measurementToInches(_lineItem.height_whole,_lineItem.height_fraction) > 72 ? ["Default","4.5"] : ["Default","3.5","4.5"]),
        );
        if (["Modern Wood Valance","wood"].includes(design?.valance ?? "")) options.push(psChoice("perfectsheer_wood_finish","Wood Valance Finish",PERFECTSHEER_WOOD_FINISHES));
        else options.push(psChoice("perfectsheer_valance_fabric","Valance Fabric Override",["Default",...PERFECTSHEER_FABRIC_CODES]));
        const psDimension=(key:string,label:string,min:number,max?:number):GridOption=>({key,label,field:`json:${key}`,type:"number",min,max,step:"0.125",unit:"in",placeholder:"Default"});
        options.push(psChoice("perfectsheer_side_by_side_id","Side-by-Side Group",["None",...Array.from({length:50},(_,i)=>`Group ${i+1}`)]),psChoice("perfectsheer_common_valance_id","Common Valance Group",["None",...Array.from({length:50},(_,i)=>String(i+1))]));
        if (optionsJson.perfectsheer_common_valance_id && optionsJson.perfectsheer_common_valance_id !== "None") options.push(psChoice("perfectsheer_common_position","Shade Position from Left",["1","2","3","4","5","6"]),psDimension("perfectsheer_common_gap_after","Gap After This Shade",0,12));
        options.push(psDimension("perfectsheer_valance_width","Custom Valance Width",.125),psChoice("perfectsheer_valance_joinery","Valance Joinery",PERFECTSHEER_JOINERY));
        if (["Modern Wood Valance","wood","Fabric Valance","fabric"].includes(design?.valance ?? "") && ["Semi Inside Mount","Outside Mount"].includes(design?.mount_type ?? "")) {
          options.push(psChoice("perfectsheer_valance_returns","Valance Returns",PERFECTSHEER_RETURNS));
          if(optionsJson.perfectsheer_valance_returns && optionsJson.perfectsheer_valance_returns!=="None")options.push(psDimension("perfectsheer_valance_return_size",design?.mount_type === "Outside Mount"?"Return Extension Beyond Standard":"Custom Return Length",design?.mount_type === "Outside Mount"?.125:["Fabric Valance","fabric"].includes(design?.valance??"")?1.125:.5,design?.mount_type === "Outside Mount"?1:4.5));
        }
        const psKeystone=optionsJson.perfectsheer_valance_joinery === "Keystone";
        const psCommon=!!optionsJson.perfectsheer_common_valance_id && optionsJson.perfectsheer_common_valance_id !== "None";
        if(psKeystone) options.push(psChoice("perfectsheer_keystone_count","Keystone Quantity",["1","2","3","4","5"]));
        if(psKeystone||psCommon) options.push(psChoice("perfectsheer_keystone_layout","Splice Locations",["Equally Spaced",...(psKeystone?["Custom"]:[]),...(psCommon?["At Gaps Between Shades"]:[])]));
        if(psKeystone && optionsJson.perfectsheer_keystone_layout === "Custom")for(let i=1;i<=Math.min(5,Number(optionsJson.perfectsheer_keystone_count)||1);i++)options.push(psDimension(`perfectsheer_keystone_location_${i}`,`Keystone ${i} from Left`,18));
        if(optionsJson.perfectsheer_keystone_layout === "At Gaps Between Shades") {
          options.push({key:"perfectsheer_splice_span_offset",label:"First Shade Offset from Valance Left",field:"json:perfectsheer_splice_span_offset",type:"number",step:"0.0625",unit:"in",placeholder:"Required if widths differ"});
          const savedCommon=perfectsheerSavedCommonForDisplay(optionsJson,design?.quote_v2_selection,measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),_lineItem.quantity).perfectsheer_common_valance_v1 as {gaps?:number[]}|undefined;
          for(const [index,gap] of (savedCommon?.gaps??[]).slice(0,-1).entries())if(gap>0)options.push(psDimension(`perfectsheer_keystone_location_${index+1}`,`Joint in Gap ${index+1} from Valance Left`,0));
        }
        if (liftSystem === "Continuous Cord Loop") options.push(
          psChoice("control_side","Control Side",["Right","Left"]),
          {key:"perfectsheer_chain_length",label:"Custom Cord Length",field:"json:perfectsheer_chain_length",type:"number",min:9,max:280,step:"0.125",unit:"in",placeholder:"Default"},
          psChoice("perfectsheer_chain_unobstructed","Unobstructed Below Tension Device",["No","Yes"]),
        );
        options.push(psChoice("perfectsheer_light_guard","Light Guard",PERFECTSHEER_LIGHT_GUARDS));
        if (["Basic Light Guard","Premium Wood Light Guard"].includes(String(optionsJson.perfectsheer_light_guard))) options.push(psChoice("perfectsheer_light_guard_color","Light Guard Finish",optionsJson.perfectsheer_light_guard === "Basic Light Guard" ? PERFECTSHEER_BASIC_GUARD_COLORS : PERFECTSHEER_WOOD_GUARD_COLORS));
        options.push(psChoice("perfectsheer_magnetic_hold_down","Magnetic Hold-Down",["No","Yes"]));
        if (optionsJson.perfectsheer_magnetic_hold_down === "Yes") options.push(psChoice("perfectsheer_magnet_color","Magnet Catch Finish",PERFECTSHEER_MAGNET_COLORS));
        if(magneticHoldDownActive("perfectsheer",{...optionsJson,motor_type:design?.motor_type})) options.push(...MAGNET_CLEARANCE_FIELDS.map(([key,label,min])=>({key,label:`${label} (minimum ${min} inches)`,field:`json:${key}`,type:"number",min:0,step:"any",unit:"in"} as GridOption)));
        options.push(psChoice("perfectsheer_shim_layers","Shim Layers",["0","1","2","3"]));
        if (/autowand/i.test(String(design?.motor_type))) options.push(psChoice("perfectsheer_wand_color","AutoWand Color",PERFECTSHEER_WAND_COLORS));

        if (liftSystem === "Motorized") {
          options.push({key:"motor_type",label:"Power Source",field:"motor_type",type:"select",options:PERFECTSHEER_POWER_SOURCES});
          options.push(psChoice("perfectsheer_tube_diameter","Tube Diameter",["1.75","2"]));
          const psPower = String(design?.motor_type ?? "");
          const psWand = /autowand/i.test(psPower), psSmart = /norman smart/i.test(psPower), psAutomate = /automate/i.test(psPower), psBattery = /rechargeable|arc/i.test(psPower), psDc = /low voltage/i.test(psPower);
          const psCount = (key:string,label:string,max:number): GridOptionNumber => ({key,label,field:`json:${key}`,type:"number",min:0,max,step:"1",placeholder:"0"});
          if (psWand || psSmart && psBattery) options.push(psCount("perfectsheer_extra_charging_kits","Extra Charging Kits for This Line",_lineItem.quantity || 1));
          if (psWand || psSmart && (psBattery || /ac adapter/i.test(psPower))) options.push(psCount("perfectsheer_extension_cables","Extension Cables for This Line",psWand?(_lineItem.quantity || 1):Number.MAX_SAFE_INTEGER));
          if (psDc) options.push(psCount("perfectsheer_extra_harnesses","Extra DC Harnesses for This Line",Number.MAX_SAFE_INTEGER));
          if (psSmart || psAutomate) options.push(psCount("perfectsheer_repeaters","Repeaters for This Line",psAutomate?2:5),{key:"perfectsheer_motor_network",label:"Motor Network Number",field:"json:perfectsheer_motor_network",type:"number",min:1,step:"1",placeholder:"1"});
          if (psAutomate && psBattery) options.push(psChoice("perfectsheer_solar_panel","Solar Panel per Shade",["No","Yes"]));
          if (psWand) {
            options.push(psChoice("perfectsheer_wand_length","AutoWand Length",PERFECTSHEER_WAND_LENGTHS),psChoice("perfectsheer_installed_on_door","Installed on Door",["No","Yes"]));
            if (Number(optionsJson.perfectsheer_extension_cables)>0) options.push(psChoice("perfectsheer_extension_color","AutoWand Extension Color",["White","Black"]));
          }

          if (!/autowand/i.test(String(design?.motor_type))) {
            options.push({key:"hub_required",label:"Hub Required",field:"json:hub_required",type:"yes-no",noFirst:true});
            if(psAutomate && [true,"Yes","yes"].includes(optionsJson.hub_required as boolean|string)) options.push({key:"perfectsheer_shared_hub_id",label:"Shared Automate Hub ID (maximum 30 motors)",field:"json:perfectsheer_shared_hub_id",type:"text",placeholder:"Hub 1"});
            options.push({key:"remote_type",label:"Remote Type",field:"remote_type",type:"select",options:/automate/i.test(String(design?.motor_type)) ? ["15-Channel Remote","5-Channel Wall Switch"] : ["SmartDial Remote","Basic Remote"]});
            if(design?.remote_type) {
              options.push({...psCount("perfectsheer_remote_quantity","Remote Controls for This Line",Number.MAX_SAFE_INTEGER),placeholder:String(_lineItem.quantity||1)}, {key:"perfectsheer_remote_channel",label:"Shade Remote Channel",field:"json:perfectsheer_remote_channel",type:"number",min:1,max:/15.channel/i.test(design.remote_type)?15:5,step:"1",placeholder:"1"});
              if(/smartdial/i.test(design.remote_type))options.push(psCount("perfectsheer_color_ring_sets","Extra SmartDial Color Ring Sets",Number.MAX_SAFE_INTEGER));
              if(Number(optionsJson.perfectsheer_remote_quantity)===0 && optionsJson.perfectsheer_remote_quantity!=null)options.push({key:"existing_remote_work_order_number",label:"Existing Remote Work Order",field:"json:existing_remote_work_order_number",type:"text",placeholder:"Prior Norman work-order number"});
            }
          }
        }

        return options;
      }

      case "Faux Wood Blinds": {
        if (lotusFauxWood) {
          const selectedProgramId =
            stringOption(
              (design?.options_json as Record<string, unknown> | undefined) || {},
              "catalog_program_id",
            ) ||
            stringOption(
              (design?.options_json as Record<string, unknown> | undefined) || {},
              "quote_lab_program_id",
            );
          const profile = lotusFauxWoodProgramProfile(selectedProgramId);
          const blindCount = Number(
            (design?.options_json as Record<string, unknown> | undefined)
              ?.lotus_blind_count,
          );
          return [
            {
              key: "mount",
              label: "Mount Type",
              field: "mount_type",
              type: "buttons",
              options: ["Inside Mount", "Outside Mount", "Side Mount"] as const,
            },
            {
              key: "slat_size",
              label: "Slat Size",
              field: "json:slat_size",
              type: "buttons",
              options: profile ? ([profile.slatSize] as const) : ([] as const),
            },
            {
              key: "product_line",
              label: "Lotus Program",
              field: "json:product_line",
              type: "buttons",
              options: lotusFauxWoodProgramProfiles().map(
                (program) => program.programCode,
              ),
            },
            {
              key: "color",
              label: "Color",
              field: "json:color",
              type: "buttons",
              options: profile ? ([profile.color] as const) : ([] as const),
            },
            {
              key: "lotus_blind_count",
              label: "Blinds for this opening",
              field: "json:lotus_blind_count",
              type: "buttons",
              options: lotusFauxTwoBlindSupported(selectedProgramId) ? ["1", "2", "3"] : ["1", "3"],
            },
            ...([2, 3].includes(blindCount)
              ? ([
                  {
                    key: "lotus_blind_1_width_inches",
                    label: "Left blind width",
                    field: "json:lotus_blind_1_width_inches",
                    type: "number",
                    min: 1,
                    max: 95,
                    step: "0.0625",
                    unit: '"',
                  },
                  {
                    key: "lotus_blind_2_width_inches",
                    label: blindCount === 2 ? "Right blind width" : "Center blind width",
                    field: "json:lotus_blind_2_width_inches",
                    type: "number",
                    min: 1,
                    max: 95,
                    step: "0.0625",
                    unit: '"',
                  },
                  {
                    key: "lotus_blind_3_width_inches",
                    label: "Right blind width",
                    field: "json:lotus_blind_3_width_inches",
                    type: "number",
                    min: 1,
                    max: 95,
                    step: "0.0625",
                    unit: '"',
                  },
                ] satisfies GridOption[]).slice(0, blindCount)
              : []),
          ] satisfies GridOption[];
        }
        const blindCount = Number(
          (design?.options_json as Record<string, unknown> | undefined)
            ?.faux_blind_count,
        );
        const smartprivacy = authoritativeV2 && optionsJson.product_line === "SmartPrivacy";
        const ultimate = authoritativeV2 && optionsJson.product_line === "Ultimate";
        const ufFit = String(optionsJson.ultimate_mount_fit ?? "Minimum Depth");
        const spSelect = (key:string,label:string,choices:readonly string[]):GridOption => ({key,label,field:`json:${key}`,type:"select",options:choices});
        const spNumber = (key:string,label:string,min:number,max:number,step="0.0625"):GridOption => ({key,label,field:`json:${key}`,type:"number",min,max,step});
        const spValance = design?.valance ?? "None";
        const spInside = design?.mount_type === "Inside Mount";
        const spFit = String(optionsJson.smartprivacy_mount_fit ?? "Minimum Depth");
        return [
          {
            key: "mount",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: smartprivacy || ultimate ? ["Inside Mount", "Outside Mount"] : FAUX_WOOD_MOUNT_TYPES,
          },
          {
            key: "slat_size",
            label: "Slat Size",
            field: "json:slat_size",
            type: "buttons",
            options: FAUX_WOOD_SLAT_SIZES,
          },
          {
            key: "product_line",
            label: "Product Line",
            field: "json:product_line",
            type: "buttons",
            options: FAUX_WOOD_PRODUCT_LINES,
          },
          {
            key: "color",
            label: "Color",
            field: "json:color",
            type: "select",
            options: [] as readonly string[],
          },
          {
            key: "faux_blind_count",
            label: "Blinds for this opening",
            field: "json:faux_blind_count",
            type: "buttons",
            options: ["1", "3"] as const,
          },
          ...(blindCount === 3
            ? ([
                {
                  key: "faux_blind_1_width_inches",
                  label: "Left blind width",
                  field: "json:faux_blind_1_width_inches",
                  type: "number",
                  min: 1,
                  max: 96,
                  step: "0.0625",
                  unit: '"',
                },
                {
                  key: "faux_blind_2_width_inches",
                  label: "Center blind width",
                  field: "json:faux_blind_2_width_inches",
                  type: "number",
                  min: 1,
                  max: 96,
                  step: "0.0625",
                  unit: '"',
                },
                {
                  key: "faux_blind_3_width_inches",
                  label: "Right blind width",
                  field: "json:faux_blind_3_width_inches",
                  type: "number",
                  min: 1,
                  max: 96,
                  step: "0.0625",
                  unit: '"',
                },
              ] satisfies GridOption[])
            : []),
          ...(smartprivacy ? [
            spSelect("smartprivacy_wand_drop","Wand Drop",SMARTPRIVACY_WAND_DROPS),
            {key:"valance",label:"Valance",field:"valance",type:"select",options:SMARTPRIVACY_VALANCES},
            ...(spInside ? [spSelect("smartprivacy_mount_fit","Recess Arrangement",spValance === "None" ? SMARTPRIVACY_FITS.filter(v=>v!=="Bracket Flush") : SMARTPRIVACY_FITS),spNumber("mount_depth_inches","Mounting Depth",0,30)] : [spSelect("smartprivacy_shim_layers","Shim Layers",["0","1","2"])]),
            ...(spValance !== "None" ? [
              spSelect("smartprivacy_valance_returns","Valance Returns",spInside&&spFit==="Fully Recessed"?["None"]:["None","Both"]),
              ...((optionsJson.smartprivacy_valance_returns ?? (spInside&&spFit==="Fully Recessed"?"None":"Both")) === "Both" ? [spNumber("smartprivacy_return_inches","Custom Return Size",.5,5)] : []),
              ...(blindCount!==3?[spNumber("smartprivacy_valance_width_inches","Custom Valance Width",1,77)]:[]),
            ] : []),
            ...(spInside ? [{key:"smartprivacy_side_mount",label:"Side Support Kit",field:"json:smartprivacy_side_mount",type:"yes-no" as const,noFirst:true},
              ...(optionsJson.smartprivacy_side_mount === "Yes" ? [spSelect("smartprivacy_bracket_installation","Bracket Installation",(blindCount===3 ? [1,2,3].map(n=>Number(optionsJson[`faux_blind_${n}_width_inches`])) : [measurementToInches(_lineItem.width_whole,_lineItem.width_fraction)]).every(w=>w-.375<=37) ? ["Top Support","Side Only"] : ["Top Support"])]:[])] : []),
            {key:"smartprivacy_hold_down",label:"Optional Hold-Down Brackets",field:"json:smartprivacy_hold_down",type:"yes-no",noFirst:true},
          ] satisfies GridOption[] : []),
          ...(ultimate ? [
            spSelect("ultimate_wand_drop","Wand Drop",ULTIMATE_FAUX_WANDS),
            ...(blindCount!==3 ? [spSelect("ultimate_common_group","Common Valance Group",["None","1","2","3","4","5","6","7","8","9","10"]),
              ...(optionsJson.ultimate_common_group&&optionsJson.ultimate_common_group!=="None"?[spSelect("ultimate_common_position","Blind Position from Left",["1","2","3","4"]),spNumber("ultimate_common_gap_after","Gap after This Blind",0,12)]:[]),
              spSelect("ultimate_matching_group","Side-by-Side Matching Group",["None","1","2","3","4","5","6","7","8","9","10"])]:[]),
            {key:"valance",label:"Valance",field:"valance",type:"select",options:ULTIMATE_FAUX_VALANCES},
            ...(spInside ? [spSelect("ultimate_mount_fit","Recess Arrangement",spValance === "None" ? ULTIMATE_FAUX_FITS.filter(v=>v!=="Bracket Flush") : ULTIMATE_FAUX_FITS),spNumber("mount_depth_inches","Mounting Depth",0,30)] : [spSelect("ultimate_shim_layers","Shim Layers",["0","1","2"])]),
            ...(spValance !== "None" ? [
              spSelect("ultimate_valance_returns","Valance Returns",spInside&&ufFit==="Fully Recessed"?["None"]:["None","Left","Right","Both"]),
              ...((optionsJson.ultimate_valance_returns ?? (spInside&&ufFit==="Fully Recessed"?"None":"Both")) !== "None" ? [spNumber("ultimate_return_inches","Custom Return Size",.5,5)] : []),
              ...(blindCount!==3?[spNumber("ultimate_valance_width_inches","Custom Valance Width",1,optionsJson.ultimate_common_group&&optionsJson.ultimate_common_group!=="None"?420:101)]:[]),
            ] : []),
            ...(spInside ? [{key:"ultimate_side_mount",label:"Side Support Kit",field:"json:ultimate_side_mount",type:"yes-no" as const,noFirst:true},
              ...(optionsJson.ultimate_side_mount === "Yes" ? [spSelect("ultimate_bracket_installation","Bracket Installation",(blindCount===3 ? [1,2,3].map(n=>Number(optionsJson[`faux_blind_${n}_width_inches`])) : [measurementToInches(_lineItem.width_whole,_lineItem.width_fraction)]).every(w=>w-.375<=37) ? ["Top Support","Side Only"] : ["Top Support"])]:[])] : []),
            {key:"ultimate_hold_down",label:"Optional Hold-Down Brackets",field:"json:ultimate_hold_down",type:"yes-no",noFirst:true},
            ...(blindCount!==3 ? [
              ...["left","right"].flatMap(side => {
                const prefix=`ultimate_cutout_${side}`,label=side==="left"?"Left":"Right",kind=optionsJson[`${prefix}_type`]??"None";
                return [spSelect(`${prefix}_type`,`${label} Cut-out`,["None","Corner (Bottom)","Side (Middle)"]),
                  ...(kind!=="None"?[spNumber(`${prefix}_width`,`${label} Cut-out Width`,.125,4.375),spNumber(`${prefix}_top`,`${label} Cut-out Top from Headrail`,1.5,96),
                    ...(kind==="Side (Middle)"?[spNumber(`${prefix}_bottom`,`${label} Cut-out Bottom from Headrail`,3.5,96)]:[])]:[])];
              }),
              ...(spValance!=="None"?[spSelect("ultimate_keystone_count","Keystone Count",["0","1","2","3"]),
                ...(Number(optionsJson.ultimate_keystone_count)>0?[spSelect("ultimate_keystone_layout","Keystone Locations",["Equally Spaced","Custom"]),
                  ...(optionsJson.ultimate_keystone_layout==="Custom"?Array.from({length:Math.min(3,Number(optionsJson.ultimate_keystone_count))},(_,i)=>spNumber(`ultimate_keystone_location_${i+1}`,`Keystone ${i+1} from Left`,6.5,420)):[])]:[])]:[]),
            ] : []),
          ] satisfies GridOption[] : []),
        ];
      }

      case "Mini Blinds": {
        const slatSize=getFieldValue(design,"json:slat_size"),one=slatSize==='1"',inside=getFieldValue(design,"mount_type")==="Inside Mount";
        const netWidth=measurementToInches(_lineItem.width_whole,_lineItem.width_fraction)-(inside?.375:0);
        const select=(key:string,label:string,options:readonly string[]):GridOption=>({key,label,field:`json:${key}`,type:"select",options});
        const number=(key:string,label:string,min=0):GridOption=>({key,label,field:`json:${key}`,type:"number",min,step:"0.0625",unit:"in"});
        return [
          {key:"mount",label:"Mount Type",field:"mount_type",type:"buttons",options:MINI_BLIND_MOUNT_TYPES},
          {key:"slat_size",label:"Slat Size",field:"json:slat_size",type:"buttons",options:MINI_BLIND_SLAT_SIZES},
          {key:"color",label:"Color",field:"json:color",type:"select",options:[]},
          {key:"slat_finish",label:"Slat Finish",field:"json:slat_finish",type:"buttons",options:[CITYLIGHTS_FINISH_BY_CODE[String(optionsJson.fabric_color_code??"")]??"Standard"]},
          {key:"light_control",label:"Light Control",field:"json:light_control",type:"buttons",options:getMiniBlindLightControlOptions(slatSize)},
          ...(authoritativeV2?[
            select("citylights_wand_drop","Wand Drop",CITYLIGHTS_WANDS[one?1:2]),
            ...(inside?[select("citylights_mount_fit","Recess Arrangement",one?["Fully Recessed","Minimum Depth"]:["Fully Recessed","Minimum Depth","Shallow Mounting Holes"]),number("mount_depth_inches","Mounting Depth")]:[select("citylights_shim_layers","Shim Layers",["0","1","2"])]),
            ...(!one&&inside&&optionsJson.citylights_mount_fit!=="Shallow Mounting Holes"?[{key:"side_mount_bracket",label:"Side Mount Bracket",field:"json:side_mount_bracket",type:"yes-no" as const,noFirst:true},...(optionsJson.side_mount_bracket==="Yes"?[select("citylights_bracket_installation","Bracket Support",netWidth<=37?["Top Support","Side Only"]:["Top Support"])]:[])]:[]),
            {key:"citylights_hold_down",label:"Hold-down Brackets",field:"json:citylights_hold_down",type:"yes-no" as const,noFirst:true},
            select("citylights_matching_group","Side-by-Side Matching Group",["None","1","2","3","4","5","6","7","8","9","10"]),
          ]:[]),
        ];
      }

      case "Wood Blinds": {
        const inside=design?.mount_type==="Inside Mount",valance=design?.valance??"No Valance",fit=String(optionsJson.wood_mount_fit??"Minimum Depth");
        const select=(key:string,label:string,choices:readonly string[]):GridOption=>({key,label,field:`json:${key}`,type:"select",options:choices});
        const number=(key:string,label:string,min:number,max:number):GridOption=>({key,label,field:`json:${key}`,type:"number",min,max,step:"0.0625"});
        return [

          {
            key: "mount",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: WOOD_BLIND_MOUNT_TYPES,
          },
          {
            key: "slat_size",
            label: "Slat Size",
            field: "json:slat_size",
            type: "buttons",
            options: WOOD_BLIND_SLAT_SIZES,
          },
          {
            key: "color",
            label: "Color",
            field: "json:color",
            type: "select",
            options: [] as readonly string[],
          },
          { key: "valance", label: "Valance", field: "valance", type: "buttons", options: ["No Valance", "Designer Crown", "Contempo", "Linear"] },
          ...(authoritativeV2 ? [
            select("wood_wand_drop","Wand Drop",woodWandChoices(measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),normanBlindDraftCatalog("wood_blinds").catalogAsOf)),
            select("wood_common_group","Common Valance Group",["None","1","2","3","4","5","6","7","8","9","10"]),
            ...(optionsJson.wood_common_group&&optionsJson.wood_common_group!=="None"?[select("wood_common_position","Blind Position from Left",["1","2","3","4"]),number("wood_common_gap_after","Gap after This Blind",0,12)]:[]),
            select("wood_matching_group","Side-by-Side Matching Group",["None","1","2","3","4","5","6","7","8","9","10"]),
            ...(inside?[select("wood_mount_fit","Recess Arrangement",valance==="No Valance"?WOOD_FITS.filter(v=>v!=="Bracket Flush"):WOOD_FITS),number("mount_depth_inches","Mounting Depth",0,30)]:[select("wood_shim_layers","Shim Layers",["0","1","2"])]),
            ...(valance!=="No Valance"?[
              select("wood_valance_returns","Valance Returns",inside&&fit==="Fully Recessed"?["None"]:["None","Left","Right","Both"]),
              ...((optionsJson.wood_valance_returns??(inside&&fit==="Fully Recessed"?"None":"Both"))!=="None"?[number("wood_return_inches","Custom Return Size",.5,5)]:[]),
              number("wood_valance_width_inches","Custom Valance Width",1,420),
              select("wood_keystone_count","Keystone Count",["0","1","2","3"]),
              ...(Number(optionsJson.wood_keystone_count)>0?[select("wood_keystone_layout","Keystone Locations",["Equally Spaced","Custom"]),
                ...(optionsJson.wood_keystone_layout==="Custom"?Array.from({length:Math.min(3,Number(optionsJson.wood_keystone_count))},(_,i)=>number(`wood_keystone_location_${i+1}`,`Keystone ${i+1} from Left`,6.5,420)):[])]:[]),
            ]:[]),
            ...(inside&&fit!=="Shallow Mounting Holes"?[{key:"side_mount_bracket",label:"Side Support Kit",field:"json:side_mount_bracket",type:"yes-no" as const,noFirst:true},
              ...(optionsJson.side_mount_bracket==="Yes"?[select("wood_bracket_installation","Bracket Installation",measurementToInches(_lineItem.width_whole,_lineItem.width_fraction)-.375<=37?["Top Support","Side Only"]:["Top Support"])]:[])]:[]),
            {key:"wood_hold_down",label:"Optional Hold-Down Brackets",field:"json:wood_hold_down",type:"yes-no" as const,noFirst:true},
          ]: [{ key: "side_mount_bracket", label: "Side Mount Bracket", field: "json:side_mount_bracket", type: "yes-no" as const, noFirst: true }]),
          ...(authoritativeV2 ? ["left", "right"].flatMap((side): GridOption[] => {
            const label = side === "left" ? "Left" : "Right";
            const kind = String(optionsJson[`wood_cutout_${side}_type`] ?? "None");
            const fields: GridOption[] = [{ key: `wood_cutout_${side}_type`, label: `${label} Cut-out`, field: `json:wood_cutout_${side}_type`, type: "buttons", options: ["None", "Corner (Bottom)", "Side (Middle)"] }];
            if (kind !== "None") {
              fields.push(
                { key: `wood_cutout_${side}_width`, label: `${label} cut-out width`, field: `json:wood_cutout_${side}_width`, type: "number", min: 0.125, max: 4.875, step: "0.0625", unit: "in" },
                { key: `wood_cutout_${side}_top`, label: `${label} cut-out top from headrail`, field: `json:wood_cutout_${side}_top`, type: "number", min: 1.5, step: "0.0625", unit: "in" },
              );
              if (kind === "Side (Middle)") fields.push({ key: `wood_cutout_${side}_bottom`, label: `${label} cut-out bottom from headrail`, field: `json:wood_cutout_${side}_bottom`, type: "number", min: 3.5, step: "0.0625", unit: "in" });
            }
            return fields;
          }) : []),
        ];
      }

      case "Vertical Blinds": {
        const mountType = getFieldValue(design, "mount_type");
        const options: GridOption[] = [
          {
            key: "mount",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: VERTICAL_MOUNT_TYPES,
          },
          {
            key: "fabric_group",
            label: "Fabric Group",
            field: "json:fabric_group",
            type: "select",
            options: VERTICAL_FABRIC_GROUPS,
          },
          {
            key: "vertical_color",
            label: "Color / Material",
            field: "json:vertical_color",
            type: "select",
            options: [] as readonly string[],
          },
          {
            key: "stack",
            label: "Stack Option",
            field: "json:stack_option",
            type: "buttons",
            options: VERTICAL_STACK_OPTIONS,
          },
          {
            key: "control_type",
            label: "Control Type",
            field: "json:control_type",
            type: "buttons",
            options: VERTICAL_CONTROL_TYPES,
          },
        ];
        if (authoritativeV2) {
          options.push(
            { key: "vertical_hardware_color", label: "Hardware color", field: "json:vertical_hardware_color", type: "select", options: ["Default", "White", "Silk White", "Nature", "Silver Moon"] },
            { key: "vertical_wand_drop_inches", label: "Optional wand drop", field: "json:vertical_wand_drop_inches", type: "select", options: ["34", "49", "61"] },
            ...(mountType === "Outside Mount" ? [{ key: "vertical_shim_layers", label: "Shim layers per bracket", field: "json:vertical_shim_layers", type: "select" as const, options: ["0", "1", "2"] }] : []),
          );
          if (mountType === "Inside Mount") {
            options.splice(1, 0, {
              key: "mount_depth_inches",
              label: "Mount Depth",
              field: "json:mount_depth_inches",
              type: "number",
              min: 0,
              max: 24,
              step: "0.0625",
              unit: '"',
            });
          }
          options.push(
            {
              key: "draw_direction",
              label: "Draw",
              field: "json:draw_direction",
              type: "buttons",
              options: VERTICAL_DRAW_OPTIONS,
            },
            {
              key: "side_by_side_position",
              label: "Side-by-Side",
              field: "json:side_by_side_position",
              type: "select",
              options: VERTICAL_SIDE_BY_SIDE_POSITIONS,
            },
          );
        }
        return options;
      }

      case "Smart Drapes": {
        const controlType = getFieldValue(design, "json:control_type");
        const options: GridOption[] = [
          {
            key: "mount",
            label: "Mount Type",
            field: "mount_type",
            type: "buttons",
            options: SMARTDRAPE_MOUNT_TYPES,
          },
          {
            key: "shade_type",
            label: "Shade Type",
            field: "shade_type",
            type: "buttons",
            options: SMARTDRAPE_SHADE_TYPES,
          },
          {
            key: "fabric",
            label: "Fabric",
            field: "fabric",
            type: "select",
            options: [] as readonly string[],
          },
          {
            key: "stack",
            label: "Stack Option",
            field: "json:stack_option",
            type: "buttons",
            options: controlType === "Motorized" ? ["Stack Right", "Stack Left", "Center Stack", "Center Opening"] : optionsJson.application === "Side by Side" ? [optionsJson.smartdrape_pair_position === "Right" ? "Stack Right" : "Stack Left", "Traveling Center Stack"] : ["Stack Right", "Stack Left", "Traveling Center Stack"],
          },
          {
            key: "control_type",
            label: "Control Type",
            field: "json:control_type",
            type: "buttons",
            options: motorizationEligibleControlOptions(
              SMARTDRAPE_CONTROL_TYPES,
              motorizationEligibility,
            ),
          },
          {
            key: "control_side",
            label: "Control Side",
            field: "json:control_side",
            type: "buttons",
            options: controlType === "Motorized" ? ["Left"] : optionsJson.stack_option === "Stack Left" ? ["Right"] : optionsJson.stack_option === "Stack Right" ? ["Left"] : optionsJson.stack_option === "Traveling Center Stack" ? ["Both"] : SMARTDRAPE_CONTROL_SIDES,
          },
        ];

        // Show motorization options if Motorized is selected
        if (controlType === "Motorized") {
          options.push({
            key: "motor_type",
            label: "Motor Type",
            field: "motor_type",
            type: "select",
            options: ["Norman Smart Rechargeable Battery", "Norman Smart AC Adapter"],
          });
          options.push({
            key: "hub_required",
            label: "Hub Required",
            field: "json:hub_required",
            type: "yes-no",
            noFirst: true,
          });
          options.push({
            key: "remote_type",
            label: "Remote Type",
            field: "remote_type",
            type: "select",
            options: ROMAN_REMOTES_NORMAN,
          });
        }

        const sdChoice=(key:string,label:string,choices:readonly string[]):GridOption=>({key,label,field:`json:${key}`,type:"select",options:choices});
        if(controlType !== "Motorized") {
          options.push(sdChoice("application","Shade Application",["Single Shade","Side by Side"]));
          if(optionsJson.application === "Side by Side")options.push(sdChoice("smartdrape_pair_id","Side-by-Side Group",["1","2","3","4","5","6","7","8","9","10"]),sdChoice("smartdrape_pair_position","Position in Pair",["Left","Right"]),sdChoice("smartdrape_center_keystone","Keystone at Center Join",["No","Yes"]));
        }
        options.push(sdChoice("vane_style","Vane Colors",["Single Color","Alternating"]),sdChoice("smartdrape_headrail_color","Headrail and Hardware Color",["Default",...SMARTDRAPE_HEADRAIL_COLORS]));
        if(optionsJson.vane_style === "Alternating")options.push(sdChoice("smartdrape_second_color","Second Alternating Fabric",smartdrapeSecondColors(optionsJson.fabric_color_code)));
        if(controlType === "Motorized") {
          const sdCount=(key:string,label:string,max=Number.MAX_SAFE_INTEGER):GridOptionNumber=>({key,label,field:`json:${key}`,type:"number",min:0,max,step:"1",placeholder:"0"});
          if(/rechargeable/i.test(String(design?.motor_type))) {
            options.push(sdChoice("smartdrape_charging_wand_length","Charging Extension Wand Length",SMARTDRAPE_CHARGING_WAND_LENGTHS),sdCount("smartdrape_extra_charging_kits","Extra Charging Kits for This Line",_lineItem.quantity));
            if([19.25,39].includes(Number(optionsJson.smartdrape_charging_wand_length)))options.push(sdChoice("smartdrape_charging_wand_color","Charging Wand Color",["Default",...SMARTDRAPE_CHARGING_WAND_COLORS]));
          }
          options.push(sdCount("smartdrape_repeaters","Repeaters for This Line",5),{key:"smartdrape_motor_network",label:"Motor Network Number",field:"json:smartdrape_motor_network",type:"number",min:1,step:"1",placeholder:"1"});
          if(optionsJson.hub_required===true || optionsJson.hub_required==="Yes")options.push({...sdCount("smartdrape_hub_quantity","Hubs for This Line"),placeholder:String(_lineItem.quantity||1)});
          if(design?.remote_type) {
            options.push({...sdCount("smartdrape_remote_quantity","Remote Controls for This Line"),placeholder:String(_lineItem.quantity||1)},{key:"smartdrape_remote_channel",label:"Shade Remote Channel",field:"json:smartdrape_remote_channel",type:"number",min:1,max:5,step:"1",placeholder:"1"});
            if(/smartdial/i.test(design.remote_type))options.push(sdCount("smartdrape_color_ring_sets","Extra SmartDial Color Ring Sets"));
            if(Number(optionsJson.smartdrape_remote_quantity)===0 && optionsJson.smartdrape_remote_quantity!=null)options.push({key:"existing_remote_work_order_number",label:"Existing Remote Work Order",field:"json:existing_remote_work_order_number",type:"text",placeholder:"Prior Norman work-order number"});
          }
        } else options.push(sdChoice("smartdrape_wand_color","Tilt Wand Color",["Default",...SMARTDRAPE_HEADRAIL_COLORS]),{key:"wand_drop_inches",label:"Wand Drop from Headrail",field:"json:wand_drop_inches",type:"number",min:12,max:90,step:"0.0625",unit:"in",placeholder:"Default"});
        options.push({ key: "installation_method", label: "Installation", field: "json:installation_method", type: "select", options: ["Wall Mount", "Ceiling Mount", "Ceiling Pocket Mount"] });
        options.push({key:"smartdrape_extra_vane_packs",label:"Extra Vane Packs per Shade",field:"json:smartdrape_extra_vane_packs",type:"number",min:0,step:"1",placeholder:"0"});
        if(Number(optionsJson.smartdrape_extra_vane_packs)>0)options.push(sdChoice("smartdrape_vane_pack_style","Extra Vane Pack Contents",["A — First, Middle and Last Vanes","B — Middle Vanes Only"]));
        if(controlType !== "Motorized")options.push({key:"smartdrape_extra_wands",label:"Extra Tilt Wands per Shade",field:"json:smartdrape_extra_wands",type:"number",min:0,step:"1",placeholder:"0"});
        options.push(sdChoice("smartdrape_keystone_joints","Keystones at Track Joints",smartdrapeKeystoneChoices(measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),controlType === "Motorized")));
        if(optionsJson.installation_method === "Wall Mount")options.push(sdChoice("long_l_bracket","Long L Brackets",["No","Yes"]),sdChoice("aluminum_shim","Aluminum Shims",["No","Yes"]));
        if(optionsJson.installation_method === "Ceiling Mount")options.push(sdChoice("smartdrape_ceiling_attachment","Ceiling Attachment",SMARTDRAPE_CEILING_ATTACHMENTS));
        if (optionsJson.installation_method === "Ceiling Pocket Mount") options.push(
          { key: "pocket_depth", label: "Pocket Depth", field: "json:pocket_depth_inches", type: "number", min: controlType === "Motorized" ? 5.125 : 4.875, step: "0.0625", unit: "in" },
          { key: "pocket_height", label: "Pocket Height", field: "json:pocket_height_inches", type: "number", min: 0, max: 4.625, step: "0.0625", unit: "in" },
        );
        return options;
      }

      default:
        return [];
    }
  };

  // The server checks the saved shelf program. The legacy preview below guesses
  // a paired-product program and can contradict a verified standalone shelf price.
  const serverPricedNormanShelf = isNormanGridDesign(design) && optionsJson.norman_grid_pricing === true;
  const palladianIssues = productType === "Palladian Shelf" && !serverPricedNormanShelf ? validateNormanFamilyRules({
    productId: "palladian_shelf", manufacturerId: "Norman", catalogVersion: "", catalogAsOf: "2026-09-19",
    programId: optionsJson.accompanying_product_id === "none" ? "palladian_shelf_without_product" : "palladian_shelf_with_product",
    quantity: _lineItem.quantity, widthInches: measurementToInches(_lineItem.width_whole, _lineItem.width_fraction),
    heightInches: measurementToInches(_lineItem.height_whole, _lineItem.height_fraction), options: {},
    configuration: { ...optionsJson, mount_type: design?.mount_type ?? null } as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  }) : [];
  const romanHardwareIssues=authoritativeV2 && productType === "Roman Shades" ? romanHardware({
    productId:"roman",manufacturerId:"Norman",catalogVersion:quoteV2CatalogVersionFor("roman","2026-09-20"),catalogAsOf:"2026-09-20",programId:String(optionsJson.fabric_program_id??""),
    quantity:_lineItem.quantity,widthInches:measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),heightInches:measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),options:{},
    configuration:{...optionsJson,mount_type:design?.mount_type??null,lift_system:design?.lift_system??null,shade_type:design?.shade_type??null,motor_type:design?.motor_type??null} as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  })?.issues ?? [] : [];
  const woodIssues = authoritativeV2 && productType === "Wood Blinds" ? validateNormanFamilyRules({
    productId:"wood_blinds",manufacturerId:"Norman",...normanBlindDraftCatalog("wood_blinds"),programId:String(optionsJson.fabric_program_id??""),
    quantity:_lineItem.quantity,widthInches:measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),heightInches:measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),options:{},
    configuration:{...optionsJson,...woodSavedCommonForDisplay(optionsJson,design?.quote_v2_selection,measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),_lineItem.quantity),mount_type:design?.mount_type??null,lift_system:design?.lift_system??null,motor_type:design?.motor_type??null,remote_type:design?.remote_type??null,valance:design?.valance??null} as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  }) : [];
  const smartprivacyIssues = authoritativeV2 && productType === "Faux Wood Blinds" && optionsJson.product_line === "SmartPrivacy" ? validateNormanFamilyRules({
    productId:"smartprivacy_faux",manufacturerId:"Norman",...normanBlindDraftCatalog("smartprivacy_faux"),programId:"smartprivacy_faux_2in_and_2_1_2in_slats_cordless",
    quantity:_lineItem.quantity,widthInches:measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),heightInches:measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),options:{},
    configuration:{...optionsJson,faux_blind_widths_inches:Number(optionsJson.faux_blind_count)===3?[1,2,3].map(n=>Number(optionsJson[`faux_blind_${n}_width_inches`])):undefined,mount_type:design?.mount_type??null,lift_system:design?.lift_system??null,motor_type:design?.motor_type??null,remote_type:design?.remote_type??null,valance:design?.valance??null,shade_type:design?.shade_type??null} as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  }) : [];
  const ultimateFauxIssues = authoritativeV2 && productType === "Faux Wood Blinds" && optionsJson.product_line === "Ultimate" ? validateNormanFamilyRules({
    productId:"faux_wood",manufacturerId:"Norman",...normanBlindDraftCatalog("faux_wood"),programId:String(optionsJson.fabric_program_id??""),
    quantity:_lineItem.quantity,widthInches:measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),heightInches:measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),options:{},
    configuration:{...optionsJson,...ultimateSavedCommonForDisplay(optionsJson,design?.quote_v2_selection,measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),_lineItem.quantity),faux_blind_widths_inches:Number(optionsJson.faux_blind_count)===3?[1,2,3].map(n=>Number(optionsJson[`faux_blind_${n}_width_inches`])):undefined,mount_type:design?.mount_type??null,lift_system:design?.lift_system??null,motor_type:design?.motor_type??null,remote_type:design?.remote_type??null,valance:design?.valance??null,shade_type:design?.shade_type??null} as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  }) : [];
  let gridOptions = getGridOptions();
  const smartdrapeIssues = productType === "Smart Drapes" && design?.supplier === "Norman" ? ((context: import("@/lib/quote-v2/core").SelectionContext) => [...validateNormanFamilyRules(context),...validateNormanShadeMotorization(context).filter(i=>i.severity==="hard_block" && !i.ruleId.includes("canonical_components") && !i.ruleId.startsWith("smartdrape.accessory."))])({
    productId:"smartdrape",manufacturerId:"Norman",catalogVersion:"",catalogAsOf:"2026-09-19",programId:String(optionsJson.fabric_program_id??"smartdrape_smartdrape_light_filtering"),
    quantity:_lineItem.quantity,widthInches:measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),heightInches:measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),options:{},
    configuration:{...optionsJson,mount_type:design?.mount_type??null,lift_system:design?.lift_system??null,motor_type:design?.motor_type??null,remote_type:design?.remote_type??null,shade_type:design?.shade_type??null} as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  }) : [];
  const perfectsheerIssues = productType === "Sheer Shades" && design?.supplier === "Norman" ? ((context: import("@/lib/quote-v2/core").SelectionContext) => [...validateNormanFamilyRules(context), ...validateNormanShadeMotorization(context).filter(i=>i.severity === "hard_block" && !i.ruleId.includes("canonical_components") && !i.ruleId.includes("panel_allocation"))])({
    productId:"perfectsheer",manufacturerId:"Norman",catalogVersion:"",catalogAsOf:"2026-09-19",programId:"perfectsheer_perfectsheer_shades_light_filtering",
    quantity:_lineItem.quantity,widthInches:measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),heightInches:measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),options:{},
    configuration:{...optionsJson,...perfectsheerSavedCommonForDisplay(optionsJson,design?.quote_v2_selection,measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),_lineItem.quantity),mount_type:design?.mount_type??null,lift_system:design?.lift_system??null,motor_type:design?.motor_type??null,remote_type:design?.remote_type??null,valance:design?.valance??null} as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  }) : [];
  const baseIssueSelection = authoritativeV2 && optionsJson.base_configuration_version ? {
    manufacturerId: design?.supplier ?? '', productId: String(optionsJson.catalog_product_id ?? ''),
    programId: String(optionsJson.catalog_program_id ?? ''), catalogVersion: '', catalogAsOf: '2026-09-28',
    widthInches: measurementToInches(_lineItem.width_whole, _lineItem.width_fraction),
    heightInches: measurementToInches(_lineItem.height_whole, _lineItem.height_fraction), quantity: _lineItem.quantity,
    options: {}, configuration: {...optionsJson, fabric: design?.fabric, mount_type: design?.mount_type, louver_size: design?.louver_size},
  } as import("@/lib/quote-v2/core").SelectionContext : undefined;
  const honeycombMountingIssues = productType === "Honeycomb Shades" && authoritativeV2 ? ((context: import("@/lib/quote-v2/core").SelectionContext) => [...validateHoneycombMounting(context), ...(honeycombChargingClearance(context)?.issues ?? [])])({
    manufacturerId:"norman",productId:/Patio Door Vertical/.test(String(optionsJson.honeycomb_application)) ? "vertical_honeycomb" : "honeycomb",catalogAsOf:"2026-09-20",catalogVersion:quoteV2CatalogVersionFor("honeycomb",new Date().toISOString().slice(0,10)),programId:"preview",quantity:_lineItem.quantity,widthInches:measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),heightInches:measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),options:{},configuration:{...optionsJson,application:String(optionsJson.honeycomb_application ?? "Standard Horizontal"),cell_size:String(optionsJson.cell_size ?? ""),mount_type:design?.mount_type,lift_system:design?.lift_system,motor_type:design?.motor_type} as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  }) : [];
  const smartfoldIssues = productType === "SmartFold Shades" ? validateNormanFamilyRules({
    productId:"smartfold",manufacturerId:"Norman",catalogVersion:"",catalogAsOf:"2026-09-19",programId:"smartfold_smartfold_shades",
    quantity:_lineItem.quantity,widthInches:measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),heightInches:measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),options:{},
    configuration:{...optionsJson,...smartfoldSavedCommonValanceForDisplay(optionsJson,design?.quote_v2_selection,measurementToInches(_lineItem.width_whole,_lineItem.width_fraction),measurementToInches(_lineItem.height_whole,_lineItem.height_fraction),_lineItem.quantity),mount_type:design?.mount_type??null,lift_system:design?.lift_system??null,motor_type:design?.motor_type??null,remote_type:design?.remote_type??null,valance:design?.valance??null} as import("@/lib/quote-v2/core").SelectionContext["configuration"],
  }) : [];
  if (authoritativeV2 && ["Honeycomb Shades", "Roman Shades", "SmartFold Shades", "Sheer Shades"].includes(productType) && /motor|autowand/i.test(String(design?.lift_system))) {
    if (!(productType === "Roman Shades" && /common valance/i.test(String(design?.shade_type)))) gridOptions.push({ key: "motor_position", label: productType === "Roman Shades" && /day.*night/i.test(String(design?.shade_type)) ? "Front Roman Motor Position" : "Motor Position", field: "json:motor_position", type: "buttons", options: ["Left", "Right"] });
    if (/low voltage|12v/i.test(String(design?.motor_type))) {
      const automate = /automate|12v/i.test(String(design?.motor_type));
      gridOptions.push({ key: "dc_power_supply", label: "Power Supply", field: "json:dc_power_supply", type: "select", options: automate ? ["External Battery Pack", "DC Distribution Panel"] : ["Direct Building Low Voltage", "DC Distribution Panel"] });
      if (/distribution panel/i.test(String(optionsJson.dc_power_supply))) gridOptions.push({ key: "shared_power_panel_id", label: "Connect to Shared Panel", field: "json:shared_power_panel_id", type: "select", options: Array.from({ length: 50 }, (_, i) => `Panel ${i + 1}`) });
    }
  }
  if (["Faux Wood Blinds", "Wood Blinds", "Mini Blinds"].includes(productType)) {
    gridOptions.push({
      key: "control_side",
      label: "Wand Side (from inside the room)",
      field: "json:control_side",
      type: "buttons",
      options: productType === "Faux Wood Blinds" && optionsJson.product_line === "SmartPrivacy" ? ["Left"] : (["Wood Blinds", "Mini Blinds"].includes(productType) || productType === "Faux Wood Blinds" && optionsJson.product_line === "Ultimate" && Number(optionsJson.faux_blind_count ?? 1) === 1) && measurementToInches(_lineItem.width_whole, _lineItem.width_fraction) - (design?.mount_type === "Inside Mount" ? 0.375 : 0) < 15 ? ["Center"] : ["Left", "Right"],
    });
  }


  const handleRollerFabricSelect = (fabricColor: MtsRollerFabricColor) => {
    setOpenOptionField(null);
    onUpdateFields({
      fabric: fabricColor.collection,
      ...baseProgramMaterial(resolveBaseFabricProgram(optionsJson,fabricColor.programId)),
      options_json: {
        ...resolveBaseFabricProgram(withoutProductColorDetails(optionsJson),fabricColor.programId),
        [ROLLER_FABRIC_COLOR_ID_DETAIL]: fabricColor.id,
        [PRODUCT_COLOR_PRODUCT_ID_DETAIL]: "roller",
        [PRODUCT_COLOR_PROGRAM_DETAIL]: fabricColor.programId,
        [ROLLER_FABRIC_COLOR_COLLECTION_DETAIL]: fabricColor.collection,
        [ROLLER_FABRIC_COLOR_CODE_DETAIL]: fabricColor.colorCode,
        [ROLLER_FABRIC_COLOR_NAME_DETAIL]: fabricColor.colorName,
        [ROLLER_FABRIC_COLOR_TYPE_DETAIL]: fabricColor.fabricType,
      },
    });
  };

  const handleRollerFabricClear = () => {
    setOpenOptionField("fabric");
    onUpdateFields({
      fabric: null,
      ...baseProgramMaterial(clearBaseFabricOptions(optionsJson)),
      options_json: clearBaseFabricOptions(withoutProductColorDetails(optionsJson)),
    });
  };

  const handleBackRollerFabricSelect = (fabricColor: MtsRollerFabricColor) => {
    setOpenOptionField(null);
    onUpdateFields({
      options_json: {
        ...withoutBackFabricColorDetails(optionsJson),
        back_fabric: String(optionsJson.back_fabric || fabricColor.collection),
        back_fabric_color: fabricColor.label,
        [BACK_FABRIC_COLOR_ID_DETAIL]: fabricColor.id,
        [BACK_FABRIC_PRODUCT_ID_DETAIL]: "roller",
        [BACK_FABRIC_PROGRAM_DETAIL]: fabricColor.programId,
        [BACK_FABRIC_COLLECTION_DETAIL]: fabricColor.collection,
        [BACK_FABRIC_CODE_DETAIL]: fabricColor.colorCode,
        [BACK_FABRIC_NAME_DETAIL]: fabricColor.colorName,
        [BACK_FABRIC_TYPE_DETAIL]: fabricColor.fabricType,
      },
    });
  };

  const handleBackProductColorSelect = (fabricColor: ProductColorOption) => {
    setOpenOptionField(null);
    const surchargeId = fabricColor.automaticDetails[PRODUCT_COLOR_SURCHARGE_DETAIL];
    onUpdateFields({
      options_json: {
        ...withoutBackFabricColorDetails(optionsJson),
        back_fabric: String(optionsJson.back_fabric || fabricColor.collection),
        back_fabric_color: getMtsProductColorValue(fabricColor),
        [BACK_FABRIC_COLOR_ID_DETAIL]: fabricColor.id,
        [BACK_FABRIC_PRODUCT_ID_DETAIL]: fabricColor.productId,
        [BACK_FABRIC_PROGRAM_DETAIL]: fabricColor.programId,
        [BACK_FABRIC_COLLECTION_DETAIL]: fabricColor.collection,
        [BACK_FABRIC_CODE_DETAIL]: fabricColor.colorCode,
        [BACK_FABRIC_NAME_DETAIL]: fabricColor.colorName,
        [BACK_FABRIC_TYPE_DETAIL]: fabricColor.fabricType,
        ...(surchargeId ? { [BACK_FABRIC_SURCHARGE_DETAIL]: surchargeId } : {}),
      },
    });
  };

  const handleBackFabricColorClear = () => {
    setOpenOptionField("json:back_fabric_color");
    onUpdateFields({ options_json: withoutBackFabricColorDetails(optionsJson) });
  };

  const handleProductColorSelect = (field: string, fabricColor: ProductColorOption) => {
    setOpenOptionField(null);

    const selectedValue = getMtsProductColorValue(fabricColor);
    let nextJson: Record<string, unknown> = {
      ...resolveBaseFabricProgram(withoutProductColorDetails(optionsJson),fabricColor.programId),
      ...fabricColor.automaticDetails,
      [PRODUCT_COLOR_ID_DETAIL]: fabricColor.id,
      [PRODUCT_COLOR_PRODUCT_ID_DETAIL]: fabricColor.productId,
      [PRODUCT_COLOR_PROGRAM_DETAIL]: fabricColor.programId,
      [PRODUCT_COLOR_COLLECTION_DETAIL]: fabricColor.collection,
      [PRODUCT_COLOR_CODE_DETAIL]: fabricColor.colorCode,
      [PRODUCT_COLOR_NAME_DETAIL]: fabricColor.colorName,
      [PRODUCT_COLOR_TYPE_DETAIL]: fabricColor.fabricType,
    };
    const patch: Record<string, unknown> = {...baseProgramMaterial(nextJson)};
    const jsonKey = getJsonFieldKey(field);

    if (jsonKey) {
      nextJson = { ...nextJson, [jsonKey]: selectedValue };
    } else {
      patch[field] = selectedValue;
    }

    if (productType === "Roman Shades") {
      nextJson.roman_fabric_category = fabricColor.collection;
      if(authoritativeV2){
        const choices=romanFabricConstructionChoices(fabricColor.colorCode,nextJson.fold_style,nextJson.fabric_orientation);
        if(!choices.orientations.includes(String(nextJson.fabric_orientation??''))) nextJson.fabric_orientation=null;
        if(!choices.seams.includes(String(nextJson.seaming??''))) nextJson.seaming=null;
      }
      if (authoritativeV2 && !romanReturnOptions(design?.mount_type,design?.valance,fabricColor.collection,fabricColor.colorCode).includes(String(nextJson.valance_returns ?? ''))) nextJson.valance_returns = null;
      if (!romanFabricPatternOptions(fabricColor.colorCode).includes("Reverse")) nextJson.roman_fabric_pattern = "Standard";
      if (
        nextJson.fold_style === "Edge Banded" &&
        typeof nextJson.banding_color === "string" &&
        nextJson.banding_color
          .toUpperCase()
          .startsWith(`${fabricColor.colorCode.toUpperCase()} `)
      ) {
        nextJson.banding_color = null;
      }
    }

    if (productType === "Honeycomb Shades") {
      const inferredCellSize = getHoneycombCellSizeFromProgram(fabricColor.programId);
      const inferredLightControl = getLightControlFromProductColor(fabricColor);
      if (inferredCellSize && !nextJson.cell_size) nextJson.cell_size = inferredCellSize;
      if (inferredLightControl && (nextJson.base_configuration_version || !nextJson.light_control)) nextJson.light_control = inferredLightControl;
    }

    if (productType === "Sheer Shades") {
      const inferredLightControl = getLightControlFromProductColor(fabricColor);
      if (inferredLightControl) nextJson.light_control = inferredLightControl;
    }

    if (productType === "SmartFold Shades" && fabricColor.collection !== "Impressions") nextJson.smartfold_fabric_pattern="Standard";
    if (productType === "Smart Drapes") {
      const inferredShadeType = getSmartDrapeShadeTypeFromProductColor(fabricColor);
      if (inferredShadeType) patch.shade_type = inferredShadeType;
    }

    if (productType === "Vertical Blinds") {
      nextJson.fabric_group = getVerticalFabricGroupSelection(fabricColor.collection);
    }

    if (productType === "Faux Wood Blinds") {
      const identity = buildFauxWoodColorIdentityPatch(
        nextJson,
        fabricColor,
        authoritativeV2,
      );
      nextJson = identity.optionsJson;
      Object.assign(patch, identity.designFields);
    }

    if (productType === "Mini Blinds") {
      nextJson.slat_finish = CITYLIGHTS_FINISH_BY_CODE[fabricColor.colorCode] ?? "Standard";
    }

    onUpdateFields({
      ...patch,
      options_json: nextJson,
    });
  };

  const handleProductColorClear = (field: string) => {
    setOpenOptionField(field);

    let nextJson = clearBaseFabricOptions(withoutProductColorDetails(optionsJson));
    const jsonKey = getJsonFieldKey(field);
    if (jsonKey && !(optionsJson.base_configuration_version && jsonKey === "fabric_group")) {
      nextJson = { ...nextJson, [jsonKey]: null };
    }

    onUpdateFields({
      ...(field === "fabric" ? { fabric: null } : {}),
      ...baseProgramMaterial(nextJson),
      ...(optionsJson.base_configuration_version && productType === "Smart Drapes" ? {shade_type: null} : {}),
      options_json: nextJson,
    });
  };

  // Create fabric groups for dropdowns
  const getFabricGroups = (): GridSelectGroup[] | undefined => {
    if (productType === "Honeycomb Shades") {
      const cellSize = getFieldValue(design, "json:cell_size");
      if (cellSize) {
        return getHoneycombFabricGroups(cellSize);
      }
    }
    return undefined;
  };

  if (!mobilePresentation) gridOptions = quotePricingInputs(gridOptions);

  const rollerMoreOptionFields = design?.supplier === "Norman"
    ? NORMAN_ROLLER_MORE_OPTION_FIELDS
    : ROLLER_MORE_OPTION_FIELDS;
  const mainGridOptions =
    !mobilePresentation && productType === "Roller Shades"
      ? gridOptions.filter((option) => !rollerMoreOptionFields.has(option.field))
      : gridOptions;
  const moreGridOptions =
    !mobilePresentation && productType === "Roller Shades"
      ? gridOptions.filter((option) => rollerMoreOptionFields.has(option.field))
      : [];
  const optionRows = partitionOptionSlots(
    mainGridOptions,
    getShadeMandatoryFields(productType, gridOptions)
  );
  const moreOptionRows = partitionOptionSlots(moreGridOptions, []);
  const moreEditableOptionRows = getEditableOptionRows(moreOptionRows, design, openOptionField);
  const confirmedOptions = getConfirmedOptionItems(design, gridOptions);
  const editableOptionRows = mobilePresentation
    ? optionRows
    : getEditableOptionRows(optionRows, design, openOptionField);
  const productColorLookupOptions =
    productType === "Honeycomb Shades"
      ? { ...optionsJson, lift_system: design?.lift_system ?? null }
      : optionsJson;
  const hasAnySelectedOption = gridOptions.some((option) =>
    hasOptionValue(getFieldValue(design, option.field))
  );

  const renderOptionControl = (opt: GridOption) => {
    const value = getFieldValue(design, opt.field);

    if (opt.type === "buttons") {
      return (
        <GridButtonGroup
          label={opt.label}
          options={opt.options}
          value={value}
          hideLabel
          onChange={(v) => {
            commitOptionUpdate(opt.field, v);
          }}
        />
      );
    }

    if (productType === "Palladian Shelf" && opt.field === "json:accompanying_product_id") {
      return <select aria-label="Accompanying Product" className="w-full rounded border p-2" value={value ?? ""} onChange={e => {
        onUpdateFields({ options_json: { ...optionsJson, accompanying_product_id: e.target.value, accompanying_line_id: null, ...(e.target.value === "none" ? { shelf_measurement_basis: "Custom" } : {}) } });
      }}><option value="">Select</option><option value="none">Shelf ordered separately</option>{PALLADIAN_WITH_PRODUCT_IDS.map(id => <option key={id} value={id}>{getProduct(id)?.name ?? id}</option>)}</select>;
    }
    if (opt.type === "select") {
      if (opt.field === "json:back_fabric_color" && productType === "Roman Shades") {
        const backFabric = stringOption(optionsJson, "back_fabric");
        return (
          <RollerFabricAutocomplete
            value={value}
            optionsJson={optionsJson}
            metadataKeys={BACK_FABRIC_METADATA_KEYS}
            allowedCollections={backFabric ? [backFabric] : authoritativeV2 ? romanCurrentRearCollections : ROMAN_BACK_SHADE_FABRICS}
            allowedColorCodes={authoritativeV2 ? romanCurrentRearCodes : undefined}
            hideLabel
            mobilePresentation={mobilePresentation}
            onSelect={handleBackRollerFabricSelect}
            onClear={handleBackFabricColorClear}
          />
        );
      }

      if (opt.field === "json:back_fabric_color" && productType === "Honeycomb Shades") {
        const backFabric = stringOption(optionsJson, "back_fabric");
        return (
          <ProductColorAutocomplete
            productType={productType}
            field={opt.field}
            value={value}
            optionsJson={{
              ...productColorLookupOptions,
              cell_size: optionsJson.rear_cell_size ?? optionsJson.cell_size,
              light_control: null,
            }}
            metadataKeys={BACK_FABRIC_METADATA_KEYS}
            allowedCollections={backFabric ? [backFabric] : undefined}
            hideLabel
            mobilePresentation={mobilePresentation}
            onSelect={handleBackProductColorSelect}
            onClear={handleBackFabricColorClear}
          />
        );
      }

      if (supportsMtsProductColorSearch(productType, opt.field, optionsJson)) {
        return (
          <ProductColorAutocomplete
            productType={productType}
            field={opt.field}
            value={value}
            optionsJson={productColorLookupOptions}
            hideLabel
            mobilePresentation={mobilePresentation}
            onSelect={(fabricColor) => {
              handleProductColorSelect(opt.field, fabricColor);
              setOpenOptionField(null);
            }}
            onClear={() => {
              handleProductColorClear(opt.field);
              setOpenOptionField(null);
            }}
          />
        );
      }

      if (productType === "Roller Shades" && opt.field === "fabric") {
        return (
          <RollerFabricAutocomplete
            value={value}
            optionsJson={optionsJson}
            hideLabel
            mobilePresentation={mobilePresentation}
            onSelect={(fabricColor) => {
              handleRollerFabricSelect(fabricColor);
              setOpenOptionField(null);
            }}
            onClear={() => {
              handleRollerFabricClear();
              setOpenOptionField(null);
            }}
          />
        );
      }

      const fabricGroups = opt.field === "fabric" ? getFabricGroups() : undefined;
      return (
        <GridSelect
          label={opt.label}
          options={opt.options}
          value={value}
          grouped={fabricGroups}
          hideLabel
          onChange={(v) => {
            commitOptionUpdate(opt.field, v);
          }}
        />
      );
    }

    if (opt.type === "text") return <GridTextInput label={opt.label} value={value} placeholder={opt.placeholder} onChange={v=>commitOptionUpdate(opt.field,v)} />;

    if (opt.type === "number") {
      return (
        <GridNumberInput
          label={opt.label}
          value={value}
          min={opt.min}
          max={opt.max}
          step={opt.step}
          placeholder={opt.placeholder}
          unit={opt.unit}
          hideLabel
          onChange={(v) => {
            commitOptionUpdate(opt.field, v);
          }}
          onClear={authoritativeV2 ? () => handleUpdate(opt.field, null) : undefined}
        />
      );
    }

    return (
      <GridYesNo
        label={opt.label}
        value={value}
        noFirst={opt.noFirst}
        hideLabel
        onChange={(v) => {
          commitOptionUpdate(opt.field, v);
        }}
      />
    );
  };

  const renderOptionSlot = (opt: GridOption, requirement: OptionSlotRequirement) => (
    <OptionSlot
      key={opt.key}
      option={opt}
      value={getOptionSlotValue(design, opt.field)}
      requirement={requirement}
      isOpen={openOptionField === opt.field}
      onToggle={() => setOpenOptionField((field) => (field === opt.field ? null : opt.field))}
      renderSelectedDirect={
        mobilePresentation ||
        shouldRenderMotorizationControlDirect(opt.field) ||
        opt.type === "number" || opt.type === "text" ||
        (opt.type === "select" &&
          opt.field !== "json:back_fabric_color" &&
          !supportsMtsProductColorSearch(productType, opt.field, optionsJson) &&
          !(productType === "Roller Shades" && opt.field === "fabric"))
      }
    >
      {renderOptionControl(opt)}
    </OptionSlot>
  );

  const handleConfirmedOptionReset = (field: string) => {
    if (productType === "Roller Shades" && rollerMoreOptionFields.has(field)) setShowMoreOptions(true);
    handleUpdate(field, null);
    setOpenOptionField(field);
  };

  const selectedSideBySidePosition = stringOption(
    optionsJson,
    "side_by_side_position",
  );
  const romanSideBySideEnabled =
    optionsJson.side_by_side === true ||
    ["yes", "true", "1"].includes(
      String(optionsJson.side_by_side || "").trim().toLowerCase(),
    );
  const showSideBySidePairSelector =
    authoritativeV2 &&
    ((productType === "Roman Shades" && romanSideBySideEnabled) ||
      (productType === "Honeycomb Shades" &&
      stringOption(optionsJson, "honeycomb_application") === "Side-by-Side") ||
      (productType === "Vertical Blinds" &&
        Boolean(selectedSideBySidePosition) &&
        selectedSideBySidePosition !== "Not Side-by-Side"));
  const rollerMotorized =
    collectsV2PricingFields &&
    productType === "Roller Shades" &&
    motorizationEligibility.eligible &&
    design?.lift_system === "Motorized";
  const savedMotorizedSelection =
    Boolean(design?.lift_system?.startsWith("Motorized")) ||
    stringOption(optionsJson, "control_type") === "Motorized";
  const unsupportedSavedMotorization =
    authoritativeV2 &&
    savedMotorizedSelection &&
    !motorizationEligibility.eligible;
  const rollerPowerConfiguration = stringOption(optionsJson, "power_configuration");
  const rollerPricedMotor = expectedRollerMotorForPowerConfiguration(
    rollerPowerConfiguration,
  );

  return (
    <div className="space-y-3">
      {lotusFauxWood && lotusCustomerDeliveryBlock(LOTUS_FAUX_WOOD_PRODUCT_ID, String(optionsJson.catalog_program_id ?? optionsJson.quote_lab_program_id ?? ""), design?.mount_type) ? (
        <div
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
          data-testid="lotus-faux-authority-status"
          role="alert"
        >
          <strong>Lotus pricing is draft-only.</strong>{" "}
          {lotusCustomerDeliveryBlock(LOTUS_FAUX_WOOD_PRODUCT_ID, String(optionsJson.catalog_program_id ?? optionsJson.quote_lab_program_id ?? ""), design?.mount_type)} For a split opening, enter every measured blind width; no component width is inferred.
        </div>
      ) : null}
      {!mobilePresentation && <ConfirmedOptionStrip
        items={confirmedOptions}
        editingField={openOptionField}
        onReset={handleConfirmedOptionReset}
      />}

      {unsupportedSavedMotorization ? (
        <div
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-950"
          data-testid="motorization-catalog-blocked"
          role="alert"
        >
          <strong>Motorization needs manufacturer re-selection.</strong>{" "}
          The saved motor choice is preserved. Automatic pricing requires a
          supported motor configuration for the selected manufacturer and product.
          You can still save a custom price and send the quote.
        </div>
      ) : null}

      {rollerMotorized && !rollerPowerConfiguration ? (
        <div
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
          data-testid="roller-motorization-required"
        >
          <strong>Complete motorization:</strong>{" "}
          Select Motor / Power System. The price updates automatically after selection.
        </div>
      ) : null}

      {rollerMotorized && rollerPowerConfiguration && rollerPricedMotor ? (
        <div
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-950"
          data-testid="roller-motorization-complete"
        >
          <strong>Motorization complete:</strong> {rollerPowerConfiguration} · Priced motor: {rollerPricedMotor}
        </div>
      ) : null}

      <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={honeycombMountingIssues} gridOptionQuoting={authoritativeV2} />
      {authoritativeV2 && productType === "Roman Shades" && /motor/i.test(String(design?.lift_system)) && /common valance/i.test(String(design?.shade_type)) && <p className="text-sm text-slate-700">Two motors: the left shade has its motor on the left; the right shade has its motor on the right. Each shade retains its own width.</p>}
      {productType === "Faux Wood Blinds" && optionsJson.product_line === "Ultimate" && Boolean(optionsJson.ultimate_common_group) && optionsJson.ultimate_common_group !== "None" && <p className="text-sm text-slate-700">Use the same common-valance group and shared valance choices on each blind line. Number blinds from left to right and enter the gap after each blind; the last gap is zero. Common-valance pricing requires dealer confirmation.</p>}
      {productType === "Sheer Shades" && Boolean(optionsJson.perfectsheer_common_valance_id) && <p className="text-sm text-slate-700">Use the same valance group on each shade line. Number shades from left to right and enter the gap after each shade; the last gap is zero. The shared valance and keystone charges appear on the leftmost shade.</p>}
      {((productType === "SmartFold Shades" && optionsJson.smartfold_keystone_layout === "At Gaps Between Shades") || (productType === "Sheer Shades" && optionsJson.perfectsheer_keystone_layout === "At Gaps Between Shades")) && <p className="text-sm text-slate-700">Save every common-valance shade to establish its gaps. Zero-gap joints follow the shade boundaries. For each positive gap, enter the measured joint position from the left end of the finished valance. If the valance and shade span widths differ, measure the first shade offset; a negative offset means the shade starts left of the valance.</p>}
      {productType === "SmartFold Shades" && Boolean(optionsJson.smartfold_common_valance_id) && <p className="text-sm text-slate-700">Use the same valance group on each shade line. Number shades from left to right and enter the gap after each shade; the last gap is zero. Shared valance, Light Guard and keystone charges appear on the leftmost shade.</p>}
      {productType === "SmartFold Shades" && /cordless/i.test(String(design?.lift_system)) && <p className="text-sm text-slate-700">One complimentary 30-inch fiberglass pole is included per cordless SmartFold order. Additional poles are charged per shade.</p>}
      <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={romanHardwareIssues} gridOptionQuoting={authoritativeV2} />
      <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={woodIssues} gridOptionQuoting={authoritativeV2} />
      <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={smartprivacyIssues} gridOptionQuoting={authoritativeV2} />
      <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={ultimateFauxIssues} gridOptionQuoting={authoritativeV2} />
      <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={smartdrapeIssues} gridOptionQuoting={authoritativeV2} />
      <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={perfectsheerIssues} gridOptionQuoting={authoritativeV2} />
      <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={smartfoldIssues} gridOptionQuoting={authoritativeV2} />
      {productType === "Palladian Shelf" && <div className="text-sm text-slate-700">
        <p>Inside mount only. Order a separate shelf for Faux Wood, San Clemente, Synchrony and SmartDrape. Default paired measurements include a 1/32-inch shelf width deduction; custom finished measurements have no deduction.</p>
        <QuoteConfigurationIssues baseSelection={baseIssueSelection} issues={palladianIssues} gridOptionQuoting={authoritativeV2} />
      </div>}
      {productType === "Palladian Shelf" && optionsJson.accompanying_product_id && optionsJson.accompanying_product_id !== "none" ? (
        <label className="block text-sm">Accompanying quote line
          <select className="mt-1 block w-full rounded border p-2" value={String(optionsJson.accompanying_line_id ?? "")} onChange={event => onUpdateFields({ options_json: { ...optionsJson, accompanying_line_id: event.target.value || null } })}>
            <option value="">Select quote line</option>
            {sideBySideLineOptions.filter(row => row.lineId !== _lineItem.id && (row.design.options_json?.catalog_product_id ?? row.design.options_json?.quote_lab_product_id) === optionsJson.accompanying_product_id && row.design.supplier === "Norman").map(row => <option key={row.lineId} value={row.lineId}>{row.label}</option>)}
          </select>
        </label>
      ) : null}

      {showSideBySidePairSelector ? (
        <SideBySidePairSelector
          value={stringOption(optionsJson, "side_by_side_match_line_id")}
          options={sideBySideLineOptions}
          onChange={(lineId) => onSideBySidePairChange(lineId)}
        />
      ) : null}

      {(editableOptionRows.mandatory.length > 0 || editableOptionRows.optional.length > 0) && (
        <OptionSlotRows
          mandatoryOptions={editableOptionRows.mandatory}
          optionalOptions={editableOptionRows.optional}
          renderSlot={renderOptionSlot}
        />
      )}

      {gridOptions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {mobilePresentation ? <h3 className="text-sm font-bold">Additional product and installation options</h3> : <button
              type="button"
              aria-expanded={showMoreOptions}
              onClick={() => setShowMoreOptions((value) => !value)}
              className="quote-more-options-button"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              More Options
            </button>}
          </div>

          {(mobilePresentation || showMoreOptions) && (
            <div className="space-y-2">
              {moreGridOptions.length > 0 &&
                (moreEditableOptionRows.mandatory.length > 0 ||
                  moreEditableOptionRows.optional.length > 0) && (
                  <OptionSlotRows
                    mandatoryOptions={moreEditableOptionRows.mandatory}
                    optionalOptions={moreEditableOptionRows.optional}
                    renderSlot={renderOptionSlot}
                  />
                )}
              <div className="quote-style-option-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-3 gap-y-2">
                {mobilePresentation ? (
                  <MobileInstallOptions
                    options={INSTALL_MORE_OPTIONS.map((opt) => ({
                      field: opt.field,
                      label: MOBILE_INSTALL_LABELS[opt.field as keyof typeof MOBILE_INSTALL_LABELS],
                      value: getFieldValue(design, opt.field),
                    }))}
                    onChange={handleUpdate}
                  />
                ) : (
                  INSTALL_MORE_OPTIONS.map((opt) => (
                    <GridYesNo
                      key={opt.key}
                      label={opt.label}
                      value={getFieldValue(design, opt.field)}
                      onChange={(v) => handleUpdate(opt.field, v)}
                      noFirst={opt.noFirst}
                    />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {!mobilePresentation && authoritativeV2 && design ? (
        <CustomModePanel lineItem={_lineItem} design={design} />
      ) : null}


    </div>
  );
}

// --- Specialty Shape Grid (kept from original) ---

function SpecialtyShapeGrid({
  shapes,
  categories,
  onSelect,
}: {
  shapes: SpecialtyShape[];
  categories: readonly string[];
  onSelect: (label: string) => void;
}) {
  return (
    <div className="space-y-6">
      {categories.map((category) => {
        const categoryShapes = shapes.filter((s) => s.category === category);
        if (categoryShapes.length === 0) return null;
        return (
          <div key={category} className="space-y-3">
            <h4 className="text-sm font-bold">{category}</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {categoryShapes.map((shape) => (
                <button
                  key={shape.id}
                  onClick={() => onSelect(shape.label)}
                  className="flex flex-col items-center gap-2 p-3 rounded-xl border-2 border-border bg-background hover:bg-accent hover:border-primary/50 transition-all group"
                >
                  <div className="w-full aspect-square flex items-center justify-center bg-accent/50 rounded-lg overflow-hidden">
                    {(() => { const sketch = specialtyShutterSketch('Shutters', [`Specialty shape: ${shape.label}`]); return sketch ? <SpecialtyShutterSketch sketch={sketch}/> : <span className="text-xs text-center text-muted-foreground px-1">{shape.label}</span>; })()}
                  </div>
                  <span className="text-xs font-medium text-center leading-tight">
                    {shape.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
