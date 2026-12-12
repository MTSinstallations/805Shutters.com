import { shutterIllustrationGeometry } from '@/lib/quote/shutter-illustration-geometry';
import { catalogSketchProduct } from '@/lib/quote/contract-product-family';
import type { SalesQuoteDesign } from '@mts/types/quote';
import { getQuoteDesignDetails } from '@mts/lib/quoteDesignDetails';
import { ContractProductIllustration } from '@/components/quote/ContractProductIllustration';
import { sketchControlFields, sketchSideFields } from '@/lib/quote/sketch-controls';

/** Derive each preview directly from the active design, including unsaved edits. */
export function QuoteSelectionSketch({ design, productType, width, height }: { width?:number|null; height?:number|null; design?: SalesQuoteDesign; productType: string }) {
  const product = catalogSketchProduct(design?.product_type || productType, design?.options_json?.catalog_product_id);
  if (!product) return null;
  const details = design ? getQuoteDesignDetails(design) : [];
  const options = details.map(row => row.label + ": " + row.value);
  const fields = [...sketchControlFields, ...sketchSideFields, 'motor position', 'motor type', 'fold style',
    'tilt type', 'panel config', 'stack option', 'draw direction', 'sundance cellular stack', 'sundance vertical draw',
    'stock vertical draw side', 'sundance shade stack', 'operating chain', 'sundance shade chain', 'sundance shade roll'];
  const selections = Array.from(new Set(details.flatMap(row => {
    const label = row.label.trim().toLowerCase();
    if (!fields.includes(label)) return [];
    if (sketchSideFields.includes(label)) return ['Control on ' + row.value.toLowerCase()];
    if (/stack|draw/.test(label)) return [row.label.replace(/^Sundance /, '') + ' · ' + row.value];
    return [row.value];
  })));
  return <section aria-label="Selected product sketch" className="flex flex-wrap items-center gap-4 rounded-xl border border-stone-200 bg-white p-3">
    <ContractProductIllustration productType={product} options={options} illustrationGeometry={shutterIllustrationGeometry(width,height,options)} />
    <div className="min-w-0 flex-1 basis-32 text-sm">
      <h4 className="font-semibold">{product}</h4>
      <p aria-live="polite" className="mt-1 text-stone-600">{selections.join(' · ')}</p>
      {details.length > 0 && <details className="mt-2">
        <summary className="cursor-pointer font-medium">View selected details</summary>
        <dl className="mt-2 space-y-1 break-words">
          {details.map(({label,value}, index) => <div key={index}>
            <dt className="inline font-medium">{label}</dt>{' '}
            <dd className="inline text-stone-600">{value}</dd>
          </div>)}
        </dl>
      </details>}
    </div>
  </section>;
}
