/** Run with tsx scripts/audit-quote-sketch-options.ts <output.csv>. */
import { writeFileSync } from 'node:fs';
import { anatomyProductIndex, anatomyPreviewProduct } from '../src/lib/quote/contract-anatomy-catalog';
import { optionRenderStudy } from '../src/lib/quote/anatomy-render-studies';

const destination = process.argv[2];
if (!destination) throw new Error('Provide the destination CSV path.');
const rows = [['Product', 'ID', 'Field', 'Choice', 'Coverage', 'Source']];
for (const summary of anatomyProductIndex()) {
  const product = anatomyPreviewProduct(summary.id)!;
  if (!product.groups.length) rows.push([product.name, product.id, '', '', 'no catalog choices', 'Product index']);
  for (const group of product.groups) {
    for (const choice of group.choices) {
      const study = optionRenderStudy(product, group, choice);
      rows.push([product.name, product.id, group.label, choice.label, study.coverage, study.source]);
    }
  }
}
const csv = rows.map(row => row.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(',')).join('\n');
writeFileSync(destination, csv + '\n');
