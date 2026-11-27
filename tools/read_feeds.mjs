// Reads the fetched feeds and reports what a candidate deal row can carry:
// store, price, a direct store link, and a publication date.
import { readFileSync } from 'node:fs';

const files = { techbargains: 'tb.xml', slickdeals: 'sd.xml', dealnews: 'dn.xml' };
const hosts = {};
let items = 0, withPrice = 0, withLink = 0;
const rows = [];

for (const [source, file] of Object.entries(files)) {
  const xml = readFileSync(file, 'utf8');
  for (const [, b] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    items++;
    const title = (b.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [, ''])[1].trim();
    const link = (b.match(/<link>([\s\S]*?)<\/link>/) || [, ''])[1].trim().replace(/&amp;/g, '&');
    const date = (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [, ''])[1].trim();
    const desc = (b.match(/<description>([\s\S]*?)<\/description>/) || [, ''])[1]
      .replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const price = (title.match(/\$([\d,]+(?:\.\d{2})?)/) || desc.match(/\$([\d,]+(?:\.\d{2})?)/) || [])[1];
    let host = '';
    try { host = new URL(link).hostname.replace(/^www\./, ''); } catch {}
    hosts[host] = (hosts[host] || 0) + 1;
    if (price) withPrice++;
    if (host && !/slickdeals|dealnews|techbargains/.test(host)) withLink++;
    rows.push({ source, title, link, date, price: price ? Number(price.replace(/,/g, '')) : null, desc: desc.slice(0, 160) });
  }
}

console.log('items', items, 'withPrice', withPrice, 'directStoreLink', withLink);
console.log('hosts', JSON.stringify(Object.entries(hosts).sort((a, b) => b[1] - a[1])));
console.log('--- first 6 rows ---');
for (const r of rows.slice(0, 6)) console.log(JSON.stringify(r));
