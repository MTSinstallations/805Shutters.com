// 805 instant quote engine. Deterministic: same input, same output, every time.
// Never guesses: any size outside a grid, NA cell, unknown option or unconfirmed input is an explicit error.
// Ported unchanged from MTSinstallations/805-instant-quoter (commit 2457fea); only the data loading differs:
// the price grids are the CRM's own catalog files, which are byte-identical to that repo's copies.
import normanCatalogJson from "@/lib/quote/catalog/norman-2026.catalog.json";
import polarCatalogJson from "@/lib/quote/catalog/polar-shades.catalog.json";
import sundanceCatalogJson from "@/lib/quote/catalog/sundance.catalog.json";
import policyJson from "./805-pricing-policy.json";
import shutterAddonsJson from "./shutter-addons.json";
import { add, cmp, div, fmt, frac, mul, roundHalfUp, toCents, type Frac } from "./money";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const normanCatalog: any = normanCatalogJson;
export const policy: any = policyJson;
export const shutterAddons: any = shutterAddonsJson;

export class QuoteError extends Error {
  code: string;
  line?: number;
  constructor(code: string, message: string, line?: number) {
    super(message);
    this.code = code;
    this.line = line;
  }
}

export type OptionPick = { id: string; count?: number };

export type ShadeLine = {
  kind: "shade" | "norman_shade"; // "norman_shade" kept for older callers (maker = norman)
  maker?: "norman" | "polar" | "sundance";
  product: string; // catalog product id, e.g. "roller"
  program: string; // catalog program id
  widthIn: number;
  heightIn?: number; // omitted for width-only programs
  qty: number;
  options?: OptionPick[]; // product surcharge ids
  motor?: { system?: string; option: string; count?: number }; // catalog motorization option
  room?: string;
};
export type NormanShadeLine = ShadeLine;

export type ShutterLine = {
  kind: "shutter";
  maker: "norman" | "onyx";
  series: string; // key in policy.shutters.retailPerSqft[maker]
  widthIn: number;
  heightIn: number;
  qty: number;
  measure: "opening" | "frame"; // "frame" = size already includes frame (F line): no add
  frame?: { type: string; sides: 4 | 3 | 2 };
  panels?: number; // panels per unit, needed for per-panel add-ons
  addons?: OptionPick[]; // ids from data/policy/shutter-addons.json
  room?: string;
};

export type QuoteLine = ShadeLine | ShutterLine;

export type PricedLine = {
  index: number;
  kind: QuoteLine["kind"];
  room?: string;
  description: string;
  qty: number;
  unitPrice: string; // stored CRM unit price (customer)
  lineTotal: string;
  merchandiseUnit?: string; // shades: merchandise only (what the CRM line price RPC receives)
  customerChargesUnit?: string; // shades: $25 install + $14 shipping
  dealerCostUnit?: string;
  audit: string[];
  flags: string[];
};

export type QuoteResult = { policyVersion: string; margin: string | null; lines: PricedLine[]; total: string };

const $ = (x: Frac) => fmt(x, 2);

/** Index of the first header >= value (CRM pricing.ts roundUpIndex). Beyond the grid is an error. */
const roundUp = (headers: number[], value: number, axis: string, line: number): number => {
  const i = headers.findIndex((h) => cmp(frac(h), frac(value)) >= 0);
  if (i < 0) throw new QuoteError("OUT_OF_SPEC", `${axis} ${value}" is beyond the grid maximum ${headers[headers.length - 1]}"`, line);
  return i;
};

const assertQty = (q: number, line: number) => {
  if (!Number.isInteger(q) || q < 1) throw new QuoteError("BAD_QTY", `quantity must be a whole number of 1 or more (got ${q})`, line);
};

const assertSize = (v: number | undefined, axis: string, line: number) => {
  if (typeof v !== "number" || !(v > 0)) throw new QuoteError("MISSING_SIZE", `${axis} is required`, line);
};

export const catalogs: Record<string, any> = {
  norman: normanCatalog,
  polar: polarCatalogJson,
  sundance: sundanceCatalogJson,
};
const MAKER_NAME: Record<string, string> = { norman: "Norman", polar: "Polar", sundance: "Sundance" };

type ShadeCost = {
  line: ShadeLine; idx: number; maker: string; product: any; program: any;
  retail: Frac; net: Frac; dealer: Frac; factor: Frac; charges: boolean;
  audit: string[]; flags: string[]; description: string;
};

const graduated = (tbl: { widths?: number[]; heights?: number[]; prices: (number | null)[] }, v: number, axis: string, name: string, idx: number): Frac => {
  const headers = (tbl.widths ?? tbl.heights)!;
  const i = roundUp(headers, v, axis, idx);
  const p = tbl.prices[i];
  if (p === null || p === undefined) throw new QuoteError("NA_OPTION", `${name} is not offered at ${axis} ${headers[i]}"`, idx);
  return frac(p);
};

function costShade(l: ShadeLine, idx: number): ShadeCost {
  const maker = l.kind === "norman_shade" ? "norman" : l.maker;
  if (!maker || !catalogs[maker]) throw new QuoteError("UNKNOWN_MAKER", `shade maker "${maker}" is not supported`, idx);
  const mp = policy.makers[maker];
  const cat = catalogs[maker];
  assertQty(l.qty, idx);
  const audit: string[] = [];
  const flags: string[] = [];
  const product = cat.products.find((p: any) => p.id === l.product);
  if (!product) throw new QuoteError("UNKNOWN_PRODUCT", `${MAKER_NAME[maker]} product "${l.product}" is not in the catalog`, idx);
  if (mp.reviewOnlyProducts?.includes(product.id)) throw new QuoteError("REVIEW_ONLY", `${product.name} is review-only and is not quoted automatically`, idx);
  if (mp.blockedProducts?.[product.id]) throw new QuoteError("BLOCKED", `${product.name}: ${mp.blockedProducts[product.id]}`, idx);

  let factorNum: number | undefined;
  if (maker === "sundance") factorNum = mp.factorsByProduct[product.id];
  else {
    if (product.priceBasis !== "suggested_retail") throw new QuoteError("MANUAL_ONLY", `${product.name} is ${product.priceBasis}; a person must price it`, idx);
    factorNum = product.dealerFactor;
  }
  if (typeof factorNum !== "number") throw new QuoteError("NO_FACTOR", `${product.name} has no dealer factor on file`, idx);
  const factor = frac(factorNum);

  const program = product.programs.find((g: any) => g.id === l.program);
  if (!program) throw new QuoteError("UNKNOWN_PROGRAM", `program "${l.program}" is not in ${product.name}`, idx);
  assertSize(l.widthIn, "width", idx);
  const g = program.grid;
  const w = l.widthIn;
  if (program.minWidth && w < program.minWidth) throw new QuoteError("OUT_OF_SPEC", `width ${w}" is under the ${program.minWidth}" minimum`, idx);
  if (program.maxWidth && w > program.maxWidth) throw new QuoteError("OUT_OF_SPEC", `width ${w}" is over the ${program.maxWidth}" maximum`, idx);
  let base: number | null;
  let sizeText: string;
  if (program.priceAxis === "wh") {
    assertSize(l.heightIn, "height", idx);
    const h = l.heightIn!;
    if (program.minHeight && h < program.minHeight) throw new QuoteError("OUT_OF_SPEC", `height ${h}" is under the ${program.minHeight}" minimum`, idx);
    if (program.maxHeight && h > program.maxHeight) throw new QuoteError("OUT_OF_SPEC", `height ${h}" is over the ${program.maxHeight}" maximum`, idx);
    const wi = roundUp(g.widths, w, "width", idx);
    const hi = roundUp(g.heights, h, "height", idx);
    base = g.prices[hi]?.[wi] ?? null;
    if (base === null) throw new QuoteError("NA_CELL", `${MAKER_NAME[maker]} lists no price at ${g.widths[wi]}" x ${g.heights[hi]}" for ${program.name}`, idx);
    sizeText = `${w}" x ${h}" rounds up to ${g.widths[wi]}" x ${g.heights[hi]}"`;
  } else if (program.priceAxis === "width") {
    const wi = roundUp(g.widths, w, "width", idx);
    base = g.prices[0]?.[wi] ?? null;
    if (base === null) throw new QuoteError("NA_CELL", `${MAKER_NAME[maker]} lists no price at ${g.widths[wi]}" for ${program.name}`, idx);
    sizeText = `${w}" rounds up to ${g.widths[wi]}"`;
  } else throw new QuoteError("UNSUPPORTED_AXIS", `price axis "${program.priceAxis}" is not supported yet`, idx);
  audit.push(`grid ${MAKER_NAME[maker]} ${product.name} / ${program.name}: ${sizeText} = list $${base}`);

  const baseF = frac(base);
  const retailParts: Frac[] = [baseF];
  const netParts: Frac[] = [];
  const picked: Record<string, Frac> = {};
  const opts = [...(l.options ?? [])].sort((x, y) => {
    const sx = (product.surcharges ?? []).find((s: any) => s.id === x.id), sy = (product.surcharges ?? []).find((s: any) => s.id === y.id);
    return (sx?.percentOfSurchargeId ? 1 : 0) - (sy?.percentOfSurchargeId ? 1 : 0);
  });
  for (const o of opts) {
    const s = (product.surcharges ?? []).find((x: any) => x.id === o.id);
    if (!s) throw new QuoteError("UNKNOWN_OPTION", `option "${o.id}" is not listed for ${product.name}`, idx);
    const count = o.count ?? 1;
    if (!Number.isInteger(count) || count < 1) throw new QuoteError("BAD_OPTION_COUNT", `option "${o.id}" count must be a whole number`, idx);
    const isNet = s.dealerFactor !== undefined && s.dealerFactor !== product.dealerFactor;
    if (isNet && mp.netOptions !== "allow") throw new QuoteError("NET_OPTION", `option "${o.id}" is a net charge; it is not priced on the retail basis`, idx);
    let amt: Frac;
    if (s.kind === "percent") {
      if (s.percentOfSurchargeId) {
        const of = picked[s.percentOfSurchargeId];
        if (!of) throw new QuoteError("OPTION_NEEDS_OTHER", `${s.name} needs option "${s.percentOfSurchargeId}" on the same line`, idx);
        amt = roundHalfUp(mul(of, frac(s.value), frac("0.01")));
        audit.push(`option ${s.name}: ${s.value}% of ${s.percentOfSurchargeId} $${$(of)} = $${$(amt)}`);
      } else {
        amt = roundHalfUp(mul(baseF, frac(s.value), frac("0.01")));
        audit.push(`option ${s.name}: ${s.value}% of grid $${base} = $${$(amt)}`);
      }
    } else if (s.kind === "flat") {
      let each: Frac;
      if (s.value === null || s.value === undefined) {
        if (s.widthGraduated) each = graduated(s.widthGraduated, w, "width", s.name, idx);
        else if (s.heightGraduated) {
          assertSize(l.heightIn, "height", idx);
          each = graduated(s.heightGraduated, l.heightIn!, "height", s.name, idx);
        } else throw new QuoteError("NA_OPTION", `${s.name} has no price on file`, idx);
      } else each = frac(s.value);
      let units: Frac = frac(count);
      let unitText = `${count}`;
      if (s.per === "foot") {
        const inches = s.autoUnits === "height_foot" ? l.heightIn : s.autoUnits === "width_foot" ? w : undefined;
        if (inches === undefined) throw new QuoteError("OPTION_UNITS", `${s.name} is priced per foot; length is not defined`, idx);
        const feet = Math.ceil(inches / 12);
        units = frac(feet);
        unitText = `${feet} ft`;
        flags.push("FOOT_ROUNDING_ASSUMED");
      } else if (s.per === "sqft") {
        assertSize(l.heightIn, "height", idx);
        units = roundHalfUp(div(mul(frac(w), frac(l.heightIn!)), frac(144)), 2);
        unitText = `${fmt(units)} sq ft`;
        flags.push("SQFT_OPTION_ROUNDING_ASSUMED");
      }
      amt = mul(each, units);
      if (s.minimumCharge && cmp(amt, frac(s.minimumCharge)) < 0) {
        audit.push(`option ${s.name}: minimum charge $${s.minimumCharge} applies`);
        amt = frac(s.minimumCharge);
      }
      audit.push(`option ${s.name}: $${$(each)} x ${unitText} = $${$(amt)}${isNet ? " (net)" : ""}`);
    } else throw new QuoteError("UNSUPPORTED_OPTION", `option kind "${s.kind}" is not supported`, idx);
    picked[s.id] = amt;
    (isNet ? netParts : retailParts).push(amt);
  }
  if (l.motor) {
    let sysId = l.motor.system;
    if (!sysId && maker === "polar") sysId = mp.motorGroups[product.id];
    const sys = sysId ? cat.motorization?.[sysId] : undefined;
    const opt = sys?.options?.find((x: any) => x.id === l.motor!.option);
    if (!opt) throw new QuoteError("UNKNOWN_MOTOR", `motor option "${sysId}/${l.motor.option}" is not in the catalog`, idx);
    let price = opt.price;
    if (opt.priceByProduct && Object.prototype.hasOwnProperty.call(opt.priceByProduct, product.id)) price = opt.priceByProduct[product.id];
    if (price === null || price === undefined) throw new QuoteError("NA_MOTOR", `${opt.name} is not offered on ${product.name}`, idx);
    const count = l.motor.count ?? 1;
    const amt = mul(frac(price), frac(count));
    audit.push(`motor ${opt.name}: $${price} x ${count} = $${$(amt)}`);
    retailParts.push(amt);
  }
  if (maker === "sundance" && (l.options?.length || l.motor)) throw new QuoteError("UNSUPPORTED_OPTION", "Sundance options are not in the catalog yet", idx);

  const retail = add(...retailParts);
  const net = add(...netParts);
  const dealer = add(mul(retail, factor), net);
  audit.push(`list per unit $${$(retail)} x factor ${factorNum}${netParts.length ? ` + net $${$(net)}` : ""} = dealer cost $${fmt(dealer, 4)}`);
  const charges = mp.customerChargesFor === "all" || (mp.customerChargesForProductTypes ?? []).includes(product.productType);
  if (product.provisional) flags.push("PROVISIONAL_GRID");
  if (maker === "sundance") flags.push("SUNDANCE_LIMITS_NOT_CHECKED");
  const description = `${MAKER_NAME[maker]} ${product.name}, ${program.name}, ${w}"${l.heightIn && program.priceAxis === "wh" ? ` x ${l.heightIn}"` : ""}`;
  return { line: l, idx, maker, product, program, retail, net, dealer, factor, charges, audit, flags, description };
}

function sellShade(c: ShadeCost, margin: Frac | null, freightUnit: Frac | null): PricedLine {
  if (!margin) throw new QuoteError("MARGIN_REQUIRED", "shades and blinds need a margin from Mike or Jessica (1.5, 2, 2.5 or 3)", c.idx);
  const { audit } = c;
  let landed = c.dealer;
  if (freightUnit) {
    landed = add(landed, freightUnit);
    audit.push(`+ Polar freight share $${fmt(freightUnit, 4)} per unit = landed $${fmt(landed, 4)}`);
  }
  const merch = roundHalfUp(mul(landed, margin));
  audit.push(`x margin ${fmt(margin, 2)} = merchandise $${$(merch)} (half-up to the cent)`);
  const ch = policy.customerCharges.shadesAndBlinds;
  const charges = c.charges ? add(frac(ch.installationPerUnit), frac(ch.shippingPerUnit)) : frac(0);
  const unit = add(merch, charges);
  const total = mul(unit, frac(c.line.qty));
  audit.push(c.charges ? `+ $${ch.installationPerUnit} install + $${ch.shippingPerUnit} shipping = unit $${$(unit)}; x ${c.line.qty} = $${$(total)}`
    : `no install/shipping charge for ${c.product.productType}; unit $${$(unit)}; x ${c.line.qty} = $${$(total)}`);
  return {
    index: c.idx, kind: c.line.kind, room: c.line.room, description: c.description, qty: c.line.qty,
    unitPrice: $(unit), lineTotal: $(total), merchandiseUnit: $(merch), customerChargesUnit: $(charges),
    dealerCostUnit: fmt(landed, 4), audit, flags: c.flags,
  };
}

function frameAdd(maker: string, type: string, idx: number): [Frac, Frac] {
  const table = policy.shutters.frameAdds[maker];
  const v = table?.[type];
  if (v === undefined) throw new QuoteError("UNKNOWN_FRAME", `${maker} frame "${type}" has no frame add on file; ask which frame`, idx);
  return Array.isArray(v) ? [frac(v[0]), frac(v[1])] : [frac(v), frac(v)];
}

function priceShutter(l: ShutterLine, idx: number): PricedLine {
  assertQty(l.qty, idx);
  assertSize(l.widthIn, "width", idx);
  assertSize(l.heightIn, "height", idx);
  const audit: string[] = [];
  const flags: string[] = [];
  const rates = policy.shutters.retailPerSqft[l.maker];
  const rate = rates?.[l.series];
  if (typeof rate !== "number") throw new QuoteError("UNKNOWN_SERIES", `${l.maker} shutter series "${l.series}" has no retail rate on file`, idx);

  let w = frac(l.widthIn), h = frac(l.heightIn);
  if (l.measure === "opening") {
    if (!l.frame) throw new QuoteError("FRAME_REQUIRED", "opening sizes need a frame type and number of sides", idx);
    const [aw, ah] = frameAdd(l.maker, l.frame.type, idx);
    const s = l.frame.sides;
    const addW = aw;
    const addH = s === 4 ? ah : s === 3 ? div(ah, frac(2)) : frac(0);
    if (![2, 3, 4].includes(s)) throw new QuoteError("BAD_SIDES", "frame sides must be 2, 3 or 4", idx);
    w = add(w, addW);
    h = add(h, addH);
    audit.push(`${l.frame.type} ${s}-sided: width +${fmt(addW, 3)}", height +${fmt(addH, 3)}" -> framed ${fmt(w, 4)}" x ${fmt(h, 4)}"`);
  } else if (l.measure === "frame") {
    audit.push(`frame size given: ${l.widthIn}" x ${l.heightIn}" (no frame add)`);
  } else throw new QuoteError("BAD_MEASURE", `measure must be "opening" or "frame"`, idx);

  const sqftRule = policy.shutters.billableSqft;
  const exactSqft = div(mul(w, h), frac(144));
  let sqft: Frac;
  if (sqftRule.method === "half_up_2dp") sqft = roundHalfUp(exactSqft, 2);
  else if (sqftRule.method === "ceil_whole") {
    // Round any partial square foot up to the next whole square foot (Mike, 2026-12-16).
    const whole = exactSqft.n / exactSqft.d;
    sqft = frac(String(exactSqft.n % exactSqft.d === 0n ? whole : whole + 1n));
    audit.push(`${fmt(roundHalfUp(exactSqft, 4), 4)} sq ft rounds up to ${fmt(sqft)} sq ft`);
  } else throw new QuoteError("POLICY", `sq ft method ${sqftRule.method} not implemented`, idx);
  if (sqftRule.minimumSqft != null && cmp(sqft, frac(sqftRule.minimumSqft)) < 0) {
    audit.push(`billable ${fmt(sqft)} sq ft raised to the ${sqftRule.minimumSqft} sq ft minimum`);
    sqft = frac(sqftRule.minimumSqft);
  } else if (cmp(sqft, frac(8)) < 0) flags.push("UNDER_8_SQFT");
  const base = mul(sqft, frac(rate));
  audit.push(`billable ${fmt(sqft)} sq ft x $${rate}/sq ft (${l.maker} ${l.series}) = $${$(base)}`);

  const parts: Frac[] = [base];
  const book = shutterAddons[l.maker];
  for (const a of l.addons ?? []) {
    const count = a.count ?? 1;
    if (!(count > 0)) throw new QuoteError("BAD_OPTION_COUNT", `add-on "${a.id}" count must be positive`, idx);
    let amt: Frac;
    if (book.perPanel?.[a.id]) {
      const r = book.perPanel[a.id];
      if (r.notOnSeries?.includes(l.series)) throw new QuoteError("OPTION_NOT_ALLOWED", `${a.id} is not offered on ${l.series}`, idx);
      if (r.onlySeries && !r.onlySeries.includes(l.series)) throw new QuoteError("OPTION_NOT_ALLOWED", `${a.id} is only offered on ${r.onlySeries.join(", ")}`, idx);
      if (!l.panels) throw new QuoteError("PANELS_REQUIRED", `${a.id} is priced per panel; panel count is required`, idx);
      amt = mul(frac(r.amount), frac(l.panels));
      audit.push(`${a.id}: $${r.amount} x ${l.panels} panels = $${$(amt)}`);
    } else if (book.flatEach?.[a.id] !== undefined) {
      amt = mul(frac(book.flatEach[a.id]), frac(count));
      audit.push(`${a.id}: $${book.flatEach[a.id]} x ${count} = $${$(amt)}`);
    } else if (book.perLinearFoot?.[a.id] !== undefined) {
      amt = roundHalfUp(mul(frac(book.perLinearFoot[a.id]), frac(count)));
      audit.push(`${a.id}: $${book.perLinearFoot[a.id]}/linear ft x ${count} ft = $${$(amt)}`);
    } else if (book.perSqft?.[a.id] !== undefined) {
      amt = roundHalfUp(mul(frac(book.perSqft[a.id]), sqft));
      audit.push(`${a.id}: $${book.perSqft[a.id]}/sq ft x ${fmt(sqft)} = $${$(amt)}`);
    } else if (book.percentOfBase?.items?.[a.id] !== undefined) {
      const pct = book.percentOfBase.items[a.id];
      amt = roundHalfUp(mul(base, frac(pct), frac("0.01")));
      audit.push(`${a.id}: ${pct}% of $${$(base)} = $${$(amt)}`);
      if (book.percentOfBase.flagCode) flags.push(book.percentOfBase.flagCode);
    } else throw new QuoteError("UNKNOWN_OPTION", `${l.maker} shutter add-on "${a.id}" is not on file`, idx);
    parts.push(amt);
  }

  const unitMerch = roundHalfUp(add(...parts));
  const ship = frac(policy.customerCharges.shutters.shippingPerLine);
  const lineTotal = add(mul(unitMerch, frac(l.qty)), ship);
  const unit = roundHalfUp(div(lineTotal, frac(l.qty)));
  if (cmp(mul(unit, frac(l.qty)), lineTotal) !== 0) flags.push("ROUNDING_DRIFT");
  audit.push(`unit $${$(unitMerch)} x ${l.qty} + $${policy.customerCharges.shutters.shippingPerLine} shipping per line = $${$(lineTotal)}; stored unit $${$(unit)}`);

  return {
    index: idx,
    kind: l.kind,
    room: l.room,
    description: `${l.maker === "norman" ? "Norman" : "Onyx"} shutter ${l.series}, ${l.widthIn}" x ${l.heightIn}" (${l.measure})`,
    qty: l.qty,
    unitPrice: $(unit),
    lineTotal: $(mul(unit, frac(l.qty))),
    audit,
    flags,
  };
}

export function priceQuote(input: { margin?: number | string | null; lines: QuoteLine[] }): QuoteResult {
  let margin: Frac | null = null;
  if (input.margin !== undefined && input.margin !== null && input.margin !== "") {
    const m = frac(input.margin);
    const ok = (policy.margins.allowed as number[]).some((a) => cmp(frac(a), m) === 0);
    if (!ok) throw new QuoteError("MARGIN_INVALID", `margin ${input.margin} is not one of ${policy.margins.allowed.join(", ")}`);
    margin = m;
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) throw new QuoteError("NO_LINES", "a quote needs at least one line");
  const costs = new Map<number, ShadeCost>();
  input.lines.forEach((l, i) => {
    if (l.kind === "shade" || l.kind === "norman_shade") costs.set(i, costShade(l, i));
    else if (l.kind !== "shutter") throw new QuoteError("UNKNOWN_KIND", `line kind "${(l as any).kind}" is not supported yet`, i);
  });
  // Polar freight is per order: $25 first unit + $14 each additional, or $150 flat with any Titan Patio line.
  const polar = [...costs.values()].filter((c) => c.maker === "polar");
  let polarUnit: Frac | null = null;
  if (polar.length) {
    const fr = policy.makers.polar.freight;
    const units = polar.reduce((n, c) => n + c.line.qty, 0);
    const titan = polar.some((c) => c.product.id === fr.titanProduct);
    const freight = titan ? frac(fr.titanOrderFlat) : add(frac(fr.firstUnit), mul(frac(fr.eachAdditionalUnit), frac(units - 1)));
    polarUnit = div(freight, frac(units));
    for (const c of polar) {
      c.audit.push(`Polar order freight ${titan ? `$${fr.titanOrderFlat} flat (Titan Patio on order)` : `$${fr.firstUnit} + $${fr.eachAdditionalUnit} x ${units - 1}`} = $${$(freight)} over ${units} units`);
      c.flags.push("POLAR_FREIGHT_ALLOCATION_ASSUMED");
    }
  }
  const lines = input.lines.map((l, i) => {
    const c = costs.get(i);
    if (c) return sellShade(c, margin, c.maker === "polar" ? polarUnit : null);
    return priceShutter(l as ShutterLine, i);
  });
  const total = lines.reduce((a, l) => add(a, frac(l.lineTotal)), frac(0));
  return { policyVersion: policy.version, margin: margin ? fmt(margin, 2) : null, lines, total: $(total) };
}

export { toCents };

/** Published Norman retail cell for a size (round-up rule). Used by audits and the past-quote checks. */
export function normanGridRetail(productId: string, programId: string, widthIn: number, heightIn?: number): { retail: number; width: number; height?: number } {
  const product = normanCatalog.products.find((p: any) => p.id === productId);
  if (!product) throw new QuoteError("UNKNOWN_PRODUCT", `Norman product "${productId}" is not in the 2026 catalog`);
  const program = product.programs.find((g: any) => g.id === programId);
  if (!program) throw new QuoteError("UNKNOWN_PROGRAM", `program "${programId}" is not in ${product.name}`);
  const g = program.grid;
  if (program.maxWidth && widthIn > program.maxWidth) throw new QuoteError("OUT_OF_SPEC", `width ${widthIn}" is over the ${program.maxWidth}" maximum`);
  if (program.priceAxis === "width") {
    const wi = roundUp(g.widths, widthIn, "width", -1);
    const r = g.prices[0]?.[wi];
    if (r == null) throw new QuoteError("NA_CELL", `no price at ${g.widths[wi]}"`);
    return { retail: r, width: g.widths[wi] };
  }
  if (program.maxHeight && heightIn! > program.maxHeight) throw new QuoteError("OUT_OF_SPEC", `height ${heightIn}" is over the ${program.maxHeight}" maximum`);
  const wi = roundUp(g.widths, widthIn, "width", -1);
  const hi = roundUp(g.heights, heightIn!, "height", -1);
  const r = g.prices[hi]?.[wi];
  if (r == null) throw new QuoteError("NA_CELL", `no price at ${g.widths[wi]}" x ${g.heights[hi]}"`);
  return { retail: r, width: g.widths[wi], height: g.heights[hi] };
}
