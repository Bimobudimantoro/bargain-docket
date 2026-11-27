// Probe a retailer's deal page as plain markdown (fetched through a reader) and report
// whether it exposes product links together with a sale price and a "was"/list price.
import { readFileSync } from 'node:fs';

const file = process.argv[2];
const host = process.argv[3];
const md = readFileSync(file, 'utf8');

const links = [...md.matchAll(/\[([^\]\n]{8,120}?)\]\((https?:\/\/[^)\s]+)\)/g)]
  .map(([, text, url]) => ({ text: text.replace(/\s+/g, ' ').trim(), url }))
  .filter((l) => l.url.includes(host) && /\/\d{5,}/.test(l.url));

const withWas = links.filter((l) => /was\s*\$|list price/i.test(l.text));
const withPrice = links.filter((l) => /\$\s?\d/.test(l.text));

console.log(host, 'markdown', md.length, 'productLinks', links.length, 'withPrice', withPrice.length, 'withWas', withWas.length);
for (const l of withWas.slice(0, 3)) console.log(' -', l.text.slice(0, 100), '|', l.url.slice(0, 90));
if (!withWas.length) for (const l of withPrice.slice(0, 3)) console.log(' *', l.text.slice(0, 100), '|', l.url.slice(0, 90));
const own = md.match(/Now\s*\$[\d,.]+[^\n]{0,40}/g) || [];
console.log('nowPricePhrases', own.length, own.slice(0, 2).join(' || '));
