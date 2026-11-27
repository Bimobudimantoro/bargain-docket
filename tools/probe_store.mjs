// Probe: can a retailer page give us product name, sale price, list price and URL from its
// own embedded state? Prints one sample record per page so the harvest can be designed around it.
import { readFileSync } from 'node:fs';

const file = process.argv[2];
const html = readFileSync(file, 'utf8');

function nextData(h) {
  const at = h.indexOf('__NEXT_DATA__');
  if (at < 0) return null;
  const start = h.indexOf('>', at) + 1;
  const end = h.indexOf('</script>', start);
  try { return JSON.parse(h.slice(start, end)); } catch { return null; }
}

const doc = nextData(html);
console.log('file', file, 'bytes', html.length, 'nextData', !!doc);

if (doc) {
  let found = 0;
  const walk = (o, path = '', depth = 0) => {
    if (found >= 3 || depth > 10 || !o) return;
    if (Array.isArray(o)) return o.slice(0, 400).forEach((v, i) => walk(v, `${path}[${i}]`, depth + 1));
    if (typeof o !== 'object') return;
    const name = o.name || o.productName || o.title;
    const price = o.price ?? o.currentPrice ?? o.salePrice ?? o.priceInfo?.currentPrice?.price;
    if (name && price) {
      found++;
      console.log(JSON.stringify({
        path,
        name: String(name).slice(0, 90),
        price,
        was: o.wasPrice ?? o.listPrice ?? o.msrp ?? o.priceInfo?.wasPrice ?? o.priceInfo?.listPrice ?? null,
        url: o.url || o.canonicalUrl || o.productUrl || null,
        keys: Object.keys(o).slice(0, 16),
      }));
    }
    for (const k of Object.keys(o).slice(0, 30)) walk(o[k], `${path}.${k}`, depth + 1);
  };
  walk(doc);
  console.log('records', found);
}
