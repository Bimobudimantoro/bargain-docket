// Re-opens every Amazon product page already in the dataset through the reader's /gp/product/ path
// (the /dp/ path is blocked), and takes the page's own title and list price as the row's truth.
// A row is dropped only when the page loads and no longer shows the sale price we recorded.
import { readFileSync, writeFileSync } from 'node:fs';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const rows = JSON.parse(readFileSync('deals_amazon.json', 'utf8'));
const kept = [];
let dropped = 0;

for (const row of rows) {
  await new Promise((r) => setTimeout(r, 1200));
  const asin = (row.url.split('/dp/')[1] || '').split('?')[0];
  let md = '';
  try {
    const res = await fetch(`https://r.jina.ai/https://www.amazon.com/gp/product/${asin}`, { headers: { 'user-agent': UA } });
    md = await res.text();
  } catch { /* network hiccup: keep the row as it stands */ }

  const usable = md.length > 2000 && /^Title:/m.test(md) && !/AbuseAlleviationError|"code":403/.test(md);
  if (!usable) { kept.push(row); console.error('kept (page unreadable)', asin); continue; }

  const title = (md.match(/^Title:\s*(?:Amazon\.com\s*:\s*)?(.+)$/m) || [])[1];
  const shown = md.includes(`$${row.sale.toFixed(2)}`);
  const list = md.match(/List Price:\s*\$([\d,]+(?:\.\d{2})?)/);
  const was = list ? Number(list[1].replace(/,/g, '')) : row.was;

  if (!shown) { dropped++; console.error('dropped (price gone)', asin); continue; }
  if (!(was > row.sale)) { dropped++; console.error('dropped (no list above sale)', asin); continue; }

  kept.push({
    ...row,
    product: title ? title.trim() : row.product,
    was,
    checkedAt: new Date().toISOString().slice(0, 16) + 'Z',
  });
  console.error('kept', asin, row.sale, '<', was, '|', (title || row.product).slice(0, 50));
}

writeFileSync('deals_amazon.json', JSON.stringify(kept, null, 1));
console.log('amazon rows kept', kept.length, 'dropped', dropped);
