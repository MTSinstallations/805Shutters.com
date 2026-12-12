import { cellularShapeArt, cellularShapeSketch } from './cellular-shape-artwork';
import { OFFICIAL_CATEGORY_SKETCHES } from './anatomy-reference-artwork';
import { FRENCH_DOOR_CATEGORY_SKETCH } from './french-door-artwork';
import { FRENCH_DOOR_SKETCH_TYPES } from './specialty-shutter-illustrations';
import { NORMAN_SPECIALTY_SHAPES } from './norman-shutter-specialty';
import type { ContractProductFamily } from './contract-product-family';

const categoryNames: Record<Exclude<ContractProductFamily, 'custom'>, string> = {
  shutters:'Shutters', roller:'Roller shades', roman:'Roman shades', honeycomb:'Honeycomb shades',
  sheer:'Sheer shades', 'faux-wood':'Faux wood blinds', wood:'Wood blinds', mini:'Mini blinds',
  vertical:'Vertical blinds', 'smart-drapes':'Smart drapes', 'vertical-honeycomb':'Vertical honeycomb',
  'fabric-blind':'Fabric blinds', vinyl:'Vinyl blinds', woven:'Woven shades', fabric:'Fabric',
  pillow:'Pillows', vanes:'Replacement vanes', shelf:'Shelves', track:'Drapery tracks',
  tension:'Tension systems', screen:'Screens', awning:'Awnings', parts:'Parts', valance:'Valances',
};
export const OFFICIAL_SKETCH_CATEGORIES = Object.entries(OFFICIAL_CATEGORY_SKETCHES).map(([id,file]) => ({
  id, label:categoryNames[id as keyof typeof categoryNames], src:`/images/contract-illustrations/${file}`,
}));
export const OFFICIAL_FRENCH_DOOR_SKETCH = {id:'french-door',label:'French-door shutter with handle cutout',...FRENCH_DOOR_CATEGORY_SKETCH};
const profile = ([code,label]:readonly [string,string]) => ({id:code,label,src:`/images/contract-illustrations/catalog-v1/${code.toLowerCase()}.png`});
export const OFFICIAL_SPECIALTY_SKETCHES = NORMAN_SPECIALTY_SHAPES.map(profile);
export const OFFICIAL_CUTOUT_SKETCHES = FRENCH_DOOR_SKETCH_TYPES.map(profile);
export const OFFICIAL_ARCH_CONTROL_SKETCHES = ['center','hidden','offset'].flatMap(tilt => [false,true].flatMap(split => [false,true].map(divider => {
  const id=`ys05-${tilt}${split?'-split':''}${divider?'-divider':''}`;
  return {id,label:`Louvered arch · ${tilt} tilt${split?' · split tilt':''}${divider?' · divider rail':''}`,src:`/images/contract-illustrations/catalog-v1/${id}.png`};
})));

/** The same configured assemblies the contract renderer uses for cellular shades. */
export const OFFICIAL_CELLULAR_SKETCHES = [
  { id: 'honeycomb-loop-left', label: 'Continuous cord loop on the left', src: '/images/contract-illustrations/c-v1/honeycomb-loop-left.webp' },
  { id: 'honeycomb-loop-right', label: 'Continuous cord loop on the right', src: '/images/contract-illustrations/c-v1/honeycomb-loop-right.webp' },
  { id: 'honeycomb-tdbu', label: 'Top-down / bottom-up', src: '/images/contract-illustrations/c-v1/honeycomb-tdbu.webp' },
  { id: 'cellular-day-night', label: 'Cordless day/night', src: '/images/contract-illustrations/cellular-v1/day-night.webp' },
  ...Object.entries(cellularShapeArt).map(([shape, id]) => ({ id: `cellular-${id}`, label: `Cellular ${shape}`, src: cellularShapeSketch(shape)! })),
  { id: 'cellular-skylight', label: 'Skylight with side rails', src: '/images/contract-illustrations/cellular-v1/skylight.webp' },
];

export const OFFICIAL_CONTROL_SKETCHES = Object.entries({
  'motor-track':'Motorized track', 'roller-reverse':'Reverse roll', 'panels-2':'Two panels', 'panels-3':'Three panels',
  'panels-4':'Four panels', 'panels-5':'Five panels', guided:'Track-guided cellular', 'guided-dual':'Track-guided dual shade', 'guided-frame':'Track-guided with frame',
  'guided-dual-frame':'Track-guided dual shade with frame', 'guided-sloped':'Sloped window', 'top-down':'Top-down cellular',
  wand:'Wand', 'motor-wand':'Motorized wand', 'beaded-chain':'Beaded chain',
  vertical:'Vertical blinds', 'vertical-left':'Vertical blinds · left stack', 'vertical-split':'Vertical blinds · split stack',
  'drape-left':'Drape · left stack', 'drape-center':'Drape · center stack', 'drape-split':'Drape · split stack',
  'cell-left':'Vertical cellular · left stack', 'cell-split':'Vertical cellular · split stack',
  'woven-tdbu':'Woven · top-down / bottom-up', 'roman-tdbu':'Roman · top-down / bottom-up', zebra:'Zebra shade',
}).map(([id,label])=>({id:'control-'+id,label,src:'/images/contract-illustrations/controls-v1/'+id+'.webp'}));
