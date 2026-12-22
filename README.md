# Atelier Sauvage — Website

Website for [Atelier Sauvage](https://ateliersauvageheusy.be/), a vintage furniture and decor shop based in Verviers, Belgium.

## Tech Stack

| Layer | Technology |
|---|---|
| Static site generator | [Jekyll](https://jekyllrb.com/) |
| CSS framework | [Tailwind CSS](https://tailwindcss.com/) |
| Hosting | [Cloudflare Pages](https://pages.cloudflare.com/) |
| Edge functions | Cloudflare Workers (via Pages Functions) |
| Catalog automation | GitHub Actions + Python |
| Image processing | [Pillow](https://python-pillow.org/) |
| Catalog data source | Google Sheets + Google Drive |

## Features

### Product catalog
The catalog is driven by a CSV file (`_database/catalog.csv`) generated from a Google Sheet. A custom Jekyll plugin (`_plugins/catalog_generator.rb`) reads the CSV at build time and renders the catalogue grid, automatically detecting how many photos each item has by checking for indexed image files on disk.

Item numbers are **text, not integers** — around a quarter of them carry letter suffixes (`24b`, `170c`) from a historical grouping convention that is still in use.

Product images are served with `srcset` at three sizes (480, 800, 1400px) in WebP format for optimal performance.

### Image lightbox
Photos open large in [PhotoSwipe](https://photoswipe.com/) 5.4.4 (keyboard, swipe, pinch-to-zoom). The library files are copied into the repo (`assets/js/photoswipe.esm.min.js`, `assets/css/photoswipe.css`; no npm), and `assets/js/lightbox.js` opens it.

- **Every photo that opens large is a link to its large copy** with a `data-lightbox` attribute (`data-lightbox="catalog"` on catalogue cards, `_includes/product-card.html`; plain `data-lightbox` on the homepage interior photos and the event photos, `index.html`, `_includes/event-feature.html`, `evenements.html`). The link is the photo's frame, so the site's focus outline shows around the photo; Tab reaches it, Enter or a click opens the lightbox, and without JavaScript the link opens the photo itself. A hidden text after the photo ("agrandir la photo") tells screen readers what the link does. New photos that should open large get the same markup; the page looks the same with or without the link.
- **Every link also carries its photo's size** (`data-size="1400x1867"`), read from the image file when the site is built: in a template, `data-size="{{ '/assets/img/…' | photo_size }}"` with the path of the large copy (`_plugins/photo_size.rb`, WebP and JPEG); catalogue cards get theirs from `catalog_generator.rb`, with the item's other photos in `data-image-sizes`. PhotoSwipe needs the size before the photo is there: without it, a photo opened before its thumbnail has loaded is drawn out of shape. A file the build cannot read gives a warning in its log and an empty size, and the script falls back on the thumbnail.
- **What opens:** a catalogue card shows all the item's photos (which ones exist comes from `data-image-indices`, set by `_plugins/catalog_generator.rb`); an interior or event photo opens with the other photos of its `.gallery`, in the order they show on screen. The lightbox shows the largest size in the photo's `srcset`, so list the large file there (1400w, or 2000w for the interior photos) even on small thumbnails, and give `sizes` the thumbnail's real width (not a share of the screen when the page has a max width): the page then still loads the small sizes, and the large one only when a photo is opened.
- **Language:** the buttons (close, zoom, previous, next), the error message and the viewer's name come from `lightbox` in `_data/translations.yml`, rendered by `_layouts/default.html` as a JSON block (`#lightbox-i18n`) that `lightbox.js` reads. `lightbox.previous` and `lightbox.next` also label the homepage Instagram carousel.
- **Accessibility:** the viewer is a dialog named in the page's language (`aria-label`, set after `pswp.init()`, since `pswp.element` does not exist before) and marked `aria-modal`; PhotoSwipe keeps the focus inside it, and on close the focus goes back to the photo's link. Its buttons get a white focus outline (the site's dark one would vanish on black).
- **iPhone:** `lightbox.js` holds the page still behind the lightbox (body fixed while open, scroll position put back on close), otherwise iPhone Safari and Firefox show the page in a strip at the bottom. Keep it. With the page held, Safari on iOS 26 picks the colour of the areas behind its bottom bar and around the clock from the page (here the navbar's cream at the top, the page's or the footer's colour at the bottom), so `lightbox.js` also adds two boxes that carry the viewer's colour across its top and bottom on `firstUpdate` (`.pswp__edge`, styles in `assets/css/input.css`, iPhone and iPad browsers only). They paint nothing (`background-clip: text`): painted, they showed as thin black lines in Firefox and Chrome during the fades. In Chrome on iPhone only, the page's background also fades to the viewer's colour and back, because Chrome can leave a band in the page's colour above and under the viewer. And when the opening ends, `updateSize(true)` fits the photo again, because the hold makes the screen shorter while PhotoSwipe is not listening (without it, tall photos are cut off at the bottom). Keep all four, and `bgOpacity: 1` (`docs/decisions.md`, 2026-12-10 and 2026-12-14).

### Item pages and quote requests
Every item has its own page, `/catalogue/<number>/` in the four languages (`_layouts/product.html`, generated by `_plugins/catalog_generator.rb` with `/catalogue.json`, the data the request page and the Function read). Visitors can't buy online: a "Demander un devis" button puts the item in a list kept in the browser ("Ma demande", `assets/js/quote.js`), and `/demande/` (`demande.html`) sends the list, the delivery place and a message to the Pages Function `functions/api/devis.js` (Turnstile, honeypot, a KV record, then two emails through the shop's Resend account: one to the shop, a copy to the visitor with two PDFs; a third to the shop if that copy fails). The checks and the emails are in `quote/core.js`, tested with `node --test quote/*.test.mjs`. The shop prices delivery and answers by email. Settings, legal points and what is still open: [docs/quote-request-brief.md](docs/quote-request-brief.md).

The shop answers each request itself with Gmail's Reply (Reply-To is the visitor); its email lists what the answer must say: delivery price and total, delivery time, known defects, and for a customer in Germany the sentence that accepts the one-year guarantee (`shopEmail` in `quote/core.js`). Until 2026-12-22 it held a pre-written quote and an "Écrire le devis" button; Harold dropped them for simplicity. Invoices are made in Falco, outside the site. The terms (delivery, withdrawal, the 1-year guarantee with the EU notice, complaints) are on `/livraison-retours/` (`_includes/conditions/<lang>.html`) and go out as a PDF with the visitor's automatic copy (`assets/legal/conditions-<lang>.pdf`). After a change to those texts, build, run `node scripts/conditions_pdf.mjs` and commit the PDFs: a unit test fails while they are behind. `/retractation/` is the online withdrawal function (`functions/api/retractation.js`, `quote/withdrawal.js`).

### Catalog automation pipeline
The owner manages the catalog entirely from Google Sheets and Google Drive — no code required on their end. A GitHub Actions workflow (`workflow_dispatch`, triggered from a Google Sheets Apps Script button) runs a Python script that:
1. Reads the sheet for the current list of items
2. Downloads new photos from a shared Drive folder
3. Resizes and converts them to WebP at all three sizes using Pillow
4. Validates that every item has at least one image
5. Cleans up images for items removed from the sheet
6. Commits the updated CSV and images directly to the repo, then publishes the site

Before writing the CSV, `scripts/validate.py` normalises the sheet data and reports on it: cosmetic problems (stray whitespace, currency symbols, accent and case variations) are cleaned silently, genuinely ambiguous rows are quarantined without failing the run, and suspicious-but-legal changes are flagged. Prices are never guessed at. Findings are written in French into `scripts/.last_run.json`, which the client reads from a Google Sheets popup.

The result of each run is written to `scripts/.last_run.json` and committed, so the shop owner can check the status of the last update from a second Apps Script button without leaving Google Sheets.

### Deployment
The site is built and published by GitHub Actions (`.github/workflows/deploy.yml`), which runs `jekyll build` and then `wrangler pages deploy`. Cloudflare's own Git integration is deliberately disconnected, so CI is the sole publisher and a failed publish is a visibly failed workflow run rather than a silently stale site. See [docs/decisions.md](docs/decisions.md) for why.

When a branch is deleted, `.github/workflows/delete-branch-previews.yml` deletes its Cloudflare preview deployments (never production, `main` protected), so old copies of the site do not stay online at `<branch>.atelier-sauvage.pages.dev`.

### Instagram integration
The homepage displays the shop's latest Instagram post, fetched at request time via a Cloudflare Pages Function (`functions/instagram.js`). The function reads the access token from Cloudflare KV storage and proxies the Instagram Graph API, keeping the token server-side. Responses are cached at the edge for 15 minutes.

That token is kept alive by a scheduled Cloudflare Worker, recorded in [`workers/atelier-refresher/`](workers/atelier-refresher/). It is deployed by hand, not by CI — see that directory's README before touching it.

### Review short link (`/avis`)
`https://ateliersauvageheusy.be/avis` redirects (302) to the shop's Google review form. It is the link inside the QR code (and NFC sticker) of the review poster in the shop, so the target can change without reprinting. It is a Pages Function (`functions/avis.js`), not a page, so it never goes through Jekyll or the language plugin.

### Responsive design
Fully responsive layout built with Tailwind CSS. The navbar collapses to a burger menu on mobile. The catalog grid adapts from 1 to 3 columns depending on screen size.

## Documentation

- [docs/decisions.md](docs/decisions.md) — why the project is shaped the way it is, and the traps that cost time to find. **Worth reading before changing the build, the deploy pipeline or the catalogue automation.**
- [docs/quote-request-brief.md](docs/quote-request-brief.md) — quote requests: decisions, build, Pages settings, legal checklists, open steps.
- [docs/ecommerce-brief.md](docs/ecommerce-brief.md) — the brief for turning the catalogue into a shop (parked; quote requests come first).
- [workers/atelier-refresher/README.md](workers/atelier-refresher/README.md) — the Instagram token refresher.

New decisions and hard-won findings go in `docs/decisions.md`, newest first.

## Working on this repo

```bash
bundle exec jekyll build                                   # build to _site/
npm run build:css                                          # after adding Tailwind classes
python3 -m unittest discover -s scripts -p 'test_*.py'     # catalogue validation tests
```

Anything added as a new top-level directory must go in the `exclude` list in `_config.yml`, or Jekyll will publish it on the live site.

wrangler from the Mac (the Worker, KV, a branch deploy) has no login of its own: it gets its Cloudflare token from the client folder's `.envrc` (outside this repo), so run it as `direnv exec . npx wrangler …`. "Not authenticated" means the command skipped direnv; `wrangler login` is never the fix.
