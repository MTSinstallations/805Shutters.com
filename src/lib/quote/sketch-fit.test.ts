import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ContractProductIllustration } from '@/components/quote/ContractProductIllustration';
import { shutterIllustrationGeometry } from './shutter-illustration-geometry';
import { sketchCell, sketchMount, sketchSlat } from './sketch-fit';
import { contractIllustration } from './contract-illustrations';
import { cellularScale } from './cellular-shape-artwork';

const draw=(productType:string, options:string[],width=54,height=60)=>renderToStaticMarkup(
  createElement(ContractProductIllustration,{productType,options,illustrationGeometry:shutterIllustrationGeometry(width,height,options)}));

describe('measured graphite quote details',()=>{
  const shutter=['Tilt type: Standard','Divider rail: Yes','Split tilt: Yes'];
  it('restricts a solid rail and a split to their respective arch panels',()=>{
    const html=draw('Shutters',[...shutter,'Panel configuration: LR','Specialty shape: YS05',
      'Divider rail location: Panel 1, rail 1: 20"','Split tilt location: Panel 2, split 1: 41"']);
    expect(html.match(/data-rail-panel="\d"/g)).toEqual(['data-rail-panel="1"']);
    expect(Number(html.match(/data-rail-fraction="([^"]+)"/)?.[1])).toBeCloseTo(20/60);
    const parts=html.split('data-specialty-panel=');
    expect(parts).toHaveLength(3);
    expect(parts[1]).not.toContain('lower-more-closed');
    expect(parts[2]).toContain('lower-more-closed');
  });
  it.each(['Horizontal center arch with quarter-round side panels','sunburst_center_arch','arch_top_picture'])('fits three panels across %s',shape=>{
    const html=draw('Shutters',[...shutter,'Panel configuration: LRR','Specialty shape: '+shape,
      'Divider rail height: 20','Split tilt height: 41'],86);
    expect(html.match(/data-specialty-panel=/g)).toHaveLength(3);
    expect(html.match(/data-rail-panel=/g)).toHaveLength(3);
    expect(html).not.toContain('Compound shape layout reference');
  });
  it('requires one unambiguous fit and one size',()=>{
    expect(sketchMount('Wood Blinds',['Mount: IM','Mount type: OM'])).toBeUndefined();
    expect(sketchSlat('Wood Blinds',['Style: 2" & 2 1/2" Slats'])).toBeUndefined();
    expect(sketchSlat('Wood Blinds',['Slat size: 2_1_2'])).toBe(2.5);
    expect(sketchCell('/c-v1/honeycomb.webp',['Cell: 3/4" Double Cell'])).toBeUndefined();
    expect(sketchCell('/c-v1/honeycomb.webp',['Cell: 3_8'])).toBe(.375);
    expect(sketchCell('/c-v1/honeycomb.webp',['Cell: 3/8"','Cell size: 3/4"'])).toBeUndefined();
  });
  it.each(['Inside','Outside'])('combines %s mount with the requested slat pitch and wand side',mount=>{
    const html=draw('Wood Blinds',['Slat size: 2 1/2 in','Control side: Right','Mount type: '+mount+' mount']);
    expect(html).toContain('data-slat-inches="2.5"');
    expect(html).toContain('scaleX(-1)');
    expect(html).toContain('data-sketch-mount="'+mount.toLowerCase()+'"');
  });
  it('combines pleat spacing with both types of opening and either loop',()=>{
    for(const side of ['Left','Right']){
      const options=['Cell size: 3/4"','Control type: Continuous Loop','Control side: '+side];
      expect(draw('Honeycomb Shades',options)).toContain('honeycomb-loop-'+side.toLowerCase()+'.webp');
      const html=draw('Honeycomb Shades',[...options,'Shade type: Top Down Bottom Up']);
      expect(html).toContain('data-open-both-ends="honeycomb"');
      expect(html).toContain('data-cell-inches="0.75"');
      expect(html).toContain('data-control-side="'+side.toLowerCase()+'"');
    }
  });
  it('keeps motor wand length separate from charging accessories',()=>{
    const options=['Motor: AutoWand','Control side: Left','AutoWand Length: 16','Charging Extension Wand Length: 72'];
    expect(draw('Sheer Shades',options)).toContain('data-drop-fraction="'+16/60+'"');
    expect(draw('Sheer Shades',options.slice(0,2))).not.toContain('data-drop-fraction');
  });
  it('accepts explicit quarter sides, refuses operating conflicts and only scales valid eyebrows',()=>{
    for (const side of ['Left','Right']) {
      const options=['Specialty shape: Quarter Round '+side,'Lift system: Specialty Shape'];
      expect(contractIllustration('Honeycomb Shades',options)?.mirror).toBe(side==='Right');
      expect(contractIllustration('Honeycomb Shades',[...options,'Control type: Continuous Loop'])).toBeNull();
    }
    expect(cellularScale(2,40/12)).toBeCloseTo(.482);
    expect(cellularScale(2,1.9)).toBeUndefined();
    expect(cellularScale(1,undefined)).toBeUndefined();
  });
});
