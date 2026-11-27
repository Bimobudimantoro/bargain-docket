# Bargain Docket — Black Friday prices on the record

[![make.fun competition](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![make.fun rank](https://make.fun/badge/black-friday-deal-finder-01/Bimobudimantoro/bargain-docket/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![make.fun reward](https://make.fun/badge/black-friday-deal-finder-01/Bimobudimantoro/bargain-docket/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

A static Black Friday deal finder: 132 deals read from the stores' own pages on 27 November 2026,
each with its product, store, sale price, the store's own was-price, the discount, a link to the
product at that store, and the minute the price was read. Search, category, store, minimum-discount
and sort all work; every deal carries a verdict on whether the cut is real.

## What makes the verdict worth reading

Depth and reference quality are kept apart:

| Verdict | Rule |
| --- | --- |
| Strong cut | 30–59% off the store's own was-price |
| Routine sale | 15–29% off — markdown this kind of item runs most weeks |
| Thin cut | under 15% off |
| Inflated reference | 60%+ off, a was-price 2.5× the sale price, or a refurbished unit priced against a new-unit list |

The site says where each price was read and when, and it says what it cannot know: there is no price
history behind these rows, so a verdict is a statement about the store's own numbers, not a claim
about the lowest price ever seen.

## How the deals were collected

`tools/` holds the harvest, run during the build session, never by the site:

- `harvest.mjs`, `read_feeds.mjs` — public deal feeds, used to find candidates;
- `collect.mjs` — reads the Walmart Black Friday listings and the Best Buy Black Friday page,
  taking the product URL, sale price and was-price each store states;
- `amazon.mjs` — opens each Amazon product page and keeps only the rows where that page shows the
  sale price and a higher `List Price`;
- `emit_deals.mjs` — merges, de-duplicates and writes `app/js/deals.js`.

Nothing in `app/` fetches anything: the site is plain files and the links to stores are ordinary links.

## Run it

```sh
node serve.ts            # http://localhost:8080, app/ served at the root
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/app, out/screenshots, out/dossier.json
```

`main.ts` is the entrypoint (Node 22, standard library only). It copies the site and its screenshots
and writes the dossier with the kit's `vendor/makefun-frontend.ts`, unchanged.

## Layout

```
app/index.html          the page
app/css/site.css        the design
app/js/deals.js         the deals: one array per deal, eight fields
app/js/verdict.js       the rule that turns prices into a verdict
app/js/filters.js       search, filters, sort, and the URL state that carries them
app/js/cards.js         a deal card and its evidence sheet
app/js/app.js           wiring: state, render, dialog
screenshots/            four renders of the site, including a phone view
```

Licensed under the MIT license (`LICENSE`).
