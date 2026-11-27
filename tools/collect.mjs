// Builds the deal dataset from the store pages read today, then reports what it found.
// Every row keeps the product URL it was read from, the store's own sale and reference prices,
// the listing page, and the minute that page was read, so each figure on the site is traceable.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { categoryOf } from './classify.mjs';

const money = (s) => Number(String(s).replace(/[,$]/g, ''));
const CHECKED = process.env.CHECKED_AT || new Date().toISOString().slice(0, 16) + 'Z';

const clean = (name) =>
  name.replace(/^(Black Friday Deal|New, Limited Edition)[,\s]+/i, '').replace(/\s+/g, ' ').replace(/[,\s]+$/, '').trim();

function walmartRows(md, page) {
  const rows = [];
  for (const [, text, url] of md.matchAll(/\[([^\]\n]{10,300}?)\]\((https:\/\/www\.walmart\.com\/ip\/[^)\s]+)\)/g)) {
    const m = text.match(/^(?:Black Friday Deal,\s*)?(.+?)\s+\$([\d,]+(?:\.\d{2})?)\s+Was\s+\$([\d,]+(?:\.\d{2})?)/);
    if (!m) continue;
    const sale = money(m[2]);
    const was = money(m[3]);
    if (!(was > sale) || sale <= 0) continue;
    rows.push({ product: clean(m[1]), store: 'Walmart', sale, was, url: url.split('?')[0], page });
  }
  return rows;
}

function bestBuyRows(md, page) {
  const rows = [];
  for (const hit of md.matchAll(/\[Shop now\]\((https:\/\/www\.bestbuy\.com\/product\/[^)\s]+)\)/g)) {
    const before = md.slice(Math.max(0, hit.index - 700), hit.index);
    let product = null, sale = null, was = null;
    let m = before.match(/Save\s*\$([\d,]+(?:\.\d{2})?)\s+on\s+([^|]{5,180}?),\s*only\s*\$([\d,]+(?:\.\d{2})?)/i);
    if (m) { was = money(m[3]) + money(m[1]); sale = money(m[3]); product = m[2]; }
    if (!product) {
      m = before.match(/Only\s*\$([\d,]+(?:\.\d{2})?)\s*for\s+([^|]{5,180}?),\s*after\s*(\d+)%\s*savings/i);
      if (m) { sale = money(m[1]); was = Math.round((sale / (1 - Number(m[3]) / 100)) * 100) / 100; product = m[2]; }
    }
    if (!product) {
      m = before.match(/Save\s*\$([\d,]+(?:\.\d{2})?)[^|]{0,200}?([A-Z][^|]{4,90}?)\s+just\s*\$([\d,]+(?:\.\d{2})?)/i);
      if (m) { was = money(m[3]) + money(m[1]); sale = money(m[3]); product = m[2]; }
    }
    if (!product || !(was > sale) || sale <= 0) continue;
    rows.push({ product: clean(product.replace(/\*\*/g, '').replace(/™/g, '')), store: 'Best Buy', sale, was, url: hit[1].split('?')[0], page });
  }
  return rows;
}

const listings = [];
for (const f of readdirSync('.')) {
  if (f === 'j_walmart_bf.md') listings.push([f, 'https://www.walmart.com/shop/deals/black-friday', 'walmart']);
  else if (/^j_wm_[\w-]+\.md$/.test(f)) listings.push([f, `https://www.walmart.com/shop/deals/black-friday/${f.slice(5, -3)}`, 'walmart']);
}
listings.push(['j_bestbuy.md', 'https://www.bestbuy.com/site/black-friday/sale-event/pcmcat1690386054856.c', 'bestbuy']);

const seen = new Set();
const rows = [];
for (const [file, page, kind] of listings) {
  let md;
  try { md = readFileSync(file, 'utf8'); } catch { continue; }
  const got = kind === 'walmart' ? walmartRows(md, page) : bestBuyRows(md, page);
  for (const r of got) {
    if (seen.has(r.url)) continue;
    seen.add(r.url);
    rows.push({ ...r, category: categoryOf(r.product), checkedAt: CHECKED });
  }
}

rows.sort((a, b) => (1 - a.sale / a.was) - (1 - b.sale / b.was));
writeFileSync('deals_built.json', JSON.stringify(rows, null, 1));
const by = (k) => rows.reduce((m, r) => ((m[r[k]] = (m[r[k]] || 0) + 1), m), {});
console.log('deals', rows.length, 'stores', JSON.stringify(by('store')), 'categories', JSON.stringify(by('category')));
console.log('checkedAt', CHECKED);
for (const r of rows.slice(0, 8)) console.log(Math.round((1 - r.sale / r.was) * 100) + '%', r.store, r.category, '|', r.product.slice(0, 62), '|', r.sale, '<', r.was);
