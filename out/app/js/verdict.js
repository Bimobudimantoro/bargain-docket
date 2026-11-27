// The one judgement the site makes: how far a price really falls, and whether the store's
// reference price is worth believing. Pure functions, no DOM, so the terms stay checkable.
//
// Two questions, kept apart on purpose. Depth is the store's own arithmetic. Reference quality
// is a separate call, made only where we can defend it: a refurbished unit priced against a new
// unit, or a was-price so far above the sale price that it reads as an MSRP nobody paid.

const REFURB = /refurb|restored|pre-owned|renewed|open box/i;

export const TONE = {
  strong: { stamp: 'Strong cut', cls: 'strong' },
  routine: { stamp: 'Routine sale', cls: 'routine' },
  thin: { stamp: 'Thin cut', cls: 'thin' },
  inflated: { stamp: 'Inflated reference', cls: 'inflated' },
};

export const pctOff = (sale, was) => Math.round((1 - sale / was) * 100);
export const saving = (sale, was) => Math.round((was - sale) * 100) / 100;

export function assess(deal) {
  const [name, , sale, was] = deal;
  const off = pctOff(sale, was);
  const save = saving(sale, was);
  const multiple = was / sale;

  if (REFURB.test(name)) {
    return { off, save, ...TONE.inflated,
      reason: `Refurbished unit priced against a new-unit list — the ${off}% is not measured against another used price.` };
  }
  if (off >= 60 || multiple >= 2.5) {
    return { off, save, ...TONE.inflated,
      reason: `${off}% off a was-price ${multiple.toFixed(1)}× the sale price reads as an MSRP, not a price shoppers paid.` };
  }
  if (off >= 30) {
    return { off, save, ...TONE.strong,
      reason: `${off}% below the store's own was-price ($${was.toFixed(2)}), read on the store's page today.` };
  }
  if (off >= 15) {
    return { off, save, ...TONE.routine,
      reason: `${off}% off — the size of markdown this kind of item runs most weeks.` };
  }
  return { off, save, ...TONE.thin,
    reason: `${off}% off is a rounding error on a sale; nothing here beats waiting.` };
}

export function rankTone(tone) {
  return { strong: 0, routine: 1, thin: 2, inflated: 3 }[tone.cls] ?? 4;
}

export function checkLabel(iso) {
  const [d, t] = iso.split('T');
  const [, m, day] = d.split('-');
  return `${Number(day)} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(m) - 1]} ${t.slice(0, 5)} UTC`;
}

export function money(n) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
