/** Lightweight artwork routing. Never imports pricing or changes order selections. */
export type ContractProductFamily =
  | 'shutters' | 'roller' | 'roman' | 'honeycomb' | 'vertical-honeycomb'
  | 'sheer' | 'faux-wood' | 'wood' | 'mini' | 'vinyl' | 'vertical' | 'smart-drapes'
  | 'woven' | 'fabric-blind' | 'valance' | 'fabric' | 'pillow' | 'vanes'
  | 'shelf' | 'track' | 'tension' | 'screen' | 'awning' | 'parts' | 'custom';

const normalize = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1 $2')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Match product nouns, including full catalog names and customer-facing aliases.
 * Accessories and vertical cellular products must precede the parent treatment. */
export function contractProductFamily(productType: string): ContractProductFamily {
  const name = normalize(productType);
  if (/\bvalances?\b/.test(name)) return 'valance';
  if (/\bfabric by yard\b/.test(name)) return 'fabric';
  if (/\bpillow\b/.test(name)) return 'pillow';
  if (/\bvane packs?\b/.test(name)) return 'vanes';
  if (/\bshelf\b/.test(name)) return 'shelf';
  if (/\bparts\b|\baccessor(y|ies)\b/.test(name)) return 'parts';
  if (/\bdrapery.*track|\btracks?\b/.test(name)) return 'track';
  if (/\btension\b/.test(name)) return 'tension';
  if (/\bawnings?\b/.test(name)) return 'awning';
  if (/retractable screen|all seasons/.test(name)) return 'screen';
  if (/vertical (honeycomb|cellular)|verticell/.test(name)) return 'vertical-honeycomb';
  if (/\bshutters?\b/.test(name)) return 'shutters';
  if (/\bfaux wood\b/.test(name)) return 'faux-wood';
  if (/\bwood blinds?\b|premium ii.*wood|chateau woods/.test(name)) return 'wood';
  if (/\bmini\b|\baluminum\b|\baluminium\b/.test(name)) return 'mini';
  if (/\bvinyl blinds?\b/.test(name)) return 'vinyl';
  if (/\bvertical\b|\beuropanels\b/.test(name)) return 'vertical';
  if (/\bwoven\b/.test(name)) return 'woven';
  if (/\bfabric blinds?\b/.test(name)) return 'fabric-blind';
  if (/\bhoneycomb\b|\bcellular\b/.test(name)) return 'honeycomb';
  if (/\broman\b/.test(name)) return 'roman';
  if (/\bsheer\b|\bperfect sheer\b|\bsmart ?fold\b|\bsheerview\b|\bzebra\b/.test(name)) return 'sheer';
  if (/\bsmart drapes?\b|\bdrapery\b/.test(name)) return 'smart-drapes';
  if (/\broller\b|\bsunscreen\b|\bpatio\b|\bexterior\b|\bzip screen\b/.test(name)) return 'roller';
  return 'custom';
}

export function contractProductType(productType: string): string {
  const canonical: Partial<Record<ContractProductFamily, string>> = {
    shutters: 'Shutters', roller: 'Roller Shades', roman: 'Roman Shades',
    honeycomb: 'Honeycomb Shades', sheer: 'Sheer Shades', 'faux-wood': 'Faux Wood Blinds',
    wood: 'Wood Blinds', mini: 'Mini Blinds', vertical: 'Vertical Blinds', 'smart-drapes': 'Smart Drapes',
  };
  return canonical[contractProductFamily(productType)] ?? productType;
}

/** Several distinct catalog designs share a generic sales line title. */
export function catalogSketchProduct(title: string, id: unknown) {
  const family = contractProductFamily(title);
  if (family === 'sheer' && ['onyx_signature_zebra','sundance_zebra','sundance_louvolite_zebra'].includes(String(id))) return 'Zebra Shades';
  if (family === 'roman' && /^sundance_walden_(premier|select)$/.test(String(id))) return 'Woven Roman Shades';
  if (family === 'honeycomb' && id === 'sundance_verticell') return 'Vertical Honeycomb Shades';
  if (family === 'vertical' && /^sundance_(?:louvolite_)?europanels$/.test(String(id))) return 'Europanels';
  return title;
}

/** Resolve generic imported lines for display without modifying the saved quote. */
export function contractSketchProduct(productType: string, options: readonly string[]): string {
  const family = contractProductFamily(productType);
  if (family === 'roman' && options.some(o => /^sundance walden (?:control|style):/i.test(o))) return 'Woven Roman Shades';
  if (family === 'sheer' && options.some(o => /^sundance zebra control:/i.test(o))) return 'Zebra Shades';
  if (!/^(?:window treatments?)?$/.test(normalize(productType))) return productType;
  const types = options.filter(option => /^\s*shutter\s+type\s*:/i.test(option));
  if (!types.length || !types.every(option => /^\s*shutter\s+type\s*:\s*regular\s*$/i.test(option))) return productType;
  const conflictingMaterial = options.some(option => {
    const material = /^\s*material\s*:(.*)$/i.exec(option);
    if (!material) return false;
    const family = contractProductFamily(material[1]);
    return family !== 'custom' && family !== 'shutters';
  });
  return conflictingMaterial ? productType : 'Shutters';
}

/** Imported quote lines can retain a generic title while Material identifies the
 * Sundance Sheerview product. Use that identity only for a labeled category reference;
 * never infer from fabric colors, notes, or an explicitly named custom product. */
export function contractReferenceProduct(productType: string, options: readonly string[]): string {
  if (!/^(?:window treatments?)?$/.test(normalize(productType))) return productType;
  const materials = options.flatMap(option => {
    const colon = option.indexOf(':');
    if (colon < 0 || normalize(option.slice(0, colon)) !== 'material') return [];
    const value = option.slice(colon + 1).trim();
    return value ? [value] : [];
  });
  return materials.length && materials.every(value => /^sundance sheer ?view\b/.test(normalize(value)))
    ? materials[0] : productType;
}
