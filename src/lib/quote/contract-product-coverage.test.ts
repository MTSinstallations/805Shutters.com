import { existsSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ContractProductIllustration } from '@/components/quote/ContractProductIllustration';
import { QuoteLineItemCard } from '@/components/quote/QuoteLineItemCard';
import { customerQuoteProductName } from '@/lib/crm/customer-quote-branding';
import { anatomyProductIndex } from './contract-anatomy-catalog';
import { contractIllustration } from './contract-illustrations';
import { contractProductFamily } from './contract-product-family';
import { OFFICIAL_CATEGORY_SKETCHES, anatomyReferenceArtwork } from './anatomy-reference-artwork';
import { valanceIllustration } from './valance-illustrations';

const render = (productType: string, options: string[] = [], size: 'compact' | 'anatomy' = 'compact') =>
  renderToStaticMarkup(createElement(ContractProductIllustration, { productType, options, size }));

describe('every catalog product has a contract sketch', () => {
  it.each(['compact', 'anatomy'] as const)('shows only the covering in %s sketches regardless of mount', size => {
    const cases: [string, string[], string][] = [
      ['Roller Shades', ['Lift System: Cordless', 'Valance: Cassette'], 'data-anatomy-anchor="pull-tab"'],
      ['Honeycomb Shades', ['Lift System: Cordless TDBU'], 'honeycomb-tdbu.webp'],
      ['Shutters', ['Panel Config: LR', 'Tilt Type: Standard Tilt'], 'data-shutter-assembly'],
      ['Shutters', ['Panel Config: L', 'Tilt Type: Standard Tilt', 'Divider Rail: No', 'Split Tilt: No', 'Frame Type: No Frame'], 'data-specialty-panel'],
    ];
    for (const [product, options, detail] of cases) {
      const standalone = render(product, options, size);
      expect(standalone).toContain(detail);
      expect(standalone).not.toContain('window-opening.png');
      for (const mount of ['Inside Mount', 'Outside Mount']) {
        expect(render(product, [...options, 'Mount type: ' + mount], size)).toBe(standalone);
      }
    }
  });

  it.each(anatomyProductIndex().map(product => [product.id, product] as const))('covers raw, customer-facing and staff names for %s', (_, product) => {
    for (const name of [product.name, customerQuoteProductName(product.name), product.productType]) {
      expect(contractProductFamily(name), name).not.toBe('custom');
      expect(anatomyReferenceArtwork(name, [])?.src, name).toBeTruthy();
      for (const size of ['compact', 'anatomy'] as const) {
        const html = render(name, [], size);
        expect(html, name).toContain('data-contract-illustration="c-v1"');
        expect(html, name).toMatch(/<img |<svg /);
        expect(html.replace(/<[^>]+>/g, '')).not.toMatch(/\b(?:Norman|Onyx|Polar|Lotus|Soluna|SmartPrivacy|Ultimate|CityLights)\b/i);
        expect(html).not.toContain('data-official-sketch-required');
        expect(html).not.toContain('data-product-reference');
        expect(html).toContain(`data-official-sketch-family="${contractProductFamily(name)}"`);
        for (const src of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
          if (src[1].startsWith('#')) continue;
          expect(src[1]).toMatch(/^\/images\/contract-illustrations\/(c-v1|controls-v1|anatomy-v1|specialty-v1|french-door-v1|options-v1|drapery-v1|valances-c-v1|valances-installed-v1)\//);
          expect(existsSync(`public${src[1]}`), src[1]).toBe(true);
        }
      }
    }
  });


  it('renders the regular shutter from its recorded options on a generic contract line', () => {
    const options = ['Shutter type: Regular', 'Material: Poly Composite', 'Panel configuration: LR', 'Louver size: 3 1/2"', 'Tilt: C - Front Center Tiltrod', 'Frame: Z Crest FS'];
    const card = renderToStaticMarkup(createElement(QuoteLineItemCard, {
      lineNumber: 1, room: 'Bedroom 1 1', productType: 'Window Treatment', options, price: '$868.00',
    }));
    for (const html of [card, render('Window Treatment', options), render('', options, 'anatomy')]) {
      expect(html).toContain('data-shutter-layout="LR"');
      expect(html).toContain('shutter-center-plain.webp');
      expect(html).not.toContain('data-official-sketch-required');
    }
    expect(card).toContain('$868.00');
    expect(render('Custom hardware', options)).toContain('data-official-sketch-required');
    expect(render('', [...options, 'Shutter type: Arch'])).toContain('data-official-sketch-required');
  });

  it.each(['', 'Window Treatment', 'Window treatments'])('restores imported Sundance Sheerview sketches for generic title %j', productType => {
    const options = ['Material: Sundance Sheerview - 2.5" vane, room darkening', 'Fabric: Granite (2.5" Room Darkening)', 'Fabric color: Granite', 'Operating system: Motorized', 'Motor: Rechargeable Motor with Wand', 'Mount type: Outside Mount'];
    const before = [...options];
    for (const size of ['compact', 'anatomy'] as const) {
      const html = render(productType, options, size);
      expect(html).toContain('/c-v1/sheer.webp');
      expect(html).toContain('data-family-reference="true"');
      expect(html).toContain('data-official-sketch-family="sheer"');
      expect(html).not.toContain('data-official-sketch-required');
      expect(html).not.toContain('/remote.webp');
    }
    for (const mount of ['Inside', 'Outside Mount']) {
      const html = renderToStaticMarkup(createElement(QuoteLineItemCard, {
        lineNumber: 2, room: 'Window B', productType, options: [...options.slice(0, -1), `Mount type: ${mount}`],
        price: '$1,558.80', quantity: 1,
      }));
      expect(html).toContain('/c-v1/sheer.webp');
      expect(html).toContain('Rechargeable Motor with Wand');
      expect(html).toContain('Granite');
      expect(html).toContain(mount);
      expect(html).toContain('$1,558.80');
    }
    expect(options).toEqual(before);
  });

  it.each([
    ['Window treatment', ['Fabric: Sundance Sheerview', 'Notes: Roller shades']],
    ['Window treatment', ['Material: Sundance Sheerview', 'Material: Roller shades']],
    ['Window treatment', ['Material: Sundance Sheerview', 'Material: Unknown treatment']],
    ['Custom treatment', ['Material: Sundance Sheerview']],
    ['Window treatment', ['Material: French Door Shutters']],
  ])('keeps unknown or conflicting identity unmapped: %s %j', (productType, options) => {
    expect(render(productType as string, options as string[])).toContain('data-official-sketch-required');
  });

  it.each([['Cordless Day/Night', 'day-night'], ['Skylight', 'skylight']])('draws the cellular %s assembly', (system, file) => {
    const options = [`Sundance Cellular System: ${system}`, 'Shade type: Single'];
    for (const size of ['compact', 'anatomy'] as const) expect(render('Cellular Shades', options, size)).toContain(`/cellular-v1/${file}.webp`);
    expect(render('Cellular Shades', [...options, 'Control type: Continuous Loop'])).not.toContain('/cellular-v1/');
  });

  it('combines the two-section cellular body with the recorded lift', () => {
    for (const size of ['anatomy', 'compact'] as const) {
      const html = render('Honeycomb shades', ['Operating System: Cord Loop Day & Night', 'Control Type: Continuous Loop', 'Control Side: Left'], size);
      expect(html).toContain('/cellular-v1/day-night.webp');
      expect(html).toContain('data-control-side="left"');
      expect(html).not.toContain('remote.webp');
      expect(render('Honeycomb shades', ['Operating System: Motorized Day & Night'], size)).toContain('remote.webp');
    }
    expect(contractIllustration('Honeycomb shades', ['Operating System: Cord Loop Day & Night', 'Operating System: Motorized'])).toBeNull();
    expect(contractIllustration('Honeycomb shades', ['Cellular system: Cordloop', 'Cellular assembly: Two on one'])).toBeNull();
  });

  it.each(['standard arch', 'quarter arch', 'circle', 'hexagon', 'octagon'])('renders the selected cellular %s profile', shape => {
    const options = ['Cellular system: Specialty Shape', `Sundance cellular shape: ${shape}`];
    for (const size of ['compact', 'anatomy'] as const) {
      const html = render('Cellular specialty shapes', options, size);
      expect(html).toContain(`/cellular-v1/${shape.replace(' ', '-')}.webp`);
      expect(html).toContain('recorded measurements and template');
    }
    expect(contractIllustration('Cellular shades', [...options, 'Control type: Continuous loop'])).toBeNull();
  });

  it.each(['customer', 'internal'] as const)('renders the Sundance loop on the actual %s card', audience => {
    const options = ['Control type: Continuous Loop', 'Sundance Cellular System: Cordloop', 'Shade Type: Single'];
    const html = renderToStaticMarkup(createElement(QuoteLineItemCard, {
      lineNumber: 1, room: 'Window 1', productType: 'Honeycomb Shades',
      options, audience, price: '$260.60',
    }));
    expect(html).toContain('/honeycomb-loop-right.webp');
    expect(html).toContain('Control side was not recorded');
    expect(html).not.toContain('Exact configuration artwork is not yet available');
    expect(contractIllustration('Honeycomb Shades', [...options, 'Chain location: Left'])?.src).toContain('loop-left.webp');
    expect(contractIllustration('Honeycomb Shades', [...options, 'Operating System: Cordless'])).toBeNull();
  });

  it.each(['Roman Shades', 'Sheer Shades', 'Woven Shades'])('draws the selected loop on %s in both layouts', product => {
    for (const size of ['compact', 'anatomy'] as const) {
      const html = render(product, ['Control Type: Continuous Loop', 'Control Side: Left'], size);
      expect(html).toContain('cord-loop.png');
      expect(html).toContain('data-control-side="left"');
    }
  });

  it('restores the screenshot item through the actual public contract card', () => {
    const options = ['Operating system: Cordless', 'Control side: Left', 'Mount type: Inside Mount', 'Draw direction: Left'];
    const before = [...options];
    const html = renderToStaticMarkup(createElement(QuoteLineItemCard, {
      lineNumber: 2, room: 'Living Room', productType: 'Cordless Faux Wood Blinds',
      options, price: '$253.07', quantity: 1,
    }));
    expect(html).toContain('/faux-wood.webp');
    expect(html).toContain('Wand tilt · left');
    expect(html).not.toContain('data-product-reference=');
    expect(html).toContain('$253.07');
    expect(options).toEqual(before);
  });

  it.each(['Ultimate Cordless Faux Wood Blinds', 'SmartPrivacy Cordless Faux Wood Blinds', 'Contract Cordless Faux Wood Blinds'])('preserves configured control side and valance for %s', name => {
    expect(contractIllustration(name, ['Operating system: Cordless', 'Control side: Right'])?.src).toContain('faux-wood-wand-right.webp');
    expect(valanceIllustration(name, ['Manufacturer: Norman', 'Valance: Contempo'])).toBe('norman-contempo');
  });

  it.each([
    ['Portrait Vertical Honeycomb Shades', 'vertical-honeycomb'],
    ['Soluna Roller Valance Only', 'valance'],
    ['SmartDrape Extra / Replacement Vane Packs', 'vanes'],
    ['Centerpiece Roman Fabric by Yard', 'fabric'],
    ['Polar Motorized Drapery Track', 'track'],
    ['Polar Premium Pro Awning', 'awning'],
  ])('keeps %s distinct from a complete standard shade', (name, family) => {
    expect(contractIllustration(name)).toBeNull();
    expect(render(name)).toContain(`data-official-sketch-family="${family}"`);
  });

  it.each([
    ['Faux Wood Blinds', ['Control Side: Left', 'Chain Location: Right']],
    ['Roller Shades', ['Lift System: Cordless', 'Operating System: Motorized']],
    ['Shutters', ['Shutter Type: Arch']],
    ['Honeycomb Shades', ['Application: Skylight']],
  ] as const)('uses a labeled reference without inventing configuration for %s %j', (name, options) => {
    expect(contractIllustration(name, options)).toBeNull();
    const html = render(name, [...options]);
    expect(html).toContain('data-family-reference="true"');
    expect(html).toContain('Official 805 category sketch');
    expect(html).not.toContain('data-product-reference=');
    expect(html).not.toContain('remote.webp');
    expect(html).not.toContain('data-shutter-assembly=');
  });

  it('requires an official sketch for an unmapped future category instead of inventing artwork', () => {
    const html = render('Custom treatment');
    expect(html).toContain('data-official-sketch-required="true"');
    expect(html).not.toMatch(/<img |<svg /);
    expect(anatomyReferenceArtwork('Custom treatment', [])).toBeNull();
  });

  it('keeps every family reference inside the existing official collection', () => {
    expect(new Set(Object.values(OFFICIAL_CATEGORY_SKETCHES)).size).toBe(Object.keys(OFFICIAL_CATEGORY_SKETCHES).length);
    for (const file of Object.values(OFFICIAL_CATEGORY_SKETCHES)) {
      expect(existsSync(`public/images/contract-illustrations/${file}`), file).toBe(true);
    }
    const component = readFileSync('src/components/quote/ContractProductIllustration.tsx', 'utf8');
    expect(component).not.toContain('ProductReferenceSketch');
    expect(component).not.toContain('/door-french.jpg');
  });
});
