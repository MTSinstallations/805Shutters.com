import { cellularProfile } from './cellular-shape-artwork';
import { illustrativeLoopNote, recordedSide, stackDrawing, sketchControlFields, sketchControlName, sketchSideFields } from './sketch-controls';
import { OFFICIAL_CATEGORY_SKETCHES } from "./anatomy-reference-artwork";
import { draperyStyleFromOptions, draperySketch } from './drapery';
import { shutterIllustration } from "./shutter-illustrations";
import { contractProductFamily } from "./contract-product-family";

/** Approved C artwork. Presentation only; never supplies missing order selections. */
export const CONTRACT_ART_ROOT = "/images/contract-illustrations/c-v1";

export type ContractIllustration = {
  src: string;
  alt: string;
  remote: boolean;
  mirror: boolean;
  eyebrow?: number;
  referenceNote?: string;
  /** Approved loop component for shades without a baked-in loop drawing. */
  loopSide?: 'left' | 'right';
  wandSide?: 'left' | 'right';
  motorWand?: boolean;
  bothWands?: boolean;
  beaded?: boolean;
  panels?: number;
  railCount?: number;
  shutterLayout?: string;
  operationReference?: { src: string; label: string };
};

const normalize = (value: string) => value.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();

/** Consume the same labeled specifications printed alongside the drawing. */
export function contractIllustration(productType: string, options: readonly string[] = []): ContractIllustration | null {
  if (productType.trim().toLowerCase() === 'drapery' && (draperyStyleFromOptions(options) ||
    !options.some(o=>/^(?:stack:|stack option|smartdrape |stacking:|control type:|lift system:|operating system:)/i.test(o)))) {
    const style = draperyStyleFromOptions(options);
    // Keep the selected heading while adding a specified operating mechanism.
    if (style && options.some(o=>/^(?:control type|lift system|operating system):/i.test(o))) {
      const mechanism = contractIllustration('Smart Drapes',options);
      if (mechanism && (mechanism.loopSide || mechanism.wandSide || mechanism.remote)) {
        return {...mechanism, src:draperySketch(style), mirror:false, alt:style.title + ' · ' + mechanism.alt};
      }
    }
    return style ? { src: draperySketch(style), alt: `${style.title} drapery — pencil style reference`, remote: false, mirror: false, referenceNote: 'Heading style reference; fabric, dimensions and hardware are specified in the selections.' } : null;
  }
  const product = contractProductFamily(productType);
  if (!["vinyl", "fabric-blind", "track", "shutters", "roller", "roman", "honeycomb", "sheer", "woven", "faux-wood", "wood", "mini", "vertical", "smart-drapes", "vertical-honeycomb"].includes(product)) return null;
  // Product titles can carry a specialty identity even before options exist.
  if (product !== "honeycomb" && /specialty|french door|\barch|\brake|exterior|patio|zip.?screen|cable.guided/i.test(productType)) return null;
  const fields = options.flatMap((option) => {
    const colon = option.indexOf(":");
    const value = colon < 0 ? "" : normalize(option.slice(colon + 1));
    return !value ? [] : [[normalize(option.slice(0, colon)), value]];
  });
  const values = (...keys: string[]) => fields.filter(([key]) => keys.includes(key)).map(([, value]) => value);
  if (product === "track") {
    const position = recordedSide(values("motor position", "sundance track motor position", "track motor position"));
    if (!position || values("track shape","sundance track curved track").some(v=>!["straight","no"].includes(v))) return null;
    return {src:"/images/contract-illustrations/controls-v1/motor-track.webp",mirror:position==="right",remote:false,
      alt:"Drapery track · motor on " + position};
  }
  const savedOperations = values(...sketchControlFields).filter(v => !["none","n/a","not applicable"].includes(v)).map(sketchControlName);
  const vertical = values("sundance vertical draw", "sundance shade stack", "draw direction", "stock vertical draw side", "stack", "stack type", "stack option", "stacking", "vertical stacking", "stacking configuration", "sundance cellular stack", "draw");
  const stacks = vertical.flatMap(v => v.startsWith("one way stack,") ? [] : [v.split(",")[0]]);
  const compoundSides = vertical.flatMap(v => v.match(/, (left|right) (?:control|wand)$/)?.slice(1) ?? []);
  const sideValues = [...values(...sketchSideFields), ...compoundSides].filter(v=>!["none","n/a","not applicable"].includes(v));
  const side = recordedSide(sideValues);
  if (product === "vertical-honeycomb" || (product === "honeycomb" && savedOperations.includes("verticell"))) {
    if (savedOperations.some(op => !["verticell","manual"].includes(op)) ||
      values("application","honeycomb application","shade type").some(v => !["single","single shade","standard","standard horizontal","verticell","vertical"].includes(v))) return null;
    if (!stacks.length && product === "vertical-honeycomb") return null;
    const stack = stackDrawing("cell", stacks);
    return stack ? {src: stack.src, alt: "Vertical cellular shade · " + stack.position + " stack", remote:false, mirror:stack.mirror}
      : {src: "/images/contract-illustrations/" + OFFICIAL_CATEGORY_SKETCHES["vertical-honeycomb"], alt:"Vertical cellular shade", remote:false, mirror:false,
          referenceNote:"Vertical cellular construction. Stack direction is specified in the selections."};
  }
  if (product === "honeycomb") {
    const shapes = [...new Set(values("specialty shape", "sundance cellular shape", "cellular shape")
      .filter(value => !["none", "no", "rectangle", "rectangular"].includes(value)))];
    if (values("sundance cellular assembly", "cellular assembly").some(value => value !== "single")) return null;
    if (shapes.length) {
      const profile = shapes.length === 1 && cellularProfile(shapes[0]);
      if (!profile || savedOperations.some(op => !["specialty shape","specialty shapes","fixed"].includes(op))) return null;
      return { ...profile, alt: `${productType} · ${shapes[0]} cellular shade`, remote: false,
        referenceNote: "Shape profile shown. Use the recorded measurements and template for the opening." };
    }
    if (/specialty|arch|french door|exterior|patio|zip.?screen|cable.guided/i.test(productType)) return null;
  }
  if (values("specialty shape").some((value) => value && !["none", "no", "rectangle", "rectangular"].includes(value))) return null;
  const special = [...new Set(values("application", "shade type", "shutter type", "honeycomb application", "roller application", "specialty shape"))].join(" ");
  // Separate the assembly from its control. A combined supplier choice and
  // its shorter customer-facing control can both appear on the same quote.
  if (product === "honeycomb") {
    const systems = new Set(savedOperations);
    const applications = values("application", "honeycomb application", "shade type");
    const guided = [...new Set([...savedOperations,...applications].filter(v=>/^(?:smart ?fit|track guided)/.test(v))
      .map(v=>v.replace(/^(?:smart ?fit|track guided)/,"guided").replace(/[*]/g,"").trim()))];
    if (guided.length) {
      if (guided.length !== 1 || savedOperations.some(v=>!/^smart ?fit|^track guided|^cordless$/.test(v)) ||
        applications.some(v=>!/^(?:standard horizontal|standard|single(?: shade)?|smart ?fit.*|track guided.*)$/.test(v))) return null;
      const profiles:Record<string,string> = {
        "guided":"guided", "guided dual shade":"guided-dual", "guided with frame":"guided-frame",
        "guided dual shade with frame":"guided-dual-frame", "guided for sloped windows":"guided-sloped",
      };
      const profile = profiles[guided[0]];
      return profile ? {src:"/images/contract-illustrations/controls-v1/"+profile+".webp", remote:false, mirror:false,
        alt:"Track-"+guided[0]+" cellular shade"} : null;
    }
    const td = [...systems].filter(op=>/^(?:cord loop|continuous cord loop|motorized) (?:td|top down)$/.test(op));
    if (td.length) {
      const lifts = new Set(savedOperations.map(v=>sketchControlName(v.replace(/ (td|top down)$/,""))));
      if (lifts.size !== 1 || applications.some(v=>!["single","single shade","standard","standard horizontal","top down"].includes(v))) return null;
      const remote = lifts.has("motorized");
      const placement = loopPlacement(sideValues);
      if (!remote && !placement) return null;
      return {src:"/images/contract-illustrations/controls-v1/top-down.webp",remote,mirror:false,
        alt:"Top-down cellular shade", ...(!remote ? placement : {})};
    }
    const dayNight = /day\s*(?:&|and|\/)\s*night/;
    if (applications.some(value => dayNight.test(value)) || savedOperations.some(value => dayNight.test(value))) {
      if (applications.some(value => !["single", "single shade", "standard", "standard horizontal"].includes(value) && !dayNight.test(value))) return null;
      const lifts = [...new Set(savedOperations.map(value => sketchControlName(value.replace(dayNight, "").trim())).filter(Boolean))];
      if (lifts.length !== 1 || !["cordless", "motorized", "cord loop"].includes(lifts[0])) return null;
      const side = loopPlacement(sideValues);
      if (lifts[0] === "cord loop" && !side) return null;
      return { src: "/images/contract-illustrations/cellular-v1/day-night.webp",
        alt: "Day/night cellular shade with two fabric sections", remote: lifts[0] === "motorized", mirror: false,
        ...(lifts[0] === "cord loop" ? side : {}) };
    }
    if (systems.size === 1 && (systems.has("skylight") || systems.has("motorized skylight")) && applications.every(value => ["skylight", "single", "single shade", "standard", "standard horizontal"].includes(value))) return {
      src: "/images/contract-illustrations/cellular-v1/skylight.webp", alt: "Cellular skylight shade with side rails", mirror: false, remote: systems.has("motorized skylight") };
  }
  // A specialty selection must never fall through to an ordinary rectangle,
  // even when its exact drawing identity is missing or contradictory.
  if (product === "shutters" && (/\barch\b|\barches\b|\braked?\b|\btrapezoid\b|\bcircle\b|\boval\b|\bsunburst\b/.test(special)
    || values("shape").some(value => /\bsunburst\b/.test(value)))) return null;
  const tdbuPattern = /\btdbu\b|top ?down[ /]*bottom ?up/;
  const tdbu = ["honeycomb", "woven", "roman"].includes(product) && tdbuPattern.test(special + " " + savedOperations.join(" "));
  const operationValues = [...new Set(savedOperations)].map((value) => {
    if (!tdbu) return value;
    // The legacy Top Down-Bottom Up selection denotes the cordless system.
    if (tdbuPattern.test(value) && !value.replace(tdbuPattern, "").trim()) {
      return savedOperations.some(v=>v!==value && v.replace(tdbuPattern,"").trim()) ? "" : "cordless";
    }
    return sketchControlName(value.replace(tdbuPattern, "").trim());
  }).filter(Boolean);
  const operation = operationValues.join(" ");
  const track = product === "shutters" ? shutterOperationReference(fields) : null;
  const specialConfiguration = (tdbu ? special.replace(new RegExp(tdbuPattern.source,"g"), "") : special).replace(track ? /tracked/g : /$^/, "");
  // These need their own approved drawings, rather than an ordinary rectangular shade.
  if (/specialty|arched|arch top|skylight|vertical|day.*night|top.*down|\btdbu\b|\btd\b|coupled|dual|common valance|french door|tracked|lightguard|light guard/.test(specialConfiguration + " " + operation)) return null;
  if (values("faux blind count", "lotus blind count", "blind count").some((count) => Number(count) > 1)) return null;

  const motorSystem = /^(motorized|motorised|motorisation|motorization)( bottom up)?$/;
  const cordlessSystem = /^(smart rise |precision lift |aero lite |aerolite )?cordless$/;
  const motorWand = operationValues.includes("motor wand") ||
    values("motor type", "motor", "power source", "power configuration", "motorization components").some(v => sketchControlName(v) === "motor wand");
  const cords = values("sundance sheerview cord option", "cord option", "chain", "chain type");
  const safeWand = cords.includes("safe wand");
  const beadedChain = values(...sketchControlFields).includes("beaded chain") ||
    cords.some(v=>["metal chain","plastic chain","beaded chain","stainless steel"].includes(v)) ||
    values("operating chain").some(v=>/(?:^| )plastic$|^stainless steel$/.test(v)) ||
    values("sundance shade chain","operating chain finish").some(v=>!["none","n/a"].includes(v));
  const wand = motorWand || safeWand || operationValues.includes("wand") || compoundSides.length > 0;
  const motorized = !motorWand && operationValues.some(value => motorSystem.test(value));
  const loop = !safeWand && operationValues.includes("cord loop");
  const cordless = operationValues.some(value => cordlessSystem.test(value));
  const horizontalBlind = ["faux-wood", "wood", "mini", "vinyl", "fabric-blind"].includes(product);
  if (operationValues.some(value => !motorSystem.test(value) && !cordlessSystem.test(value) &&
      !["cord loop", "motor wand", "wand", "manual"].includes(value))) return null;
  if ([motorized,loop,cordless,wand && !(horizontalBlind && cordless && !motorWand)].filter(Boolean).length > 1) return null;
  if (tdbu && operationValues.length > 0 && !motorized && !cordless && !loop && !wand) return null;
  if (product === "shutters") {
    if (operation) return null;
    const shutter = shutterIllustration(fields);
    return shutter ? { src: `${CONTRACT_ART_ROOT}/${shutter.asset}.webp`, alt: `${productType} · ${shutter.detail} — pencil illustration`, remote: false, mirror: false, panels: shutter.panels, railCount:shutter.railCount, shutterLayout: shutter.layout, ...(track ? { operationReference: track } : {}) } : track ? { src: track.src, alt: `${track.label} — pencil illustration`, remote: false, mirror: false, operationReference: track } : null;
  }
  let asset = tdbu ? "honeycomb-tdbu" : product === "roller" ? "roller-open-roll" : product;
  let mirror = false;
  let detail = "";
  let remote = false;
  // Older quotes did not collect every operating detail. A labeled product-only
  // reference keeps their layout complete without supplying an order selection.
  const reference = (assetName: string, note: string): ContractIllustration => ({
    src: `${CONTRACT_ART_ROOT}/${assetName}.webp`,
    alt: `${productType} — pencil product reference; ${note.toLowerCase()}`,
    remote: false, mirror: false, referenceNote: note,
  });
  const controls = "/images/contract-illustrations/controls-v1/";
  const zebra = product === "sheer" && (/zebra/i.test(productType) || values("sundance zebra control").length > 0);
  const reverse = product === "roller" && values("roll type", "fabric roll", "roll direction", "sundance shade roll").some(v=>/^reverse( roll)?$/.test(v));
  let src = tdbu && product === "honeycomb" ? CONTRACT_ART_ROOT + "/honeycomb-tdbu.webp" : reverse ? controls + "roller-reverse.webp" : zebra ? controls + "zebra.webp" : tdbu && product !== "honeycomb" ? controls + product + "-tdbu.webp"
    : "/images/contract-illustrations/" + OFFICIAL_CATEGORY_SKETCHES[product as keyof typeof OFFICIAL_CATEGORY_SKETCHES];
  if (product === "vertical" || product === "smart-drapes") {
    const stack = stackDrawing(product === "vertical" ? "vertical" : "drape", stacks);
    if (stacks.length && !stack) return null;
    if (stack) { src = stack.src; mirror = stack.mirror; }
    else if (product === "vertical") src = controls + "vertical.webp";
    const counts = [...new Set(values("sundance shade panel count","panel count"))];
    if (product === "vertical" && (values("sundance shade panel count").length || /europanel/i.test(productType))) {
      if (counts.length !== 1 || !/^[2-5]$/.test(counts[0]) || !stack || stack.position === "split") return null;
      src = controls + "panels-" + counts[0] + ".webp";
    }
    if (product === "smart-drapes" && !motorized && !loop && stack?.position === "center" && sideValues.length && sideValues.every(v=>v==="both"))
      return {src, mirror, remote:false, wandSide:"left", bothWands:true, alt:"Center stack with a wand on each side"};
    if (!wand && !loop && !motorized && side === undefined) return {src, mirror, alt: productType + (stack ? " · " + stack.position + " stack" : ""), remote:false};
  }
  if (horizontalBlind && (loop || motorized)) {
    if (loop && side === null) return null;
    return {src, mirror:false, remote:motorized, alt:productType + (loop ? " · continuous cord loop" : " · Motorized"),
      ...(loop ? {loopSide:side ?? "right", beaded:beadedChain, ...(!side ? {referenceNote:illustrativeLoopNote}:{})} : {})};
  }
  if (motorWand || (wand && !horizontalBlind) || (["vertical","smart-drapes","vinyl","fabric-blind"].includes(product) && sideValues.length && !loop && !motorized)) {
    const position = motorWand ? recordedSide([...sideValues, ...values("motor position", "motor side")]) : side;
    if (position === null) return null;
    return {src, mirror, remote:false, motorWand, wandSide:position ?? "right",
      alt: productType + (motorWand ? " · Motorized wand" : " · Wand") + (position ? " · " + position : ""),
      ...(position ? {} : {referenceNote:"Wand shown on the right for illustration. Control side was not recorded."})};
  }
  if (loop && (tdbu || reverse || beadedChain || ["roman","sheer","woven","smart-drapes","vertical"].includes(product))) {
    if (side === null) return null;
    const beaded = beadedChain;
    return {src, mirror, remote:false, loopSide:side ?? "right", beaded,
      alt: productType + (beaded ? " · Beaded chain" : " · continuous cord loop"),
      ...(side ? {} : {referenceNote:illustrativeLoopNote})};
  }
  if (reverse || product === "woven" || zebra || (tdbu && product === "roman") || product === "smart-drapes" || product === "vertical" || product === "vinyl" || product === "fabric-blind") {
    if (loop) return null;
    return {src, mirror, remote:motorized, alt:productType + (tdbu ? " · Top-down/bottom-up" : ""),
      ...(motorized || cordless ? {} : {referenceNote:"Operating system not recorded"})};
  }
  if (["faux-wood", "wood", "mini"].includes(product)) {
    if (motorized || loop || (operation && !cordless && !/^wand( tilt)?$/.test(operation))) return null;
    if (!side) return sideValues.length === 0 ? reference(`${product}-reference`, "Wand side not recorded") : null;
    if (side === "right") {
      if (product === "faux-wood") asset = "faux-wood-wand-right";
      else mirror = true;
    }
    detail = `Wand tilt · ${side}`;
  } else if (["roller", "honeycomb", "roman", "sheer", "woven"].includes(product)) {
    if (loop) {
      if (!side && sideValues.length) return null;
      if (!side) return reference(`${asset}-loop-right`, illustrativeLoopNote);
      asset = `${product === "roller" ? "roller-open-roll" : product}-loop-${side}`;
      detail = `Continuous cord loop · ${side}`;
    } else if (motorized) {
      remote = true;
      detail = "Motorized";
    } else if (cordless) {
      detail = "Cordless";
    } else return reference(asset, "Operating system not recorded");
  }
  if (tdbu) detail = `Top-down/bottom-up · ${detail}`;
  return { src: `${CONTRACT_ART_ROOT}/${asset}.webp`, alt: `${productType}${detail ? ` · ${detail}` : ""} — pencil illustration`, remote, mirror };
}

function loopPlacement(values: string[]): Pick<ContractIllustration, 'loopSide' | 'referenceNote'> | null {
  if (!values.length) return { loopSide: 'right', referenceNote: illustrativeLoopNote };
  if (values.every(value => /^(left|l)( side)?$/.test(value))) return { loopSide: 'left' };
  if (values.every(value => /^(right|r)( side)?$/.test(value))) return { loopSide: 'right' };
  return null;
}

/** Explicit 180 selection only: a generic bifold may be a different mechanism. */
function shutterOperationReference(fields: readonly string[][]) {
  const values = fields.filter(([key]) => ["track system", "track type", "shutter type", "application"].includes(key)).map(([, value]) => value);
  const bypass = values.some(value => /\bby ?pass\b/.test(value));
  const bifold180 = values.some(value => /bi ?fold.*180|180.*bi ?fold/.test(value));
  const otherBifold = values.some(value => /bi ?fold/.test(value) && !/180/.test(value));
  if (otherBifold || (bypass && bifold180)) return null;
  const asset = bypass ? "shutter-bypass" : bifold180 ? "shutter-bifold-180-v2" : null;
  return asset ? { src: `${CONTRACT_ART_ROOT}/${asset}.webp`, label: bypass ? "Bypass operation reference" : "Bifold 180 operation reference · left folding, right closed" } : null;
}
