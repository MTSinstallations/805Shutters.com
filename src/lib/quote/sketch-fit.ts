import {contractProductFamily} from './contract-product-family';
import {sketchInches} from './shutter-illustration-geometry';

const values=(options:readonly string[],labels:string[])=>options.flatMap(option=>{
  const i=option.indexOf(':');
  if (i<0||!labels.includes(option.slice(0,i).trim().replace(/_/g,' ').toLowerCase())) return [];
  return [option.slice(i+1).trim().toLowerCase()];
});

export function sketchMount(product:string,options:readonly string[]){
  const family=contractProductFamily(product);
  if(!['honeycomb','roller','roman','woven','sheer','wood','mini','faux-wood','fabric-blind','vinyl','vertical','vertical-honeycomb','smart-drapes','shutters'].includes(family))return;
  const mounts=new Set(values(options,['mount type','mount','mounting','vertical mounting']).map(v=>{
    if(/^(inside( mount)?|im)$/.test(v))return 'inside';
    if(/^(outside( mount)?|om)$/.test(v))return 'outside';
    return null;
  }));
  return mounts.size===1?[...mounts][0]??undefined:undefined;
}

export function sketchSlat(product:string,options:readonly string[]){
  const family=contractProductFamily(product);
  if(!['wood','faux-wood','mini'].includes(family))return;
  const explicit=values(options,['slat size','slat','slat width','slat sizes']);
  const raw=explicit.length?explicit:values(options,['product style','style','material']).flatMap(v=>{
    if (/&| or /.test(v))return [];
    const found=v.match(/\b(1|2(?:\.5| 1\/2)?)\s*(?:"|″|[- ]inch)\s*(?:cordless|slat)/);
    return found?[found[1]]:[];
  });
  const sizes=new Set(raw.map(v=>sketchInches(v==='2_1_2'?'2.5':v)));
  const size=[...sizes][0];
  if(sizes.size===1 && size && (family==='mini'?[1,2]:[2,2.5]).includes(size))return size;
}

/** Only single-cell plates are in the library. Do not use a single cell
 * to claim that the second row of a double-cell construction is depicted. */
export function sketchCell(src:string,options:readonly string[]){
  if(!/\/c-v1\/honeycomb(?:-loop-(?:left|right)|-tdbu)?\.webp$/.test(src))return;
  const explicit=values(options,['cell','cell size','cell sizes']);
  const raw=explicit.length ? explicit : values(options,['product style','style','material']).filter(v=>/single/.test(v));
  if(raw.some(v=>/double|&| or /.test(v)))return;
  const codes:Record<string,number>={'3_8':.375,'9_16':.5625,'3_4':.75,'1_1_4':1.25};
  const sizes=new Set(raw.map(v=>codes[v]??sketchInches(v.replace(/\s+(?:cordless\s+)?single\b.*$/,'').trim())));
  const size=[...sizes][0];
  if(sizes.size===1 && size && [.375,.5625,.75,1.25].includes(size))return size;
}
