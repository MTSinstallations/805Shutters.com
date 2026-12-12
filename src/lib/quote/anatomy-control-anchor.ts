import { sketchControlFields, sketchControlName, sketchSideFields } from './sketch-controls';
import { contractProductFamily } from './contract-product-family';
import type { ContractIllustration } from './contract-illustrations';

/** Artwork coordinates, not installation dimensions. Only identify controls actually drawn. */
export function anatomyControlAnchor(product: string, options: readonly string[], art: ContractIllustration | null) {
  if (!art || art.referenceNote) return null;
  if (art.wandSide || art.loopSide) return {kind:art.wandSide ? 'wand' as const : 'cord-loop' as const,
    point:[(art.wandSide ?? art.loopSide) === 'left' ? 10 : 90, 57] as [number,number]};
  if (art.remote) return { kind: 'remote' as const, point: [50, 48] as [number, number] };
  const family = contractProductFamily(product);
  // These assets draw the wand into the raster. Use its physical position,
  // including the separate right-hand faux-wood asset, rather than the label side.
  if (['wood', 'faux-wood', 'mini'].includes(family)) {
    const baseX = family === 'faux-wood' ? 21 : family === 'wood' ? 25 : 26;
    const x = art.src.endsWith('/faux-wood-wand-right.webp') ? 80 : art.mirror ? 100 - baseX : baseX;
    return { kind: 'wand' as const, point: [x, 40] as [number, number] };
  }
  if (!['roller', 'roman', 'honeycomb', 'sheer', 'woven'].includes(family)) return null;
  const values = (labels: readonly string[]) => options.flatMap(option => {
    const i = option.indexOf(':');
    if (i < 0 || !labels.includes(option.slice(0, i).replace(/_/g, ' ').trim().toLowerCase())) return [];
    return [sketchControlName(option.slice(i + 1))];
  });
  const operations = values(sketchControlFields);
  if (operations.some(o => /cordless|^top.down.bottom.up$/i.test(o))) {
    const point: [number, number] = family === 'honeycomb' ? [53, 79] : family === 'roman' ? [51, 80] : [50, 79];
    return { kind: 'pull-tab' as const, point };
  }
  if (operations.includes('cord loop')) {
    const left = values(sketchSideFields).some(side => /^(left|l)( side)?$/.test(side));
    return { kind: 'cord-loop' as const, point: [left ? 13 : 87, 61] as [number, number] };
  }
  return null;
}
