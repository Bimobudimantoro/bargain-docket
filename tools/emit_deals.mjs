// Merges what the stores showed into the site's own data file. The output is deliberately plain:
// one array per deal, eight fields, no keys to repeat, so the first load stays small.
import { readFileSync, writeFileSync } from 'node:fs';
import { categoryOf } from './classify.mjs';

const read = (file) => {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return []; }
};

const label = (row) =>
  (row.page || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\?.*$/, '');

// Feed titles arrive HTML-escaped; decode once so a quote stays a quote.
const decodeEntities = (name) =>
  name
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');

// Amazon titles run on into badges and breadcrumbs; keep the product, drop the rest.
const amazonTitle = (name) =>
  name
    .replace(/^Amazon\.com\s*:\s*/i, '')
    .split(/\s\|\s/)[0]
    .split(' - ')[0]
    .replace(/\s+:\s+[A-Z][A-Za-z &]{0,24}$/, '')
    .replace(/\s+/g, ' ')
    .trim();

const rows = [...read('deals_built.json'), ...read('deals_amazon.json')];
const seen = new Set();
const deals = [];

for (const row of rows) {
  const url = (row.url || '').split('?')[0];
  const fingerprint = row.product.toLowerCase().replace(/[^a-z0-9]/g, '') + row.store + row.sale;
  if (!url || seen.has(fingerprint)) continue;
  if (!(row.was > row.sale) || row.sale <= 0) continue;
  seen.add(fingerprint);
  const name = decodeEntities(row.store === 'Amazon' ? amazonTitle(row.product) : row.product.replace(/^"|"$/g, '').trim());
  // A page that only gave us "Amazon.com" cannot name a product: leave it out rather than list it blind.
  if (name.length < 12 || /^amazon\.com$/i.test(name)) continue;
  deals.push([
    name,
    row.store,
    Math.round(row.sale * 100) / 100,
    Math.round(row.was * 100) / 100,
    url,
    row.category || categoryOf(row.product),
    row.checkedAt,
    label(row),
  ]);
}

deals.sort((a, b) => (1 - b[2] / b[3]) - (1 - a[2] / a[3]));

const body = deals
  .map((d) => `  [${JSON.stringify(d[0])}, ${JSON.stringify(d[1])}, ${d[2]}, ${d[3]}, ${JSON.stringify(d[4])}, ${JSON.stringify(d[5])}, ${JSON.stringify(d[6])}, ${JSON.stringify(d[7])}],`)
  .join('\n');

writeFileSync(
  process.argv[2] || '../repo/app/js/deals.js',
  `// Every row was read from the store's own page on 27 November 2026.\n` +
  `// [product, store, sale price, store was-price, product URL, category, price checked (UTC), page read]\n` +
  `export const deals = [\n${body}\n];\n`,
);

const by = (k) => deals.reduce((m, d) => ((m[d[k]] = (m[d[k]] || 0) + 1), m), {});
console.log('deals written', deals.length, 'stores', JSON.stringify(by(1)), 'categories', JSON.stringify(by(5)));
