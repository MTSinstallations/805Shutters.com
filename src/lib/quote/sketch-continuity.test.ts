import { existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { describeDesign } from '@/lib/crm/public-quote';
import type { CrmQuoteDesign } from '@/lib/crm/types';
import { customerConfigurationFromSelection } from '@/lib/crm/sales-quote-v2-customer-configuration';
import { QuoteSelectionSketch } from '@/components/crm/QuoteSelectionSketch';
import { ContractProductIllustration } from '@/components/quote/ContractProductIllustration';
import { getQuoteDesignDetails } from '@mts/lib/quoteDesignDetails';
import type { SalesQuoteDesign } from '@mts/types/quote';
import { contractAnatomy } from './contract-anatomy';
import { contractIllustration } from './contract-illustrations';
import { OFFICIAL_CONTROL_SKETCHES } from './official-sketch-catalog';
import { anatomyProductIndex, anatomyPreviewProduct } from './contract-anatomy-catalog';
import { optionRenderStudy, renderDrawingIdentity } from './anatomy-render-studies';
import { sundanceShadeControls, sundanceRollerFamilyIds } from './sundance/shade-configuration';
import { sketchHasManualSide } from './sketch-controls';
import { sundanceCellularSystems } from './sundance/cellular-configuration';
import { sundanceWaldenControlPatch } from './sundance/walden-option-schedules';
import { sundanceSheerviewControlPatch } from './sundance/sheerview-configuration';
import { sundanceZebraControls, sundanceZebraControlPatch } from './sundance/zebra-configuration';
import { sundancePortfolioDesignPatch } from './sundance/portfolio-configuration';

function publicView(productId:string, title:string, configuration: Record<string,string>) {
  // Exercise the detail rows actually saved by the CRM, independent of the
  // database's smaller native delivery field list.
  const details = getQuoteDesignDetails({product_type:title,supplier:'Sundance',
    options_json:{catalog_product_id:productId,...configuration}} as unknown as SalesQuoteDesign);
  const view = describeDesign({product_id:productId,details:{},price_breakdown:{
    source:'mts_805_bookkeeping',productType:title,details,
  }} as unknown as CrmQuoteDesign, title);
  return contractIllustration(view.productName, view.options);
}

describe('active, reopened and shared design drawings',()=>{
  it.each(['Left','Right'])('renders %s from an actual native quote snapshot',side=>{
    const customer=customerConfigurationFromSelection({
      productId:'sundance_cellular',manufacturerId:'sundance',options:{},programId:null,
      catalogVersion:'test',catalogAsOf:'2026-12-12',widthInches:34.5,heightInches:60,quantity:1,
      configuration:{control_type:'Continuous Loop',control_side:side,sundance_cellular_system:'Cordloop'},
    });
    expect(customer.selections).toEqual({control_type:'Continuous Loop',control_side:side});
    const view=describeDesign({product_id:'sundance_cellular',details:{quote_v2_customer_configuration:customer},
      price_breakdown:{}} as unknown as CrmQuoteDesign,'Honeycomb Shades');
    expect(contractIllustration(view.productName,view.options)?.src).toContain('loop-'+side.toLowerCase()+'.webp');
  });
  it.each(OFFICIAL_CONTROL_SKETCHES)('ships $id', item=>expect(existsSync('public'+item.src)).toBe(true));
  it.each(['Left','Right'])('keeps %s controls in both render sizes and across snapshot formats',side=>{
    const suffix = 'loop-'+side.toLowerCase()+'.webp';
    const config = {sundance_cellular_system:'Cordloop',control_side:side};
    const legacy = {product_id:'sundance_cellular',details:{},price_breakdown:{source:'mts_805_bookkeeping',productType:'Honeycomb Shades',
      details:[{label:'Control Type',value:'Continuous Loop'},{label:'Sundance Cellular System',value:'Continuous Loop'},{label:'Control Side',value:side}]}};
    const old = describeDesign(legacy as unknown as CrmQuoteDesign);
    const editor = {product_type:'Honeycomb Shades',supplier:'Sundance',options_json:config} as unknown as SalesQuoteDesign;
    expect(renderToStaticMarkup(createElement(QuoteSelectionSketch,{design:editor,productType:'Roller Shades'}))).toContain(suffix);
    expect(publicView('sundance_cellular','Honeycomb Shades',config)?.src).toContain(suffix);
    for (const size of ['compact','anatomy'] as const) {
      expect(renderToStaticMarkup(createElement(ContractProductIllustration,{productType:old.productName, options:old.options,size}))).toContain(suffix);
    }
    expect(config).toEqual({sundance_cellular_system:'Cordloop',control_side:side});
    expect(publicView('sundance_roller','Roller Shades',{sundance_shade_control:'3-to-1 Clutch',sundance_shade_control_side:side})?.src).toContain(suffix);
    expect(publicView('sundance_walden_select','Roman Shades',{sundance_walden_control:'Clutch and Loop',control_side:side})).toMatchObject({src:expect.stringContaining('woven.webp'),loopSide:side.toLowerCase()});
    expect(publicView('sundance_sheerview','Sheer Shades',{sundance_sheerview_control:'Continuous Cord Loop',sundance_sheerview_cord_option:'Safe Wand',control_side:side})).toMatchObject({wandSide:side.toLowerCase(),remote:false});
    expect(publicView('sundance_europanels','Vertical Blinds',{sundance_shade_wand:side,sundance_shade_stack:side,sundance_shade_panel_count:'4',sundance_shade_control:'Wand'})).toMatchObject({wandSide:side.toLowerCase(),mirror:side==='Right',src:expect.stringContaining('panels-4.webp')});
  });
  it.each(sundanceRollerFamilyIds)('resolves every documented %s control on both sides where applicable',id=>{
    const title = id.includes('europanels') ? 'Vertical Blinds' : id.includes('roman') ? 'Roman Shades' : 'Roller Shades';
    for (const {name} of sundanceShadeControls(id)) {
      const configuration:Record<string,string> = {sundance_shade_control:name};
      if (name==='Wand') Object.assign(configuration,{sundance_shade_panel_count:'3',sundance_shade_stack:'Right'});
      if (sketchHasManualSide(name)) {
        const left = publicView(id,title,{...configuration,control_side:'Left'});
        const right = publicView(id,title,{...configuration,control_side:'Right'});
        expect(left?.wandSide ?? left?.loopSide ?? left?.src,name).toContain('left');
        expect(right?.wandSide ?? right?.loopSide ?? right?.src,name).toContain('right');
      } else expect(publicView(id,title,configuration)?.remote,name).toBe(name!=='Cordless');
    }
  });
  it.each(sundanceZebraControls)('identifies the selected zebra mechanism for $name',({name})=>{
    const art = publicView('sundance_zebra','Sheer Shades',{sundance_zebra_control:name,control_side:'Left'});
    expect(art?.src).toContain('zebra.webp');
    if (name==='Beaded Chain') expect(art).toMatchObject({loopSide:'left',beaded:true});
    else if (name==='Quiet Touch Wand') expect(art).toMatchObject({wandSide:'left',motorWand:true,remote:false});
    else expect(art?.remote).toBe(name!=='Cordless');
  });
  it.each(sundanceCellularSystems)('resolves cellular $name through the public projection',({name})=>{
    const extra:Record<string,string> = {};
    if (name==='Verticell') extra.sundance_cellular_stack='Center Split';
    if (name==='Specialty Shape') extra.sundance_cellular_shape='Circle';
    if (name==='Cordloop') extra.control_side='Left';
    const art=publicView('sundance_cellular','Honeycomb Shades',{sundance_cellular_system:name,...extra});
    expect(art).toBeTruthy();
    expect(existsSync('public'+art?.src)).toBe(true);
    expect(art?.remote).toBe(/Somfy|Simphony/.test(name));
  });
  it('shows one matching control label without losing a conflicting selection',()=>{
    const options=['Control type: Continuous Loop','Control Type: Continuous Loop','Sundance Cellular System: Continuous Loop'];
    const details=contractAnatomy('Honeycomb Shades',options).specifications;
    expect(details.filter(d=>d.value==='Continuous Loop')).toHaveLength(1);
    expect(contractAnatomy('Honeycomb Shades',[...options,'Control Type: Cordless']).specifications.some(d=>d.value.includes('Cordless'))).toBe(true);
  });
  it.each(['Left','Right'])('keeps the selected roller chain on the %s',side=>{
    const expected = {beaded:true,loopSide:side.toLowerCase(),src:expect.stringContaining('roller-open-roll')};
    expect(publicView('sundance_roller','Roller Shades',{sundance_shade_control:'3-to-1 Clutch',sundance_shade_control_side:side,sundance_shade_chain:'Stainless Steel'})).toMatchObject(expected);
    expect(contractIllustration('Roller Shades',['Lift System: Continuous Loop','Operating Chain: White Plastic','Chain Location: '+side])).toMatchObject(expected);
  });
  it('clears a stale side when changing supplier controls',()=>{
    const old={control_side:'Left',chain_location:'Left',untouched:'keep'};
    for(const newOptions of [sundanceWaldenControlPatch(old,'Cordless'),sundanceSheerviewControlPatch(old,'Cordless'),
      sundanceZebraControlPatch(old,'Cordless'),sundancePortfolioDesignPatch(old,'sundance_portfolio_control','Cordless')]){
      expect(newOptions).toMatchObject({control_side:null,chain_location:null,untouched:'keep'});
    }
    expect(old.control_side).toBe('Left');
  });
  it('distinguishes physical stack, motor position, and manual controls',()=>{
    expect(contractIllustration('Vertical Blinds',['Stock Vertical Wand Side: Right','Stock Vertical Draw Side: Left'])).toMatchObject({wandSide:'right',mirror:false,src:expect.stringContaining('vertical-left')});
    expect(contractIllustration('Vertical Blinds',['Sundance Vertical Draw: Split stack, left wand'])).toMatchObject({wandSide:'left',src:expect.stringContaining('vertical-split')});
    expect(contractIllustration('Smart Drapes',['Stack Option: Traveling Center Stack','Control Side: Both','Control Type: Manual'])).toMatchObject({bothWands:true});
    expect(contractIllustration('Motorized Drapery Track',['Motor Position: Motor Right'])).toMatchObject({mirror:true});
    expect(contractIllustration('Roller Shades',['Lift System: Motorized','Power Configuration: AutoWand'])).toMatchObject({wandSide:'right',remote:false,referenceNote:expect.stringContaining('not recorded')});
    expect(contractIllustration('Roller Shades',['Lift System: Motorized','Motor: AutoWand','Motor position: Left'])).toMatchObject({wandSide:'left',remote:false});
    expect(contractIllustration('Roller Shades',['Lift System: Cordless','Roll type: Reverse'])?.src).toContain('roller-reverse');
    expect(contractIllustration('Honeycomb Shades',['Operating system: Cord Loop TD','Chain Location: Left'])).toMatchObject({loopSide:'left',src:expect.stringContaining('top-down')});
    expect(contractIllustration('Honeycomb Shades',['Operating system: Track-guided Dual Shade with Frame'])?.src).toContain('guided-dual-frame');
    for(const family of ['Roller Shades','Honeycomb Shades','Roman Shades','Sheer Shades','Woven Shades','Vertical Blinds']) {
      const identity=(side:string)=>renderDrawingIdentity(family,['Lift system: Motorized','Motor: AutoWand','Motor Position: '+side]);
      expect(identity('Left'),family).not.toBe(identity('Right'));
    }
  });
});

it('resolves every catalog choice to local artwork or an explicit official reference in both layouts',()=>{
  const checked = new Set<string>();
  for (const summary of anatomyProductIndex()) {
    const product = anatomyPreviewProduct(summary.id)!;
    for (const group of product.groups) for (const choice of group.choices) {
      const study = optionRenderStudy(product,group,choice);
      for (const size of ['compact','anatomy'] as const) {
        const html = renderToStaticMarkup(createElement(ContractProductIllustration,{productType:product.name,options:study.options,size}));
        if (!/<img |<svg /.test(html) || html.includes('data-official-sketch-required')) {
          throw new Error([product.name,group.label,choice.label,size].join(' / '));
        }
        for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
          if (url.startsWith('#') || checked.has(url)) continue;
          expect(url).toMatch(/^\/images\/contract-illustrations\//);
          expect(existsSync('public'+url),product.name+' '+url).toBe(true);
          checked.add(url);
        }
      }
    }
  }
  expect(checked.size).toBeGreaterThan(40);
}, 60000);
