// Amazon deals: takes product ids named in today's TechBargains feed, opens each product page,
// and keeps only the ones where the page itself shows the sale price and a higher "List Price".
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const LIMIT = Number(process.env.LIMIT || 30);

const feed = readFileSync('tb.xml', 'utf8');
const items = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, b]) => {
  const title = ((b.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [, ''])[1] || '').trim();
  const link = ((b.match(/<link>([\s\S]*?)<\/link>/) || [, ''])[1] || '').trim().replace(/&amp;/g, '&');
  const date = ((b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [, ''])[1] || '').trim();
  const price = Number(((title.match(/\$([\d,]+(?:\.\d{2})?)/) || [])[1] || '').replace(/,/g, '')) || null;
  const asin = (link.match(/\/product\/([A-Z0-9]{10})/) || link.match(/\/dp\/([A-Z0-9]{10})/) || [])[1];
  return { title, asin, price, date };
}).filter((i) => i.asin && i.price);

const previous = (() => { try { return JSON.parse(readFileSync('deals_amazon.json', 'utf8')); } catch { return []; } })();
const out = [...previous];
const seen = new Set(previous.map((r) => (r.url.split('/dp/')[1] || '').slice(0, 10)));
const picked = [];
for (const it of items) {
  if (seen.has(it.asin)) continue;
  seen.add(it.asin);
  picked.push(it);
  if (picked.length >= LIMIT) break;
}

for (const it of picked) {
  await new Promise((r) => setTimeout(r, 2500));
  let md;
  try {
    const res = await fetch(`https://r.jina.ai/https://www.amazon.com/dp/${it.asin}`, { headers: { 'user-agent': UA } });
    md = await res.text();
  } catch { continue; }
  const list = md.match(/List Price:\s*\$([\d,]+(?:\.\d{2})?)/);
  const hasSale = md.includes(`$${it.price.toFixed(2)}`);
  const title = (md.match(/^Title:\s*(.+)$/m) || [, ''])[1].replace(/\s*:\s*Electronics\s*$/, '').slice(0, 180);
  if (!list || !hasSale) { console.error('skip', it.asin, { list: !!list, hasSale }); continue; }
  const was = Number(list[1].replace(/,/g, ''));
  if (!(was > it.price)) { console.error('skip', it.asin, 'list<=sale'); continue; }
  out.push({
    product: title || it.title.replace(/\s*\$[\d,.]+$/, ''),
    store: 'Amazon', sale: it.price, was,
    url: `https://www.amazon.com/dp/${it.asin}`,
    page: 'amazon.com product page',
    category: '',
    checkedAt: new Date().toISOString().slice(0, 16) + 'Z',
    source: 'amazon.com product page + techbargains.com feed',
  });
  console.error('kept', it.asin, it.price, '<', was);
}

writeFileSync('deals_amazon.json', JSON.stringify(out, null, 1));
console.log('amazon kept', out.length, 'of', picked.length);
