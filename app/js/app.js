// Wiring: state in the URL, one render pass, and the evidence sheet. The whole site is this
// file plus four modules and the deal data — no framework, no fetch, no build step.
import { deals } from './deals.js';
import { assess, money } from './verdict.js';
import { readState, stateToHash, applyFilters, facets, isFiltered } from './filters.js';
import { card, fillSheet } from './cards.js';

const grid = document.getElementById('grid');
const count = document.getElementById('count');
const note = document.getElementById('count-note');
const tally = document.getElementById('tally');
const reality = document.getElementById('reality');
const mix = document.getElementById('mix');
const chipsBox = document.getElementById('categories');
const storeSelect = document.getElementById('store');
const search = document.getElementById('q');
const discount = document.getElementById('discount');
const sort = document.getElementById('sort');
const reset = document.getElementById('reset');
const sheet = document.getElementById('sheet');

const { categories, stores } = facets(deals);
const all = deals.map((deal) => ({ deal, a: assess(deal) }));

function buildChips() {
  const count = (category) => (category ? deals.filter((d) => d[5] === category).length : deals.length);
  for (const name of ['All categories', ...categories]) {
    const category = name === 'All categories' ? '' : name;
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.dataset.cat = category;
    chip.textContent = category ? `${name} ${count(category)}` : `All ${count('')}`;
    chipsBox.append(chip);
  }
  for (const store of stores) {
    const option = document.createElement('option');
    option.value = store;
    option.textContent = store;
    storeSelect.append(option);
  }
}

function renderTally() {
  const strong = all.filter((r) => r.a.cls === 'strong');
  const saved = strong.reduce((sum, r) => sum + r.a.save, 0);
  const blocks = [
    [`${deals.length}`, 'deals on the docket'],
    [`${stores.length}`, stores.length === 1 ? 'store read today' : 'stores read today'],
    [`${strong.length}`, 'cuts of 30% or more'],
    [`${money(saved)}`, 'saved on those cuts'],
  ];
  tally.replaceChildren();
  for (const [value, label] of blocks) {
    const cell = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = value;
    const span = document.createElement('span');
    span.textContent = label;
    cell.append(b, span);
    tally.append(cell);
  }
}

function renderReality(rows) {
  const thin = rows.filter((r) => r.a.cls === 'thin').length;
  const inflated = rows.filter((r) => r.a.cls === 'inflated').length;
  const strong = rows.filter((r) => r.a.cls === 'strong').length;
  const top = rows[0];
  if (!rows.length) {
    reality.hidden = true;
    return;
  }
  reality.hidden = false;
  const heading = document.createElement('h2');
  heading.textContent = `Reality check on these ${rows.length}`;
  const list = document.createElement('ul');
  const lines = [
    `${strong} clear 30% off the store's own was-price.`,
    `${thin} ${thin === 1 ? 'is' : 'are'} under 15% — a sale, not a deal.`,
  ];
  if (inflated) lines.push(`${inflated} lean${inflated === 1 ? 's' : ''} on a refurbished or MSRP-sized reference price we would not trust.`);
  if (top) lines.push(`The deepest cut in view is ${top.a.off}% at ${top.deal[1]} (${money(top.deal[2])}).`);
  for (const line of lines) {
    const li = document.createElement('li');
    li.textContent = line;
    list.append(li);
  }
  reality.replaceChildren(heading, list);
}

let visible = [];

function render() {
  const state = readState();
  search.value = state.q;
  storeSelect.value = state.store;
  discount.value = state.min;
  sort.value = state.sort;
  for (const chip of chipsBox.children) chip.setAttribute('aria-pressed', String(chip.dataset.cat === state.cat));

  visible = applyFilters(deals, state);
  grid.replaceChildren(...visible.map(({ deal, a }) => card(deal, a, deals.indexOf(deal))));

  count.textContent = `${visible.length} of ${deals.length} deals`;
  const parts = [];
  if (state.cat) parts.push(state.cat);
  if (state.store) parts.push(state.store);
  if (state.min !== '0') parts.push(`${state.min}%+ off`);
  if (state.q) parts.push(`matching “${state.q}”`);
  note.textContent = parts.length ? `— ${parts.join(' · ')}` : '— every row checked today';
  const tallyOf = (cls) => visible.filter((r) => r.a.cls === cls).length;
  mix.textContent = [
    [tallyOf('strong'), 'strong', 'strong'],
    [tallyOf('inflated'), 'inflated ref', 'inflated refs'],
    [tallyOf('routine'), 'routine', 'routine'],
    [tallyOf('thin'), 'thin', 'thin'],
  ]
    .filter(([n]) => n > 0)
    .map(([n, one, many]) => n + ' ' + (n === 1 ? one : many))
    .join(' · ');
  reset.hidden = !isFiltered(state);
  renderReality(visible);
}

function commit(patch) {
  const state = { ...readState(), ...patch };
  const hash = stateToHash(state);
  if (hash) history.replaceState(null, '', hash);
  else history.replaceState(null, '', location.pathname + location.search);
  render();
}

buildChips();
renderTally();
render();

search.addEventListener('input', () => commit({ q: search.value.trim() }));
storeSelect.addEventListener('change', () => commit({ store: storeSelect.value }));
discount.addEventListener('change', () => commit({ min: discount.value }));
sort.addEventListener('change', () => commit({ sort: sort.value }));
chipsBox.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (chip) commit({ cat: chip.dataset.cat });
});
reset.addEventListener('click', () => commit({ q: '', cat: '', store: '', min: '0', sort: 'verdict' }));
window.addEventListener('hashchange', render);

grid.addEventListener('click', (event) => {
  const hit = event.target.closest('.card');
  if (!hit) return;
  const deal = deals[Number(hit.dataset.index)];
  fillSheet(sheet, deal, assess(deal));
  sheet.showModal();
});

// A deal can be linked directly — #deal=12 opens its evidence sheet on load, which is also how
// the screenshot of the sheet was taken.
const linked = new URLSearchParams(location.hash.slice(1)).get('deal');
if (linked !== null && deals[Number(linked)]) {
  fillSheet(sheet, deals[Number(linked)], assess(deals[Number(linked)]));
  sheet.showModal();
}

sheet.querySelector('#sheet-close').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (event) => {
  if (event.target === sheet) sheet.close();
});
