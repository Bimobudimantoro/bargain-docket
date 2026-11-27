// Harvests candidate deals from public deal feeds whose items name the store, the price
// and a link, so every row can be traced back to a source read during the build.
// Output: one JSON object per line on stdout.
const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const FEEDS = [
  ['dealnews', 'https://www.dealnews.com/?rss=1'],
  ['dealnews', 'https://www.dealnews.com/c16/Electronics/?rss=1'],
  ['dealnews', 'https://www.dealnews.com/c39/Computers/?rss=1'],
  ['dealnews', 'https://www.dealnews.com/c29/Home-and-Garden/?rss=1'],
];

const STORES = [
  'Amazon', 'Walmart', 'Best Buy', 'Target', 'Newegg', 'Dell', 'Lenovo', 'Home Depot',
  'Lowe\'s', 'Adorama', 'B&H', 'Costco', 'Sam\'s Club', 'eBay', 'Micro Center',
  'Woot', 'Staples', 'Office Depot', 'HP', 'Apple', 'Samsung', 'Nike', 'Lululemon',
];

async function get(url) {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: '*/*' } });
  return { status: res.status, text: await res.text() };
}

function decode(s) {
  return s
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&#x20;/g, ' ')
    .replace(/&#x24;/g, '$').replace(/&nbsp;/g, ' ');
}
const strip = (h) => decode(h.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function money(s) {
  const m = s.match(/\$\s?([\d,]+(?:\.\d{2})?)/);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

function parseItems(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, b]) => ({
    title: strip((b.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1]),
    link: decode((b.match(/<link>([\s\S]*?)<\/link>/) || [, ''])[1]).trim(),
    when: (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [, ''])[1].trim(),
    body: strip((b.match(/<description>([\s\S]*?)<\/description>/) || [, ''])[1]),
  }));
}

// DealNews item pages carry schema.org Offer markup with the store's own product URL.
function offerUrl(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const [, raw] of blocks) {
    try {
      const doc = JSON.parse(raw);
      const offers = [].concat(doc.offers || []);
      for (const o of offers) if (o && typeof o.url === 'string' && /^https?:/.test(o.url) && !/dealnews/.test(o.url)) return o.url;
    } catch {}
  }
  return null;
}

function storeOf(text) {
  const hit = STORES.filter((s) => text.includes(s));
  return hit.length ? hit.sort((a, b) => b.length - a.length)[0] : null;
}

const seen = new Set();
for (const [source, feed] of FEEDS) {
  let xml;
  try {
    const r = await get(feed);
    if (r.status !== 200) { console.error(`feed ${feed} -> ${r.status}`); continue; }
    xml = r.text;
  } catch (e) { console.error(`feed ${feed} failed: ${e.message}`); continue; }

  for (const it of parseItems(xml)) {
    if (!it.link || seen.has(it.link)) continue;
    seen.add(it.link);
    const text = `${it.title} ${it.body}`;
    const sale = money(it.title) ?? money(it.body);
    if (!sale) continue;
    const listMatch = it.body.match(/(?:was|list price|from|reg\.?|originally)\s*\$\s?([\d,]+(?:\.\d{2})?)/i);
    const list = listMatch ? Number(listMatch[1].replace(/,/g, '')) : null;
    let url = null;
    try { url = offerUrl((await get(it.link)).text); } catch {}
    console.log(JSON.stringify({
      source: source,
      sourceUrl: it.link,
      when: it.when,
      store: storeOf(text),
      sale, list,
      product: it.title.replace(/\s+for\s+\$[\d,.]+.*$/i, '').trim(),
      url,
      excerpt: it.body.slice(0, 220),
    }));
  }
}
