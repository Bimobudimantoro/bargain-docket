// One card, one deal, and the sheet that shows the evidence behind it. Both build plain DOM:
// the page holds no HTML strings, so a product name can never become markup.
import { money, checkLabel } from './verdict.js';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function card(deal, a, index) {
  const [name, store, sale, was, , category, checked] = deal;

  const item = el('li');
  const button = el('button', 'card');
  button.type = 'button';
  button.dataset.index = String(index);
  button.dataset.verdict = a.cls;
  button.setAttribute('aria-label', `${name} at ${store}: ${money(sale)}, ${a.off}% off. ${a.stamp}.`);

  const top = el('div', 'card-top');
  top.append(el('span', 'cat', category), el('span', 'store', store));

  const title = el('h2', null, name);

  const price = el('div', 'price');
  price.append(el('span', 'sale', money(sale)));
  const ref = el('span', 'was');
  const strike = el('s');
  strike.textContent = money(was);
  ref.append('was ', strike);
  price.append(ref);
  const pct = el('span', `pct ${a.off >= 30 ? 'low' : a.off >= 15 ? 'mid' : 'high'}`, `−${a.off}%`);
  price.append(pct);

  const save = el('div', 'save');
  save.append('Save ', el('b', null, money(a.save)), ' against the store’s was-price');

  const verdict = el('div', 'verdict');
  verdict.append(el('span', 'stamp', a.stamp), el('p', null, a.reason));

  const foot = el('div', 'card-foot');
  foot.append(el('span', null, `Checked ${checkLabel(checked)}`), el('span', 'link', 'Evidence →'));

  button.append(top, title, price, save, verdict, foot);
  item.append(button);
  return item;
}

export function fillSheet(sheet, deal, a) {
  const [name, store, sale, was, url, category, checked, listing] = deal;
  sheet.querySelector('#sheet-store').textContent = `${store} · ${category}`;
  sheet.querySelector('#sheet-cat').textContent = `Checked ${checkLabel(checked)}`;
  sheet.querySelector('#sheet-title').textContent = name;

  const big = sheet.querySelector('#sheet-price');
  big.replaceChildren(el('span', 'sale', money(sale)));
  const ref = el('span', 'was');
  const strike = el('s');
  strike.textContent = money(was);
  ref.append('was ', strike);
  big.append(ref, el('span', `pct ${a.off >= 30 ? 'low' : a.off >= 15 ? 'mid' : 'high'}`, `−${a.off}%`));

  const verdict = sheet.querySelector('#sheet-verdict');
  verdict.replaceChildren();
  const block = el('div', 'verdict');
  block.append(el('span', 'stamp', a.stamp), el('p', null, a.reason));
  verdict.append(block);

  const facts = sheet.querySelector('#sheet-facts');
  facts.replaceChildren();
  for (const [label, value] of [
    ['Sale price', money(sale)],
    ['Store was-price', money(was)],
    ['Discount', `${a.off}%`],
    ['You save', money(a.save)],
    ['Price checked', checkLabel(checked)],
    ['Read from', listing],
  ]) {
    facts.append(el('dt', null, label), el('dd', null, value));
  }

  sheet.querySelector('#sheet-proof').textContent =
    `Sale price, was-price and the discount are the store's own figures, read on ${listing} at ${checkLabel(checked)}. ` +
    `The verdict is our rule, stated on every card: 30% and up is strong, 15–30% routine, under 15% thin, and any ` +
    `refurbished unit or 70%+ cut is treated as an inflated reference. We did not have price history, and we say so.`;

  sheet.querySelector('#sheet-link').href = url;
  sheet.querySelector('#sheet-link').textContent = `Open at ${store}`;
}
