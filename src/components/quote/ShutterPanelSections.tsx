import type { ShutterIllustrationGeometry } from '@/lib/quote/shutter-illustration-geometry';

/** Coordinates are measured up from the bottom. A tilt break only changes
 * louver angle and rod length. Only a purchased rail interrupts the blades. */
export function panelSections(src:string, geometry:ShutterIllustrationGeometry|undefined, panel:number, railCount=1) {
  const selected=geometry?.panels?.[panel];
  const rails=selected?.rails ?? (!src.includes('divider') ? [] : geometry?.railFractions ??
    (geometry?.dividerHeightFraction ? [geometry.dividerHeightFraction] :
      Array.from({length:railCount},(_,i)=>(i+1)/(railCount+1))));
  const splits=selected?.splits ?? (!src.includes('split') ? [] : geometry?.splitFractions ?? [.5]);
  return {rails,splits};
}

export function ShutterPanelSections({src, geometry, panel, railCount, blade, grain, width, height, frame}:{
  src:string; geometry?:ShutterIllustrationGeometry; panel:number; railCount?:number; blade:string; grain:string;
  width:number; height:number; frame:number;
}) {
  const {rails,splits}=panelSections(src,geometry,panel,railCount);
  const top=height*.094, bottom=height*.91, left=width*.13, inner=width-2*left;
  const point=(fraction:number)=>Math.max(top+2,Math.min(bottom-2,(height+2*frame)*(1-fraction)-frame));
  const pitch=geometry?.louverPitchFraction ? (height+2*frame)*geometry.louverPitchFraction : 26;
  const count=Math.max(2,Math.min(90,Math.round((bottom-top)/pitch)));
  const spacing=(bottom-top)/count;
  const breaks=[...new Set([...rails,...splits].map(point))].sort((a,b)=>a-b);
  const edges=[top,...breaks,bottom];
  const bar=Math.min(4,width*.058);
  return <g>
    <rect x={left} y={top} width={inner} height={bottom-top} fill="#f7f6f3" stroke="#888781" strokeWidth=".65"/>
    {Array.from({length:count},(_,i)=>{
      const y=top+(i+.5)*spacing;
      const closed=splits.filter(f=>y>point(f)).length%2===1;
      const h=spacing*(closed?.97:.48);
      return <svg key={i} data-louver-section={closed?'lower-more-closed':'upper-open'} x={left} y={y-h/2} width={inner} height={h} viewBox="18 235 2135 265" preserveAspectRatio="none" overflow="hidden"><use href={'#'+blade}/></svg>;
    })}
    {src.includes('center') && edges.slice(1).map((end,i)=>{
      const start=edges[i]+(i?6:2),length=end-start-(i===edges.length-2?2:6);
      return length>0 ? <rect key={i} data-front-tilt-rod="center" data-tilt-section={i} x={(width-bar)/2} y={start} width={bar} height={length} rx="1" fill={'url(#'+grain+')'} stroke="#595854" strokeWidth=".8"/>:null;
    })}
    {rails.map((f,i)=><g key={i} data-divider-rail="true" data-rail-fraction={f}>
      <rect x={left} y={point(f)-7.5} width={inner} height={15} fill={'url(#'+grain+')'} stroke="#625f58" strokeWidth="1.2"/>
      <path d={'M'+left+' '+(point(f)+5)+'h'+inner} stroke="#88867f" strokeWidth="2"/>
    </g>)}
  </g>;
}
