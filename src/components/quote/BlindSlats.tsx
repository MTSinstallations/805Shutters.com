import {useId} from 'react';
import styles from './ContractProductIllustration.module.css';

/** Preserve the original graphite head, bottom rail and wand. Repeat or
 * omit full courses from the middle of the same plate for a relative pitch
 * sample. This is a style comparison, not a manufactured slat count. */
export function BlindSlats({src,alt,mirror,slat,wand,mini}:{
  src:string;alt:string;mirror:boolean;slat:number;wand:boolean;mini:boolean;
}){
  const id='slat-'+useId().replace(/:/g,'');
  // The aluminum plate is drawn at a steeper angle. Map two intact
  // groups of blades to a common seam in the gap between courses.
  if (mini && slat===2 && src.endsWith('/mini.webp')) {
    return <svg viewBox="0 0 627 627" role="img" aria-label={alt+' · 2 inch slats'}
      width={160} height={160} data-slat-inches={slat} data-anatomy-anchor={wand?'wand':undefined}
      style={mirror?{transform:'scaleX(-1)'}:undefined} className={styles.product}>
      <defs><image id={id} width={627} height={627} href={src}/></defs>
      <svg width={627} height={342} overflow="hidden">
        <use href={'#'+id} transform="matrix(1 .091 0 1.54 0 -34)"/>
      </svg>
      <svg y={342} width={627} height={285} overflow="hidden">
        <use href={'#'+id} transform="matrix(1 .008 0 1.36 0 -538)"/>
      </svg>
    </svg>;
  }
  const row=mini?11.6:16.8;
  const courses=mini?Math.round(13/slat):Math.round(18/slat);
  const sample=mini?13:9;
  const start=32,end=184;
  const step=(end-start)/courses;
  const band=(top:number,height:number,source:number,span:number)=>
    <svg key={top} x={0} y={top} width={226} height={height+.09} overflow="hidden"
      viewBox={'0 '+source+' 226 '+span} preserveAspectRatio="none"><use href={'#'+id}/></svg>;
  return <svg viewBox="0 0 226 226" role="img" aria-label={alt+' · '+slat+' inch slats'}
    width={160} height={160} data-slat-inches={slat} data-anatomy-anchor={wand?'wand':undefined}
    style={mirror?{transform:'scaleX(-1)'}:undefined} className={styles.product}>
    <defs><image id={id} width={226} height={226} href={src} preserveAspectRatio="none"/></defs>
    {band(0,start,0,start)}
    {Array.from({length:courses},(_,i)=>{
      const from=i<courses/2?i:i+sample-courses;
      const y=start+from*(end-start)/sample;
      return band(start+step*i,step,y,courses===sample?step:row);
    })}
    {band(end,226-end,end,226-end)}
  </svg>;
}
