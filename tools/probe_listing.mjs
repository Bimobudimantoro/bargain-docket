// Generic listing probe: how many product links on a deal page carry a price, and how many
// also carry a reference ("was", "list", "save") that lets us state a usual price.
import { readFileSync } from 'node:fs';

const file = process.argv[2];
const need = process.argv[3] || '/';
const md = readFileSync(file, 'utf8');
const links = [...md.matchAll(/\[([^\]\n]{8,200}?)\]\((https?:\/\/[^)\s]+)\)/g)]
  .map(([, text, url]) => ({ text: text.replace(/\s+/g, ' ').trim(), url }))
  .filter((l) => l.url.includes(need) && /\$\s?\d/.test(l.text));
const withRef = links.filter((l) => /was\s*\$|list price|save\s*\$|reg\.?\s*\$|typical price/i.test(l.text));
console.log(file, 'bytes', md.length, 'pricedLinks', links.length, 'withReference', withRef.length);
for (const l of withRef.slice(0, 3)) console.log('  -', l.text.slice(0, 120), '|', l.url.slice(0, 80));
