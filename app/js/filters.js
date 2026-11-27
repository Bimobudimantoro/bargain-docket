// Query state lives in the URL hash so a filtered view can be linked, reloaded and screenshotted
// from the same place: #q=vacuum&cat=Home%20%26%20Kitchen&min=30&sort=discount
import { assess, rankTone } from './verdict.js';

export const DEFAULTS = { q: '', cat: '', store: '', min: '0', sort: 'verdict' };

export function readState(hash = location.hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const state = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    const value = params.get(key);
    if (value !== null) state[key] = value;
  }
  return state;
}

export function stateToHash(state) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(state)) {
    if (value && value !== DEFAULTS[key]) params.set(key, value);
  }
  const hash = params.toString();
  return hash ? `#${hash}` : '';
}

export function isFiltered(state) {
  return Boolean(state.q || state.cat || state.store || state.min !== '0' || state.sort !== 'verdict');
}

const SORTS = {
  verdict: (x, y) => rankTone(x.a) - rankTone(y.a) || y.a.save - x.a.save || y.a.off - x.a.off,
  discount: (x, y) => y.a.off - x.a.off || y.a.save - x.a.save,
  saving: (x, y) => y.a.save - x.a.save || y.a.off - x.a.off,
  price: (x, y) => x.deal[2] - y.deal[2],
  recent: (x, y) => y.deal[6].localeCompare(x.deal[6]) || y.a.off - x.a.off,
};

// Matching is deliberately literal: every word typed has to appear in the product, store or
// category, so a search for "55 tv" narrows instead of wandering.
export function applyFilters(deals, state) {
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  const min = Number(state.min) || 0;
  const rows = [];
  for (const deal of deals) {
    const [name, store, sale, was, , category] = deal;
    if (state.cat && category !== state.cat) continue;
    if (state.store && store !== state.store) continue;
    const a = assess(deal);
    if (a.off < min) continue;
    if (words.length) {
      const hay = `${name} ${store} ${category}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) continue;
    }
    rows.push({ deal, a });
  }
  return rows.sort(SORTS[state.sort] || SORTS.verdict);
}

export function facets(deals) {
  const categories = [...new Set(deals.map((d) => d[5]))].sort();
  const stores = [...new Set(deals.map((d) => d[1]))].sort();
  return { categories, stores };
}
