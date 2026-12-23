# Quote requests ("Demander un devis"): brief

**Status (2026-12-18):** phases 1 to 3 built on branch `devis` (previews only, not merged): the
request list and form, the legal pages with the withdrawal function, and the quote written for the shop in
its request email (a separate quote tool was built, then removed on 2026-12-18).
Open: the launch steps and the checks before launch (section 7). The full shop (`ecommerce-brief.md`, branch `ecommerce`)
stays parked as the later step.

**Why.** Harold, 2026-12-15: a full e-commerce with integrated shipping is too complicated for
now (maybe in a few months or a year). Shipping is not always feasible, so the shop works case by
case: the visitor picks one or more items and says where they live, the shop works out whether
delivery is doable and what it costs, and the exchange goes on by email.

Research of 2026-12-15 by four agents (e-commerce branch reuse; quote UX and furniture shipping;
Belgian/EU law; form, email and payment tools), key points checked by hand. Sources in section 9.

## Harold's decisions (2026-12-15)

| # | Question | Decision |
|---|---|---|
| 1 | List or one item per request | **A list** ("Ma demande"), several items per request |
| 2 | How the emails go out | **Resend**, an account the shop (Harold's mum) creates |
| 3 | Promises | **Delivery is never promised** (Harold, 2026-12-18): each request is looked at case by case, and when it can't be done a solution is looked for by email; every text says so. Reply **within 5 working days**; no quote validity or hold promised; **no deposit** |
| 4 | Guarantee on second-hand pieces: 1 or 2 years | **1 year** (Harold, 2026-12-18; before: 2 years), the shortest the law allows for second-hand goods, said before every sale; 2 years for new pieces and for customers who live in France; known defects listed in the quote and accepted on a separate line (section 4) |
| 5 | Countries | **BE, NL, DE, FR, LU** only |
| 6 | Per-item pages | **Now** (built) |
| 7 | Languages of the quote replies | **All four** (FR, EN, NL, DE) |
| - | Channel | **Email only**: no WhatsApp choice nor link on the request page (the footer already has WhatsApp) |
| - | Pickup option in the form | **None**: the request is about delivery |
| - | "Réservé" status | **None**: items stay on sale for everyone until a sale is concluded; the shop sorts out who gets a piece |
| - | Pricing delivery | **The shop does it**, case by case (sizes, weight, fragile pieces); no shipping toolbox |
| - | Payment | **Bank transfer** on the invoice made in Falco (2026-12-18; before: a QR code of our own), within 7 days of the invoice; unpaid by then, the shop may cancel the sale and sell the piece again (Harold, 2026-12-21); other ways later |
| - | The quote | **By email, written by the shop**, no quote tool; the legal texts travel as a PDF with the automatic copy (2026-12-18) |

---

## 1. What the visitor sees

- **A page per item**, `/catalogue/<number>/` in four languages (`_layouts/product.html`, generated
  by `_plugins/catalog_generator.rb` for every item whose number is plain letters and digits): all the
  photos (they open in the lightbox as one gallery, sizes written at build time), category, number,
  description, price with "TVA comprise", the button, and a line on delivery. Sold items keep their
  page with "Vendu" and a link back to the catalogue. Product JSON-LD with an offer when there is a
  price. The card's description links to the page, and so does a "Voir l'objet" / "View item" / "Bekijk het object" /
  "Objekt ansehen" button above "Demander un devis" on every card (Harold, 2026-12-22: the link alone was not clear
  enough). One above the other, not side by side: on cards 164 to 294 px wide their texts would wrap. "Demander un
  devis" is filled dark (the main action, as on the item page), "Voir l'objet" its outline (Harold, 2026-12-23).
- **A button on every available item** of the catalogue grid, the homepage's latest four and the item
  page: "Demander un devis" / "Request a quote" / "Offerte aanvragen" / "Angebot anfragen"
  (`_includes/quote-button.html`). One click puts the item in "Ma demande" (a list kept in the
  browser, `localStorage` key `as_quote`, at most 20 items) and opens `/demande/`. Once in the list the
  button reads "Dans votre demande" and opens the list. A sold item's card shows it greyed out and disabled, under a
  working "Voir l'objet", so every card has the same two buttons (Harold, 2026-12-23); its page shows no button.
- **A navbar link** "Ma demande" with a counter, shown only when the list is not empty.
- **One line above the catalogue grid**: prices include VAT, delivery on quote to the five countries.
- **`/demande/`** (`demande.html`, `noindex`): the list (photo, description, number, price, remove),
  "+ add other items", and the form:
  1. First name * and last name *, side by side (Harold, 2026-12-22; before: one "Nom et prénom" field). The shop email
     shows them on two lines, "Prénom" and "Nom", so the invoice gets the surname right; greetings use both.
  2. Email *
  3. Delivery country * (the five countries, from `_data/shop.yml` `delivery_countries`)
  4. Postcode * and town *. Street and number * since 2026-12-18 (Harold: the full address is more convenient, and the shop needs it to judge the delivery).
  5. Message (optional), hint: floor, lift, narrow stairs, questions about a piece.
  - Hidden honeypot field and Cloudflare Turnstile, loaded on `/demande/` only.
  - Under the button: reply within 5 working days; "as long as the sale is not concluded, the items
    stay on sale, in the shop and on the site"; a link to the privacy notice. **No consent checkbox**:
    answering a quote request is a pre-contractual step (GDPR art. 6(1)(b)).
- **Items sold since the visitor added them** drop out of the list with a notice, when the page
  loads (from `/catalogue.json`) and when the server refuses them on sending.
- **After sending**: the list empties, a thank-you message, and an email in the visitor's language
  with the items, the delivery place and what happens next.
- Four languages; item descriptions stay in French, as today.

## 2. What the shop receives and does

**The email** to the shop (`QUOTE_TO`), in French, Reply-To = the visitor, so Gmail's Reply answers
them. Subject like `Demande de devis : n° 12, 24b · 6211 AB Maastricht (Pays-Bas)`. Body: first name,
last name, email, delivery place, the visitor's language ("si possible, répondre en ..."), message, each item
with photo, number, description, price and link, the items' total "(sans la livraison)", a reference.

The visitor's copy comes from the same sender with Reply-To = the shop: a reply to it reaches the shop.

Each request is stored in the site's KV (`ATELIER_STORE`, key `devis:<yyyymmdd-hhmmss-xxxxxx>`, kept
365 days) before any email is sent, so nothing is lost if an email fails; the record notes which
emails went out. If the shop's email fails, the visitor sees an error and no copy is sent.

**The shop's steps:**
1. Is the piece still there? Price the delivery.
2. Answer the request email with Gmail's Reply (it goes to the customer), in their language if possible: delivery
   price and total (or another solution), delivery time, known defects. The request email lists these points. (Until 2026-12-22 a pre-written quote and an "Écrire le
   devis" button did this; Harold dropped them: simpler for his mum to write herself.)
3. The customer replies "yes" with one of the sentences of their automatic copy (accepting the quote and committing to
   pay the total, VI.46 §2; known defects accepted on a line of their own). The shop checks the piece is still there, makes the invoice in Falco and confirms by
   email: that concludes the sale. The customer pays, then delivery.
4. Statut `Vendu` in the Sheet, catalogue update as usual.

## 3. Build (phase 1, done on branch `devis`)

| Piece | Files |
|---|---|
| Item pages and `/catalogue.json` (number, description, category, price, sold; countries) | `_plugins/catalog_generator.rb`, `_layouts/product.html` |
| Button, card link, navbar link and counter | `_includes/quote-button.html`, `_includes/product-card.html`, `_includes/navbar.html` (`nav_solid` front matter for pages without a dark header), `assets/js/navbar.js`, `_includes/icons/clipboard-list.svg` |
| The list and the form's script | `assets/js/quote.js` (loaded on every page by `_layouts/default.html`, with `#quote-config`) |
| `/demande/` | `demande.html`; texts in `_data/translations.yml` (`quote:`, `product:`, `nav.quote`, `catalogue.delivery_line`) |
| The Function | `functions/api/devis.js` (Turnstile, KV, Resend) with the checks and emails in `quote/core.js`, unit tests `quote/core.test.mjs` (`node --test quote/*.test.mjs`) |
| Pixel | `assets/js/cookie-consent.js` (`ViewContent` on item pages) and `quote.js` (`Lead` on a sent request), only after consent |
| Settings | `_config.yml` `turnstile_site_key` (the real widget's since 2026-12-22; scripted tests need Cloudflare's test keys, see its comment), `_data/shop.yml` `delivery_countries` |

Names, prices and sold status in the emails come from `/catalogue.json` (read by the Function
through `env.ASSETS`), never from the request.

**Pages settings the Function reads** (dashboard, Production and Preview; no `wrangler.toml`, which
would make the dashboard's bindings read-only):
- secrets `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY` (without it a preview uses Cloudflare's always-pass test secret);
- variables `QUOTE_FROM` (e.g. `devis@ateliersauvageheusy.be`) and `QUOTE_TO` (the shop's Gmail; Preview had
  Harold's Gmail as a test inbox until 2026-12-23, then the shop's too, for the test with the shop: a preview request
  now reaches the shop);
- KV `ATELIER_STORE` (already bound; Preview and Production share the one namespace, `ATELIER_DATA`, so
  test requests from a preview land next to real ones: delete them after a test). On a preview without the email settings a request is only
  stored (answer ok). **On the live site** (`ateliersauvageheusy.be`, `atelier-sauvage.pages.dev`) a
  missing `TURNSTILE_SECRET_KEY` or email setting makes every request fail with the "write to us"
  message, rather than skipping the spam check or answering ok to a request nobody reads.

**New outside the code (launch):**
- **Resend account for the shop** (free: 3,000 emails a month, 100 a day), domain
  `ateliersauvageheusy.be` verified (records on Cloudflare: `send` MX and SPF, DKIM on
  `resend._domainkey`; add DMARC `p=none` since none exists), a sending-only key restricted to that
  domain. Never Harold's HTDev Resend team, nor the Spread account on this machine.
  **No invite needed:** the shop signs up (Google login with the shop's Gmail), creates one
  full-access key and passes it to Harold through a one-time secret link; with it Harold adds the
  domain (region `eu-west-1`), reads the DNS records, verifies, and creates the domain-restricted
  sending key that goes into the Pages secret. The full-access key is then deleted. Client guide:
  `business/client-guides/resend-compte-et-cle/` (HTDev folder).
  **Done 2026-12-22:** domain verified in `eu-west-1` (open and click tracking off), records on Cloudflare (the three
  above, DMARC `p=none`, and a fifth Resend now asks for: CNAME `rsend` to `send.forge.rmta.net`, Resend Forge, DNS only),
  sending key "Atelier Sauvage - Cloudflare Pages quote emails" in `RESEND_API_KEY` for Production and Preview, full-access
  key deleted. `QUOTE_FROM` and `QUOTE_TO` set the same day (Preview: Harold's Gmail as the test inbox; the shop's Gmail since 2026-12-23).
- **Turnstile widget** on Harold's Cloudflare account, hostnames `ateliersauvageheusy.be` and
  `atelier-sauvage.pages.dev`; its site key in `_config.yml`, its secret in Pages. **Done 2026-12-22**, Production and
  Preview. End-to-end test on the preview the same day (test keys, then switched to the real ones): two requests (FR to
  Belgium, DE to Germany) and a withdrawal, all six emails right; details in the HTDev job's README.

**Checked on 2026-12-15, on the preview** `devis.atelier-sauvage.pages.dev`: pages in four languages, the
Function bundled with `quote/core.js`, a request from the browser (NL, phone width) stored in KV (no
email settings on Preview yet; test records deleted). **Locally** (`wrangler pages dev` with a mock of Resend's API): requests in
FR/EN/DE/NL, both emails (content, Reply-To, no em-dash), KV record, honeypot (silent ok, nothing
sent), wrong email, wrong country, empty list, 21 items, sold or unknown items (409, list updated),
the shop email failing (502), the list and counter across pages, back to the catalogue keeps the
scroll, Pixel events with consent, `size-check.mjs` on an item page with 11 photos and on the
catalogue (WebKit and Chromium: PASS), `tools/responsive-audit` on `/demande/`, an item page, a sold
item page and the catalogue at 9 widths (only the site's known false positives left).

**Other ways to send the emails, not chosen:** Cloudflare Email Sending (free only to verified
addresses: no copy to the visitor without Workers Paid); Google Apps Script from the shop's Gmail
(the shop's account must deploy it; quotas can change without notice); hosted form services (none
emails the visitor on a free plan; most keep data in the US).

## 3a. Legal pages and the shop's kit (phases 2 and 3, done on branch `devis`)

| Piece | Files |
|---|---|
| `/livraison-retours/` (four languages): how a purchase works, delivery, withdrawal (the official model instructions filled in for the shop, a note on bulky items, the model form), the 1-year guarantee with the EU notice, complaints, mediation and applicable law | `livraison-retours.html`, `_includes/conditions/{fr,en,nl,de}.html`, styles `.conditions` in `assets/css/input.css` |
| The EU harmonised guarantee notice (Reg. 2025/1960): the Commission's files, unchanged (PNG for FR/NL/DE, SVG for EN: no English PNG), linked to full size and to Your Europe; the same notice as a PDF, attached to the visitor's copy of the request | `_includes/guarantee-notice.html`, `assets/img/legal/`, `assets/legal/` |
| `/retractation/`: the withdrawal function, "Renoncer à un achat" (the law's "renoncer au contrat ici" or an unambiguous equivalent; Harold, 2026-12-23) / "confirmer la rétractation" and their NL, EN, DE versions; four steps on what withdrawing means (return at the buyer's cost, refund), then the form, first and last name apart | `retractation.html`, `assets/js/withdrawal.js`, texts `withdrawal:` in `_data/translations.yml` |
| Its Function: checks, Turnstile (no honeypot), KV `retractation:<id>` (kept 3 years), the acknowledgement with date and time to the customer first, then an email to the shop (Reply-To the customer) that says whether the acknowledgement went out; each tried twice. "ok" as soon as one of the three worked, and the page shows only what was really sent | `functions/api/retractation.js`, `quote/withdrawal.js`, shared request code `quote/net.js` |
| The terms of sale as a PDF, attached to the visitor's copy of the request with the EU notice | `scripts/conditions_pdf.mjs` (from the built `/livraison-retours/`), `assets/legal/conditions-<lang>.pdf`, `scripts/conditions_pdf.json` and `quote/conditions-pdf.test.mjs` (the test fails when the PDFs are behind the page) |
| The quote: written by the shop as a reply to the request email, which lists what it must say (2026-12-22; before, a pre-written quote in the customer's language, `quote/reply.js`, removed) | `shopEmail` in `quote/core.js` |
| Legal notice: RPM and court, a fuller privacy section (data, purposes and bases, recipients, transfers, retention, rights, the APD), Turnstile and `localStorage` in the cookie section | `mentions.html`, `mentions:` in `_data/translations.yml`, `_data/shop.yml` `company:` |
| Footer links: "Renoncer à un achat" (first, in the same style as the others since 2026-12-23), "Livraison, retours et garantie" | `_includes/footer.html` |

**The withdrawal texts** (`_includes/conditions/<lang>.html`, the two blockquotes) are the official model texts (Belgian
CDE annexes 1 and 2 for FR and NL; the directive's annex I for EN and DE), filled in with the options for one or several
goods, the online function, the refund held back until the goods are back, and the return cost (at most about the delivery
price given in the quote). Do not rephrase them.

**The guarantee in practice (Harold's decision 4, changed on 2026-12-18):** 1 year on second-hand pieces, in the shop as
well as at a distance. It only holds when the buyer was told clearly before buying, and the shop has to prove it
(otherwise 2 years applies), so it is written in the terms (sent as a PDF with every request's copy) and, in the
shop, on a sign (`quote-request/affiche-garantie/garantie-1-an.pdf`) and on the receipt or invoice: "Garantie légale :
1 an (objets d'occasion)". By country of the delivery address: France and Germany 2 years. France: French law has no shorter period for
second-hand goods. Germany: one year would need a sentence of its own from the customer, in German, accepted before buying
(BGB §476(2)), otherwise two years; Harold chose two years on 2026-12-23 (until then the request email gave the shop
that sentence to ask for). A known defect is not covered only if it is described specifically and the buyer accepts it
expressly and separately (ancien Code civil art. 1649ter §7, Dir. 2019/771 art. 7(5)): the quote has a line for
them and asks for a separate acceptance line. In the shop, the same goes on the receipt or invoice with the
buyer's initials. Normal wear for the piece's age is judged by what a buyer can reasonably expect.

**The shop poster:** the official A4 notice for the shop, `quote-request/affiche-garantie/garantie-legale-fr.pdf`
(HTDev client folder; page 1 colour, page 2 black and white; NL, DE, EN next to it). Next to it the shop's own sign for
the one-year period, `garantie-1-an.pdf` (from `garantie-1-an.html`): the official notice may not be edited.

**Checked on 2026-12-15, locally:** unit tests (`node --test quote/*.test.mjs`, 21 pass); `/api/retractation`
with the Resend mock (both emails, Reply-To, idempotency keys, honeypot, missing fields, no Turnstile token); the
page at phone width (labels, the done view's "15/12/2026 à 15:40 (heure belge)"); `/livraison-retours/` in four
languages (titles, prefixed links, the notice image per language); the tool with a dummy IBAN (NL preview, the
model texts with "120 EUR", the form, mediation, seller line) and its QR decoded with OpenCV (check digits
right); `tools/responsive-audit` on the six new pages (tap targets fixed); no em-dash in the built pages.

**Changed on 2026-12-18 after the blind review** (29 findings; outcome of each: `quote-request/README.md` in the HTDev
client folder; why: `decisions.md`, 2026-12-18): the sale is concluded by the shop's confirmation and paid after it; the EU
notice travels with the request's copy; the withdrawal order above; the privacy notice says what Meta receives and names
Google Maps, the Instagram photo and Cloudflare's analytics; refusing cookies stops a loaded Pixel and deletes its cookies;
the choice is asked again after 6 months. Checked locally: 23 unit tests, the withdrawal with each email failing once, twice
and both, the attachment, consent (Meta's script replaced by a stand-in), 16 pages at 1280 and 390 px.

**Changed again on 2026-12-18:** the quote tool removed, the terms as a PDF and the quote written in the request email (table
above; why: `decisions.md`). Checked locally: 19 unit tests; a request with the customer's email failing once and for good,
the shop's failing, and the terms PDF missing (the shop is told in both last cases).

## 4. Legal: these are distance sales

Not legal advice: AI research on primary sources (SPF Economie, the Code, the directives), to be
checked by the shop or its adviser before launch.

- **A sale agreed through the form and email, without meeting, is a distance contract** (CDE I.8;
  Dir. 2011/83 art. 2(7)). It stays one when the buyer only comes in to pay and collect after agreeing
  by email. It is **not** one when the sale is concluded in the shop.
- **14-day withdrawal right**, from the day after the buyer takes possession. **No exception for
  second-hand or one-of-a-kind goods.** The buyer pays the return only if told so beforehand; for
  furniture, give the return cost or a reasonable maximum. Refund within 14 days, delivery included.
  If the information is missing, the period grows by 12 months; delivery costs not disclosed cannot
  be charged.
- **The shop's confirmation concludes the sale** (2026-12-18), not the customer's yes: every text says so, because the
  pieces stay on sale until then.
- **Legal guarantee (decision 4: 1 year):** a consumer buying from a business gets a legal guarantee of
  conformity, in the shop and at a distance: the seller answers for defects that existed at delivery and
  show up within the period. Two years by default; for second-hand goods one year when agreed and the buyer was
  told clearly beforehand, the burden of proof being the shop's (ancien Code civil art. 1649quater §1). After that year the
  rules on hidden defects still apply. Known defects must be described
  specifically and accepted expressly and separately (art. 1649ter §7); a blanket "sold as is" is void
  (art. 1649octies).
- **The EU harmonised guarantee notice** (since 27 September 2026): prominent on the website, with a
  link to Your Europe, **and in the shop**. Needed even without the form.
- **Two delivery options when delivering in Belgium** (VI.45/2): pickup in the shop counts as one.
  The form has no pickup choice (Harold); every quote says the item can also be collected from the shop.
- **Withdrawal function** ("renoncer au contrat ici" or "une formule analogue dénuée d'ambiguïté": on the site "Renoncer à un achat"; Dir. 2023/2673 art. 11a, CDE VI.61/2 since
  14 August 2026): required for contracts concluded on an online interface. Email-concluded sales seem
  outside it (not confirmed); built anyway (`/retractation/`, section 3a).
- **Consumer mediation:** the Service de médiation pour le consommateur is named on the page and in each
  quote. From 1 January 2027 (reform announced by the government in July 2026, Belga/RetailDetail; no bill or
  published law found on 2026-12-15) a business must take part when a consumer brings a complaint there, and
  pays 250 EUR per admissible case (500 EUR for complex cases over 50,000 EUR); refusing: fine of 208 to 80,000 EUR. Nothing
  to join beforehand: it matters only if a dispute reaches the service.
- **ODR link:** the EU platform closed on 20 July 2025; no link needed.
- **VAT (accountant):** the margin-scheme question from the e-commerce brief is still open. For
  margin-scheme goods sold to consumers in other EU countries, VAT stays Belgian, on the margin (VAT
  Directive art. 35); delivery charged by the dealer is part of the selling price (art. 312).
- **Parcels to Germany and France: packaging rules** (read 2026-12-18; Harold does not want to pay for them).
  **Decision 2026-12-23 (Harold): no registration anywhere, risk accepted for a very low volume; France and Germany are
  treated like the other countries, parcels included, and the shop's email has no reminder any more.** What follows is
  kept for the day someone complains or the volume grows. In Germany a complaint usually comes as a competitor's
  lawyer's warning (Abmahnung), about 1,000 to 1,600 EUR, and a missing LUCID registration is one of the common
  grounds (Händlerbund, which sells protection against them: not neutral). Both
  countries want a foreign shop that sends packed goods to private customers to register and pay for recycling the
  packaging, from the first parcel.
  - Germany: LUCID register (free), a contract with a collection system (from about 39 EUR a year), yearly quantities.
    Marketplaces must check the registration too (verpackungsregister.org).
  - France: 110 EUR a year under 10,000 units (Citeo, 2027 price guide). A marketplace carries the duty for a seller
    that has no registration number (Code de l'environnement art. L541-10-9; ministry FAQ of 1 August 2022).
  - Ways without registering: the shop delivers itself and takes blankets and packaging back (our reading: no
    packaging is left with the customer); the customer collects in the shop. (Selency or Whoppah for France were
    listed too until 2026-12-23; Harold dropped them: the site is meant to sell without them.)
  - Vintage Addict (Liège), which offers parcels to France and Germany on its delivery page, is not in the German
    register (searched by name, VAT number and postcode on 2026-12-23) and shows no French identification number in
    its terms: it does not appear to comply either.
  - Read again 2026-12-23: the EU packaging regulation (PPWR, Reg. 2025/40, art. 45(3)) has also asked, since 12 August
    2026, for an authorised representative in each other EU country where a seller sends packed goods to consumers
    (the Netherlands and Luxembourg too). EU negotiators agreed on 1 December 2026 to suspend it until 2032 for EU
    sellers under 1 tonne of packaging a year per country; registration and fees stay. Not yet published on
    2026-12-23. Providers' prices for a representative: about 250 to 300 EUR a year in Germany, from 190 EUR (excl.
    VAT) in France; French law also asks for one (consultants' pages, not checked in Légifrance).
  - Complying, if Harold ever wants parcels there: Germany, LUCID (free) + a system contract (about 39 EUR a year) +
    yearly quantities in both; France, Citeo through a representative (identification number from ADEME, in the terms
    of sale) + 110 EUR a year. About 600 EUR a year for both today, about 150 once the suspension applies (France: to
    check then).
  - Until 2026-12-23 the shop's request email said so when the address was in one of the two (`SHOP_PACKAGING`,
    removed that day).

**Checklist A: what the customer must have in writing before saying yes** (the automatic copy's two PDFs, and the shop's own
quote email, whose points the request email lists; four languages):
1. Company: HAMAPA SRL, registered seat, enterprise number, "RPM" and the court (CSA art. 2:20).
2. Shop address (differs from the seat), phone, email.
3. Each item: description (its page on the site has the photos), **each known defect listed** for the customer to accept.
4. Total price with VAT, delivery cost, any other charge.
5. Payment: by bank transfer within 7 days, after the shop's confirmation (the bank details are on the invoice sent with it); delivery options (delivery, or pickup in the shop); delivery date or time limit; the shop carries the risk until the
   buyer has the item.
6. Withdrawal: 14 days from the day after delivery or pickup, how to withdraw, the model form
   attached, who pays the return, the return cost or its maximum for furniture, the refund rules.
7. Guarantee: the harmonised notice (image or link), and the one-year second-hand period stated clearly (two years
   for France and Germany).
8. How to complain.
9. How to accept: reply with the sentence that says the customer commits to pay the amount (VI.46 §2), one for
   delivery and one for pickup, and a separate line for the known defects.
10. After the yes: the shop checks the pieces are still there and confirms by email with the invoice and the bank
    details. That confirmation concludes the sale.
11. Applicable law: Belgian law, without taking away the mandatory protection of the customer's country (Rome I art. 6).

**Checklist B: what the website must hold** (all done in phase 2, section 3a; the poster is the shop's to print):
1. Legal mentions: name, legal form, seat and shop addresses, enterprise number, RPM and court, email,
   phone (the RPM is missing today).
2. Prices with VAT, plus "delivery on quote" (done: the line above the catalogue, the item pages).
3. A "Delivery and returns" page: areas, delivery or pickup, the 14-day withdrawal right with its
   conditions and the model form, the return cost of bulky items, the withdrawal function.
4. The harmonised guarantee notice, prominent (and a poster in the shop).
5. Privacy notice: what the form collects, why (art. 6(1)(b)), who receives it (Cloudflare, Resend,
   transfers outside the EU), how long (requests kept 12 months, customers for the accounting period:
   ask the accountant), the rights and the APD complaint. Today's section 4 ("never passed to third
   parties") becomes wrong once Resend sends the emails. The form links to `/mentions/#donnees`.
6. Cookie notice: Turnstile named as a security tool, loaded only on `/demande/`.

## 5. Delivery: priced by the shop

The shop prices each delivery itself (Harold, 2026-12-15). Two facts from the research worth keeping:
Brenger's terms exclude "works of art, antiques and collectibles", and GLS excludes antiques: ask
before relying on either for a vintage piece. Parcels top out around 30 kg and 1.2 to 1.75 m.

## 6. Getting paid

**Bank transfer**, on the invoice the shop makes in Falco (PDF, Peppol): it prints the account, the BIC and a structured
communication, so the site needs none of them (2026-12-18). Most buyers in the shop ask for no invoice; those sales go on
one monthly "vente comptoir" invoice. Later, if buyers ask for cards: a Mollie or Stripe payment link (Bancontact about
€0.35-0.39 a payment; EEA cards about €4.75-5.65 on €300). If a sale is concluded by paying a link, the
withdrawal-function rule may apply (section 4).

## 7. Phases

1. **Build on the branch, previews only:** done (section 3), preview checked.
2. **Legal texts and pages:** done (section 3a). Goes live together with phase 1.
3. **The shop's kit:** done (section 3a): the terms as a PDF; the request email lists what the shop's answer must say.
4. **Launch** (later, Harold, 2026-12-15): the shop's Resend account (client guide) and domain records,
   the Turnstile widget, Pages settings; then the checks: the
   pages on an iPhone, a real request and a withdrawal end to end on the preview with a test inbox,
   the shop's read of the legal texts (or a blind review); the shop poster printed; then merge to `main`,
   which is a live deploy (Harold's yes).

Later, if useful: dimensions and weight on the site, a request log in a Sheet, then the full shop.

Running cost: €0 a month (Resend, Turnstile, Pages and KV free plans).

## 8. Open questions

1. Accountant: margin-scheme VAT, how long to keep customer data.
2. Consumer mediation reform of 1 January 2027: read the final text (contribution per case) once published.

## 9. Sources (read 2026-12-15)

- **Law:** SPF Economie, "Obligations d'information dans le cadre du e-commerce" (guidelines,
  28.09.2026), economie.fgov.be/sites/default/files/Files/Entreprises/guidelines-obligations-information-dans-le-cadre-du-e-commerce.pdf
  (§1.4.3 delivery options, §1.4.5 guarantee notice, §1.6 withdrawal function: read by hand);
  Dir. 2011/83 art. 2, 6, 8, 9, 16 and recital 20 (legislation.gov.uk copy); Commission CRD guidance
  2014 §5.1 and p.41 (bulky items); Code civil Book 5 art. 5.18-5.21 (loi du 28 avril 2022);
  ancien Code civil art. 1649ter, 1649quater, 1649octies (loi du 20 mars 2022); loi du 22 juillet 2026
  (harmonised notice, in force 27.09.2026); CSA art. 2:20; EDPB Guidelines 2/2019 §46-47; APD cookie
  checklist; EDPB Guidelines 2/2023; BGB §476; VAT Directive art. 35, 312, 315;
  consumer-redress.ec.europa.eu (ODR closed 20.07.2025). Phase 2 (2026-12-15): Implementing Regulation
  (EU) 2025/1960 and the Commission's notice files; Dir. 2019/771 art. 7(1)(d), 7(5) and recital 36;
  Dir. 2023/2673 art. 11a; CDE VI.61/2 (loi du 19 juillet 2026) and annexes 1 and 2; Commission Notice
  2021/C 525/01 §5.2 (bulky goods); mediationconsommateur.be.
  Not confirmed: the withdrawal function's scope for email sales; Turnstile's consent exemption; the
  accounting retention period; NL and LU guarantee rules (France: service-public.gouv.fr F11094, read 2026-12-18).
- **Shipping:** bpost 2026 price leaflet and packing guide; PostNL BE 2026 rate booklet; DPD, GLS, DHL
  eCommerce BE size pages; Brenger's prices and prohibited goods (read by hand); eurosender.com.
- **UX:** pamono.com, 1stdibs.com, help.selency.com; vintage-addict.com (read by hand: "Ajouter au
  devis" next to "Ajouter au panier"); Baymard on form fields.
- **Tools:** developers.cloudflare.com (Email Service pricing, read by hand; Turnstile; Pages
  bindings); resend.com/pricing (read by hand); stripe.com/en-be/pricing; mollie.com/be/pricing.
- **DNS of ateliersauvageheusy.be** (dig, 2026-12-15): Cloudflare nameservers, no MX, no SPF, no DMARC.
