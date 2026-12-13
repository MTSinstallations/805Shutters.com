/** Cellular Collection p. I-14. Profile sketches depict nominal geometry. */
export const cellularShapeArt = {
  'standard arch': 'standard-arch', 'quarter arch': 'quarter-arch',
  circle: 'circle', hexagon: 'hexagon', octagon: 'octagon',
} as const;

export function cellularShapeSketch(value: string) {
  if (!Object.hasOwn(cellularShapeArt, value)) return null;
  return `/images/contract-illustrations/cellular-v1/${cellularShapeArt[value as keyof typeof cellularShapeArt]}.webp`;
}

/** The quarter fan's vertical stile is on the right of the source plate. */
export function cellularProfile(shape:string) {
  const quarter = /^(quarter round|half eyebrow) (left|right)$/.test(shape);
  const full = ['perfect arch (half round)','perfect arch','eyebrow'].includes(shape);
  const src = cellularShapeSketch(quarter ? 'quarter arch' : full ? 'standard arch' : shape);
  if (!src) return null;
  return {src, mirror:quarter && shape.endsWith(' right'), eyebrow:shape.includes('eyebrow') ? (quarter ? 1 : 2) : undefined};
}

/** Normalize the original plate's margins before scaling its curved rise. */
export function cellularScale(eyebrow:number|undefined, aspect:number|undefined) {
  if (!eyebrow || !aspect || !Number.isFinite(aspect) || aspect <= eyebrow) return;
  const sourceRatio = eyebrow===2 ? 212/132 : 144/140;
  return sourceRatio / aspect;
}
