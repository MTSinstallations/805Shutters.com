import { useId } from 'react';
import styles from './ContractProductIllustration.module.css';

/** Repeat an actual folded course from the selected graphite plate between
 * its rails. Keep the original control on either side and the TDBU opening.
 * Pitch illustrates relative size, not a fabricated cell count. */
export function CellularPleats({src,alt,size}:{src:string;alt:string;size:number}) {
  const id='pleat-'+useId().replace(/[^a-z0-9_-]/gi,'');
  const open=src.endsWith('-tdbu.webp');
  const count=Math.round((open?15:17)*.5625/size);
  const [left,right,topL,topR,bottomL,bottomR]=open?[42,191,89,88,166,183]:[43,196,50,30,155,184];
  const [a,b,h]=open?[127,132,5.6]:[91,95,7.7];
  const stepL=(bottomL-topL)/count,stepR=(bottomR-topR)/count;
  const scale=(stepL+stepR)/(2*h);
  return <svg viewBox="0 0 226 226" role="img" aria-label={alt+' · '+size+' inch single cell'}
    width={160} height={160} data-cell-inches={size} className={styles.product}>
    <defs><image id={id} width={226} height={226} href={src} preserveAspectRatio="none"/></defs>
    <use href={'#'+id}/>
    {size!==.5625 && Array.from({length:count},(_,i)=>{
      const y=topL+i*stepL,z=topR+i*stepR;
      const shear=(z-y-(b-a)*scale)/(right-left);
      const clip=id+'-row-'+i;
      return <g key={i}>
        <defs><clipPath id={clip}><polygon points={[[left,y],[right,z],[right,z+stepR+.3],[left,y+stepL+.3]].join(' ')}/></clipPath></defs>
        <g clipPath={'url(#'+clip+')'}><use href={'#'+id} transform={'matrix(1 '+shear+' 0 '+scale+' 0 '+(y-a*scale-left*shear)+')'}/></g>
      </g>;
    })}
  </svg>;
}
