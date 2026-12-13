/** Dimensionless drawing geometry. Customer artwork can keep the opening's
 * proportions without adding a measurement label or exposing factory records. */
export type ShutterIllustrationGeometry = {
  aspectRatio: number;
  wandDropFraction?: number;
  chainDropFraction?: number;
  louverPitchFraction?: number;
  legHeightFraction?: number;
  leftLegHeightFraction?: number;
  rightLegHeightFraction?: number;
  dividerHeightFraction?: number;
  railFractions?: number[];
  splitFractions?: number[];
  panels?: { rails?:number[]; splits?:number[] }[];
};

export function sketchInches(value: string): number | null {
  const clean = value.trim().replace(/(?:inches|inch|in\b|[″"])/gi, '').trim();
  const match = /^(\d+(?:\.\d+)?)(?:\s+(\d+)\/(\d+))?$/.exec(clean);
  const fraction = /^(\d+)\/(\d+)$/.exec(clean);
  const result = match ? Number(match[1]) + (match[2] ? Number(match[2])/Number(match[3]) : 0)
    : fraction ? Number(fraction[1])/Number(fraction[2]) : NaN;
  return Number.isFinite(result) && result > 0 ? result : null;
}

export function shutterIllustrationGeometry(width: number | null | undefined, height: number | null | undefined, options: readonly string[] = []): ShutterIllustrationGeometry | undefined {
  if (typeof width !== 'number' || typeof height !== 'number' || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return undefined;
  const fields = new Map(options.map(option => {
    const colon = option.indexOf(':');
    return [option.slice(0, colon).trim().toLowerCase().replace(/[-_]/g,' '), option.slice(colon+1).trim()];
  }));
  const fraction = (label: string) => {
    const inches = sketchInches(fields.get(label) ?? '');
    return inches && inches <= height ? inches/height : undefined;
  };
  const positions = (...keys:string[]) => [...new Set(keys.flatMap(key => (fields.get(key) || '').split(/[,;]/)
    .map(sketchInches).flatMap(v=>v && v < height ? [v/height]:[])))];
  const railFractions = positions('divider rail positions', 'divider rail positions inches');
  const count = Number(fields.get('divider rail count'));
  if (!railFractions.length && (count===2 || count===3) && /^center|factory[ _]even$/i.test(fields.get('divider rail location')??'')) {
    for (let i=1; i<=count; i++) railFractions.push(i/(count+1));
  }
  const splitFractions = positions('split tilt height','split tilt location','split tilt positions');
  const panels:NonNullable<ShutterIllustrationGeometry['panels']> = [];
  for (const [field,description] of fields) {
    if (!['divider rail location','split tilt location'].includes(field)) continue;
    for(const match of description.matchAll(/Panel (\d+), (rail|split) \d+: ([\d . /]+)["″]/gi)){
      const index=Number(match[1])-1, value=sketchInches(match[3]);
      if (index<0 || index>15 || !value || value>=height) continue;
      const panel = panels[index] ??= {};
      (panel[match[2].toLowerCase()==='rail'?'rails':'splits'] ??= []).push(value/height);
    }
  }
  const layout=fields.get('panel configuration') ?? fields.get('panel config') ?? fields.get('configuration');
  if (layout && /^[lrt ]+$/i.test(layout)) {
    const count=layout.replace(/[^lr]/gi,'').length;
    if (count<=16 && panels.length && count>=panels.length) {
      for (let i=0;i<count;i++) {
        const panel = panels[i] ??= {};
        if (fields.get('divider rail location')?.includes('Panel ') && !panel.rails) panel.rails=[];
        if (fields.get('split tilt location')?.includes('Panel ') && !panel.splits) panel.splits=[];
      }
    }
  }
  // Only match the explicit operator type. A charging extension wand
  // is a separate accessory and must never lengthen a control wand.
  const drop=(keys:string[])=>{
    const entries=new Set(keys.filter(key=>fields.has(key)).map(fraction));
    return entries.size===1 ? [...entries][0] : undefined;
  };
  const wand=drop(['wand drop','optional wand drop','wand drop in inches','vertical wand drop inches','autowand length','autowand length (inches)','wand length']);
  const chain=drop(['chain lengths','chain length','custom cord length','custom chain length']);
  return {aspectRatio: width/height,
    ...(wand?{wandDropFraction:wand}:{}),
    ...(chain?{chainDropFraction:chain}:{}),
    ...(railFractions.length ? {railFractions}:{}),
    ...(splitFractions.length ? {splitFractions}:{}),
    ...(panels.length ? {panels}:{}),
    ...(fraction('louver size') ? {louverPitchFraction: fraction('louver size')} : {}),
    ...(fraction('leg height') ? {legHeightFraction: fraction('leg height')} : {}),
    ...(fraction('left leg height') ? {leftLegHeightFraction: fraction('left leg height')} : {}),
    ...(fraction('right leg height') ? {rightLegHeightFraction: fraction('right leg height')} : {}),
    ...(fraction('divider rail height') ?? fraction('divider rail location') ? {dividerHeightFraction: fraction('divider rail height') ?? fraction('divider rail location')} : {}),
  };
}

/** Staff cards already receive installer-readable dimensions. */
export function shutterGeometryFromDimensions(dimensions: string | null | undefined, options: readonly string[] = []): ShutterIllustrationGeometry | undefined {
  const match = /^(.+?)\s*(?:W\s*)?[×x]\s*(.+?)\s*(?:H)?$/i.exec(dimensions ?? '');
  return match ? shutterIllustrationGeometry(sketchInches(match[1]), sketchInches(match[2]), options) : undefined;
}
