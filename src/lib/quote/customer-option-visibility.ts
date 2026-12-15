/**
 * Customer quote text only. Staff screens and order payloads keep every saved key.
 *
 * Configurator families (inspected from the quote builder and Sundance cellular
 * configuration). Meaningful product facts for these lines are stored on
 * unprefixed fields (color, slat size, valance, lift, fabric name/color).
 *
 * wood_*: every key the builder writes is mount hardware, wand drop, shim,
 * bracket, hold-down, keystone layout, cutout measurement, grouping, or a
 * routing tag. None is a product name, color/stain, louver size, frame style,
 * fabric, opacity, or lift. Allowlist is empty.
 *
 * smartprivacy_*: same hardware and recess set as wood (wand drop, mount fit,
 * shim, returns size, bracket, hold-down, side support). Allowlist is empty.
 *
 * sundance_cellular_*: keep the operating system, rail color/finish, specialty
 * shape name, and stack in plain words. Hide ids, codes, program ids, size
 * basis, mount depth, recess, template references, side measurements, geometry,
 * assembly flags, and accessory/cutout/pole quantities.
 */
export const WOOD_CUSTOMER_OPTION_KEYS = [] as const;

export const SMARTPRIVACY_CUSTOMER_OPTION_KEYS = [] as const;

export const SUNDANCE_CELLULAR_CUSTOMER_OPTION_KEYS = [
  "sundance_cellular_system",
  "sundance_cellular_rail_color",
  "sundance_cellular_shape",
  "sundance_cellular_stack",
] as const;

const CUSTOMER_OPTION_PREFIXES = ["live_", "internal_", "onyx_portal_", "assumption_", "manual_"];

const CUSTOMER_OPTION_SUFFIXES = ["_flag", "_flags", "_note", "_net"];

const CUSTOMER_OPTION_KEYS = new Set([
  "flag",
  "flags",
  "line_ref",
  "quote_ref",
  "observed_at",
  "portal_draft_id",
  "msrp",
  "msrp_shown",
  "price_basis",
  "norman_defaults",
  "defaults_flag",
  "height_assumption",
  "width_basis",
  "onyx_draft_id",
  "top_treatment_class",
  "cordless_reason",
  "remotes_and_wands_in_line",
  "live_record_path",
  "live_lookup_source",
  "live_combined_net",
  "live_spec_hash",
  "live_spec_path",
  "charging_port_socket",
  "port_color",
  "power_location",
  "charging_wand_qty",
  "hub",
  "hub_qty",
  "repeater",
  "smartsense",
  "extension_pole",
  "remote_qty",
  "charger_qty",
  "remote_channels",
  "no_motor",
  "no_remote",
  "bracket",
  "roll_type",
  "hem_bar",
  "hardware_color",
  "end_cap",
  "control_side",
  "valance_return_size",
  "back_fabric_collection",
  "back_fabric_color_code",
  "back_fabric_color_name",
  "back_fabric_type",
  "fabric_pattern_code",
]);

const FAMILY_ALLOWLISTS: Array<[string, ReadonlySet<string>]> = [
  ["sundance_cellular_", new Set(SUNDANCE_CELLULAR_CUSTOMER_OPTION_KEYS)],
  ["smartprivacy_", new Set(SMARTPRIVACY_CUSTOMER_OPTION_KEYS)],
  ["wood_", new Set(WOOD_CUSTOMER_OPTION_KEYS)],
];

/** Labels shared with a customer-visible choice, so the text filter leaves them. */
const AMBIGUOUS_DETAIL_LABEL_KEYS = new Set(["hardware_color"]);

/** Internal contract catch-alls. Exact keys only, so "Panel configuration" stays. */
const CONTRACT_INTERNAL_CATCH_ALLS = new Set([
  "flag",
  "flags",
  "billable_sqft",
  "billable_sq_ft",
  "billable_square_feet",
  "billable_square_foot",
  "billablesqft",
  "t_post",
  "tpost",
  "t_post_count",
  "tpost_count",
  "req",
  "price_group",
  "pricegroup",
]);

export function contractDetailKey(value: string): string {
  return detailLabelKey(value.replace(/([a-z0-9])([A-Z])/g, "$1 $2"));
}

/** Flags, billable area, and T-post count. Panel layout stored as Configuration stays for the sketch. */
export function isContractInternalCatchAll(labelOrKey: string): boolean {
  return CONTRACT_INTERNAL_CATCH_ALLS.has(contractDetailKey(labelOrKey));
}

export function isCustomerHiddenOptionKey(key: string): boolean {
  if (key === "customer_note" || key === "customer_notes" || key === "discount_percent") return false;
  if (isContractInternalCatchAll(key)) return true;
  for (const [prefix, allowlist] of FAMILY_ALLOWLISTS) {
    if (key.startsWith(prefix)) return !allowlist.has(key);
  }
  if (key.startsWith("bottom_rail_")) return true;
  if (CUSTOMER_OPTION_KEYS.has(key)) return true;
  if (CUSTOMER_OPTION_PREFIXES.some((prefix) => key.startsWith(prefix))) return true;
  if (CUSTOMER_OPTION_SUFFIXES.some((suffix) => key.endsWith(suffix))) return true;
  return false;
}

export function detailLabelKey(label: string): string {
  return label.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function isCustomerHiddenDetailLabel(label: string): boolean {
  const key = detailLabelKey(label);
  if (!key || AMBIGUOUS_DETAIL_LABEL_KEYS.has(key)) return false;
  if (isContractInternalCatchAll(label)) return true;
  if (CUSTOMER_OPTION_KEYS.has(key) || key.startsWith("bottom_rail_")) return true;
  if (CUSTOMER_OPTION_PREFIXES.some((prefix) => key.startsWith(prefix))) return true;
  for (const [prefix, allowlist] of FAMILY_ALLOWLISTS) {
    if (key.startsWith(prefix)) return !allowlist.has(key);
  }
  // A written customer sentence can end in "note" without being a stored *_note key.
  if (/treatment|installation|customer/i.test(label)) return false;
  return CUSTOMER_OPTION_SUFFIXES.some((suffix) => key.endsWith(suffix));
}

/** Drop a parenthetical only when it is internal pricing language. Other asides stay. */
export function stripCustomerPricingAsides(value: string): string {
  return value
    .replace(/\((?:[^()]|\([^()]*\))*\)/g, (segment) => /\b(?:priced|price group|cost basis|grid sheet|upcharge|freight|net)\b|\bgroup\s*\d/i.test(segment) ? "" : segment)
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,/g, ",")
    .trim();
}

export function customerVisibleNoteText(...candidates: unknown[]): string | null {
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      const text = stripCustomerPricingAsides(candidate.trim());
      if (text) return text;
    }
  }
  return null;
}

export function formatCustomerDiscountPercent(value: unknown): string | null {
  const numeric = typeof value === "number" ? value : Number(String(value ?? "").replace(/%/g, "").trim());
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const shown = Number.isInteger(numeric) ? String(numeric) : String(numeric);
  return `${shown}%`;
}
