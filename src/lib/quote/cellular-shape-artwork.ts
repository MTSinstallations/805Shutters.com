/** Cellular Collection p. I-14. Profile sketches depict nominal geometry. */
export const cellularShapeArt = {
  'standard arch': 'standard-arch', 'quarter arch': 'quarter-arch',
  circle: 'circle', hexagon: 'hexagon', octagon: 'octagon',
} as const;

export function cellularShapeSketch(value: string) {
  if (!Object.hasOwn(cellularShapeArt, value)) return null;
  return `/images/contract-illustrations/cellular-v1/${cellularShapeArt[value as keyof typeof cellularShapeArt]}.webp`;
}
