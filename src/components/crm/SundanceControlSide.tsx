import type { SalesQuoteDesign } from '@mts/types/quote';
import { sketchHasManualSide } from '@/lib/quote/sketch-controls';
import { MobileQuoteField } from './MobileQuoteField';
import { QuoteChoiceButtons } from './QuoteChoiceButtons';

export function SundanceControlSide({ options, control, onUpdateFields }: {
  options: Record<string, unknown>;
  control: unknown;
  onUpdateFields: (fields: Partial<SalesQuoteDesign>) => void;
}) {
  if (!sketchHasManualSide(String(control ?? ''))) return null;
  return <MobileQuoteField field="control_side">
    <div className="block text-sm">Control side
      <QuoteChoiceButtons aria-label="Control side" value={String(options.control_side ?? options.chain_location ?? '')}
        onChange={value => onUpdateFields({ options_json: { ...options, control_side: value || null,
          ...(options.chain_location ? {chain_location:value || null} : {}) } })}>
        <option value="">Select side</option><option>Left</option><option>Right</option>
      </QuoteChoiceButtons>
    </div>
  </MobileQuoteField>;
}
