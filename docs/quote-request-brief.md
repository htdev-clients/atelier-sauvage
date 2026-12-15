# Quote requests ("Demander un devis"): brief

**Status (2026-12-15):** phase 1 built on branch `devis` (previews only, not merged). Phases 2 and 3
and the launch steps are open (section 7). The full shop (`ecommerce-brief.md`, branch `ecommerce`)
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
| 3 | Promises | Reply **within 5 working days**; no quote validity or hold promised; **no deposit** |
| 4 | Guarantee on second-hand pieces: 1 or 2 years | **Open**: explained to Harold, waiting for his choice (section 4) |
| 5 | Countries | **BE, NL, DE, FR, LU** only |
| 6 | Per-item pages | **Now** (built) |
| 7 | Languages of the quote replies | **All four** (FR, EN, NL, DE) |
| - | Channel | **Email only**: no WhatsApp choice nor link on the request page (the footer already has WhatsApp) |
| - | Pickup option in the form | **None**: the request is about delivery |
| - | "Réservé" status | **None**: items stay on sale for everyone until a sale is concluded; the shop sorts out who gets a piece |
| - | Pricing delivery | **The shop does it**, case by case (sizes, weight, fragile pieces); no shipping toolbox |
| - | Payment | **Bank transfer** with a structured communication and an EPC QR code first; other ways later |

---

## 1. What the visitor sees

- **A page per item**, `/catalogue/<number>/` in four languages (`_layouts/product.html`, generated
  by `_plugins/catalog_generator.rb` for every item whose number is plain letters and digits): all the
  photos (they open in the lightbox as one gallery, sizes written at build time), category, number,
  description, price with "TVA comprise", the button, and a line on delivery. Sold items keep their
  page with "Vendu" and a link back to the catalogue. Product JSON-LD with an offer when there is a
  price. The card's description links to the page.
- **A button on every available item** of the catalogue grid, the homepage's latest four and the item
  page: "Demander un devis" / "Request a quote" / "Offerte aanvragen" / "Angebot anfragen"
  (`_includes/quote-button.html`). One click puts the item in "Ma demande" (a list kept in the
  browser, `localStorage` key `as_quote`, at most 20 items) and opens `/demande/`. Once in the list the
  button reads "Dans votre demande" and opens the list. Not on sold items.
- **A navbar link** "Ma demande" with a counter, shown only when the list is not empty.
- **One line above the catalogue grid**: prices include VAT, delivery on quote to the five countries.
- **`/demande/`** (`demande.html`, `noindex`): the list (photo, description, number, price, remove),
  "+ add other items", and the form:
  1. Name *
  2. Email *
  3. Delivery country * (the five countries, from `_data/shop.yml` `delivery_countries`)
  4. Postcode * and town *. No full address yet: the shop asks for it once a deal is near.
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
them. Subject like `Demande de devis : n° 12, 24b · 6211 AB Maastricht (Pays-Bas)`. Body: name,
email, delivery place, the visitor's language ("si possible, répondre en ..."), message, each item
with photo, number, description, price and link, the items' total "(sans la livraison)", a reference.

The visitor's copy comes from the same sender with Reply-To = the shop: a reply to it reaches the shop.

Each request is stored in the site's KV (`ATELIER_STORE`, key `devis:<yyyymmdd-hhmmss-xxxxxx>`, kept
365 days) before any email is sent, so nothing is lost if an email fails; the record notes which
emails went out. If the shop's email fails, the visitor sees an error and no copy is sent.

**The shop's steps:**
1. Is the piece still there? Price the delivery.
2. Send the quote **by email**, in the visitor's language, from the template (phase 3), holding
   everything in checklist A (section 4).
3. The customer replies "yes": that reply forms the contract. The shop confirms by email (with the
   invoice and the transfer details), the customer pays, then delivery.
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
| Settings | `_config.yml` `turnstile_site_key` (Cloudflare's always-pass test key until launch), `_data/shop.yml` `delivery_countries` |

Names, prices and sold status in the emails come from `/catalogue.json` (read by the Function
through `env.ASSETS`), never from the request.

**Pages settings the Function reads** (dashboard, Production and Preview; no `wrangler.toml`, which
would make the dashboard's bindings read-only):
- secrets `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY` (without it a preview uses Cloudflare's always-pass test secret);
- variables `QUOTE_FROM` (e.g. `devis@ateliersauvageheusy.be`) and `QUOTE_TO` (Production: the shop's
  Gmail; Preview: a test inbox, so tests never reach the shop);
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
- **Turnstile widget** on Harold's Cloudflare account, hostnames `ateliersauvageheusy.be` and
  `atelier-sauvage.pages.dev`; its site key in `_config.yml`, its secret in Pages.
- Tell MX Digital (Martin): a `Lead` event now counts requests, `ViewContent` fires on item pages.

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
- **The quote is the offer** (Code civil art. 5.19); the contract is formed when the customer's "yes"
  reaches the shop (art. 5.21).
- **Legal guarantee (decision 4, open):** a consumer buying from a business gets a legal guarantee of
  conformity: the seller answers for defects that existed at delivery and show up within the period.
  Two years by default; for second-hand goods it can be **one year**, but only if the quote says so
  clearly and the customer accepts it before buying (ancien Code civil art. 1649quater). Known defects
  must be listed and accepted (art. 1649ter §7); a blanket "sold as is" is void (art. 1649octies).
  German buyers: the shorter period must be agreed expressly and separately (BGB §476(2)).
- **The EU harmonised guarantee notice** (since 27 September 2026): prominent on the website, with a
  link to Your Europe, **and in the shop**. Needed even without the form.
- **Two delivery options when delivering in Belgium** (VI.45/2): pickup in the shop counts as one.
  The form has no pickup choice (Harold), so the quote replies say pickup is possible too, or name two
  ways of delivering.
- **Withdrawal function** ("renoncer au contrat ici", since 19 June 2026): required for contracts
  concluded on an online interface. Email-concluded sales seem outside it (not confirmed). A small
  page with the same Function is cheap: worth adding in phase 2.
- **ODR link:** the EU platform closed on 20 July 2025; no link needed.
- **VAT (accountant):** the margin-scheme question from the e-commerce brief is still open. For
  margin-scheme goods sold to consumers in other EU countries, VAT stays Belgian, on the margin (VAT
  Directive art. 35); delivery charged by the dealer is part of the selling price (art. 312).

**Checklist A: what each quote email must hold before the customer says yes** (the shop's template,
four languages):
1. Company: HAMAPA SRL, registered seat, enterprise number, "RPM" and the court (CSA art. 2:20).
2. Shop address (differs from the seat), phone, email.
3. Each item: description, dimensions, condition, **each known defect listed** for the customer to accept.
4. Total price with VAT, delivery cost, any other charge.
5. Payment: bank transfer, account holder, IBAN, structured communication, QR code; delivery options
   (delivery, or pickup in the shop); delivery date or time limit; the shop carries the risk until the
   buyer has the item.
6. Withdrawal: 14 days from the day after delivery or pickup, how to withdraw, the model form
   attached, who pays the return, the return cost or its maximum for furniture, the refund rules.
7. Guarantee: the harmonised notice (image or link), two years or the one-year second-hand period
   stated clearly (decision 4).
8. How to complain.
9. How to accept: reply "yes" to this email.
10. After the yes: a confirmation by email (invoice), at the latest at delivery.

**Checklist B: what the website must hold:**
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

First: **bank transfer** with a structured communication, and an EPC QR code in the confirmation
(no fees; instant transfers in the euro area since October 2025; the QR must carry the exact
account-holder name, Verification of Payee). Later, if buyers ask for cards: a Mollie or Stripe
payment link (Bancontact about €0.35-0.39 a payment; EEA cards about €4.75-5.65 on €300). If a sale
is concluded by paying a link, the withdrawal-function rule may apply (section 4).

## 7. Phases

1. **Build on the branch, previews only:** done (section 3), preview to check.
2. **Legal texts and pages** (about 1 to 1.5 days, then the shop's review): delivery and returns page
   with the model form and withdrawal function, privacy and cookie notice, guarantee notice, RPM.
   Needs decision 4. Goes live together with phase 1.
3. **The shop's kit** (about half a day): the quote template following checklist A in four
   languages, payment details with the structured communication and the QR.
4. **Launch:** the shop's Resend account and domain records, the Turnstile widget, Pages settings,
   then merge to `main`, which is a live deploy (Harold's yes).

Later, if useful: dimensions and weight on the site, a request log in a Sheet, then the full shop.

Running cost: €0 a month (Resend, Turnstile, Pages and KV free plans).

## 8. Open questions

1. Decision 4: one-year guarantee on second-hand pieces, or two years.
2. Accountant: margin-scheme VAT, how long to keep customer data.
3. Whether to add the withdrawal function page (recommended, phase 2).

## 9. Sources (read 2026-12-15)

- **Law:** SPF Economie, "Obligations d'information dans le cadre du e-commerce" (guidelines,
  28.09.2026), economie.fgov.be/sites/default/files/Files/Entreprises/guidelines-obligations-information-dans-le-cadre-du-e-commerce.pdf
  (§1.4.3 delivery options, §1.4.5 guarantee notice, §1.6 withdrawal function: read by hand);
  Dir. 2011/83 art. 2, 6, 8, 9, 16 and recital 20 (legislation.gov.uk copy); Commission CRD guidance
  2014 §5.1 and p.41 (bulky items); Code civil Book 5 art. 5.18-5.21 (loi du 28 avril 2022);
  ancien Code civil art. 1649ter, 1649quater, 1649octies (loi du 20 mars 2022); loi du 22 juillet 2026
  (harmonised notice, in force 27.09.2026); CSA art. 2:20; EDPB Guidelines 2/2019 §46-47; APD cookie
  checklist; EDPB Guidelines 2/2023; BGB §476; VAT Directive art. 35, 312, 315;
  consumer-redress.ec.europa.eu (ODR closed 20.07.2025).
  Not confirmed: the withdrawal function's scope for email sales; Turnstile's consent exemption; the
  accounting retention period; NL, FR, LU guarantee rules.
- **Shipping:** bpost 2026 price leaflet and packing guide; PostNL BE 2026 rate booklet; DPD, GLS, DHL
  eCommerce BE size pages; Brenger's prices and prohibited goods (read by hand); eurosender.com.
- **UX:** pamono.com, 1stdibs.com, help.selency.com; vintage-addict.com (read by hand: "Ajouter au
  devis" next to "Ajouter au panier"); Baymard on form fields.
- **Tools:** developers.cloudflare.com (Email Service pricing, read by hand; Turnstile; Pages
  bindings); resend.com/pricing (read by hand); stripe.com/en-be/pricing; mollie.com/be/pricing.
- **DNS of ateliersauvageheusy.be** (dig, 2026-12-15): Cloudflare nameservers, no MX, no SPF, no DMARC.
