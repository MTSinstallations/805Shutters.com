import { contractProductFamily } from './contract-product-family';
import { contractIllustration, CONTRACT_ART_ROOT, type ContractIllustration } from './contract-illustrations';

export const OPTION_ART_ROOT = '/images/contract-illustrations/options-v1';
export type ShadeStudy = ContractIllustration & {
  fold: string;
  controlDrawn: boolean;
};
const clean=(v:string)=>v.toLowerCase().replace(/_/g,' ').replace(/\*/g,'').replace(/\s+/g,' ').trim();

/** Shared quote and contract assemblies. Physical drawings do not certify supplier availability. */
export function anatomyShadeStudy(product:string, options:readonly string[]):ShadeStudy|null {
  if(contractProductFamily(product)!=='roman'||/smart\s*fold/i.test(product))return null;
  const fields=options.map(o=>{const i=o.indexOf(':');return [clean(o.slice(0,i)),clean(o.slice(i+1))];});
  const values=(...names:string[])=>fields.filter(([k])=>names.includes(k)).map(([,v])=>v);
  if(/day.*night|common valance|dual|skylight|specialty|coupled/.test(values('shade type','application','specialty shape').join(' ')))return null;
  const folds=values('fold style','fold styles','fold styles limited','roman style');
  const normalized=folds.map(v=>v.replace(/\s*\(.*\)$/,''));
  if(new Set(normalized).size>1)return null;
  const fold=normalized[0]||'flat';
  const assets:Record<string,string>={
    'flat':`${CONTRACT_ART_ROOT}/roman.webp`,
    'flat fold without seams':`${CONTRACT_ART_ROOT}/roman.webp`,
    'flat fold with batten back':`${OPTION_ART_ROOT}/roman-batten-back.png`,
    'flat fold w/ batten back':`${OPTION_ART_ROOT}/roman-batten-back.png`,
    'soft fold':`${OPTION_ART_ROOT}/roman-soft-fold.png`,
    'edge banded':`${OPTION_ART_ROOT}/roman-edge-banded.png`,
    'ribbon banded':`${OPTION_ART_ROOT}/roman-ribbon-banded.png`,
  };
  const src=assets[fold];
  if(!src)return null;
  const control = contractIllustration(product, options);
  if (!control) return {src, fold, alt: product + ' · ' + fold, remote:false, mirror:false,
    referenceNote:'Selected control requires its own drawing.', controlDrawn:false};
  const topDown = control.src.endsWith('/roman-tdbu.webp');
  return {...control, src:topDown ? control.src : src, fold, controlDrawn:!control.referenceNote,
    alt:control.alt + ' · ' + fold,
    ...(topDown && folds.length ? {referenceNote:'Top-down operation shown. See the selections for the fold style.'} : {})};
}
