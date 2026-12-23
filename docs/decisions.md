# Decisions and findings

A running log of choices made and things discovered the hard way. Newest first.

Entries are short on purpose. The aim is that someone picking this repo up in a
year understands *why* it is shaped the way it is, and does not rediscover the
same traps.

---

## 2026-12-23
- **How to accept, back in place.** Removing the pre-written quote (2026-12-22, `b1677d7`) also removed the two
  sentences that accept the quote and commit to pay the total (CDE VI.46 §2; blind review finding 7), and the separate
  line for known defects. Found while rereading the terms. They are now in the customer's automatic copy, in their
  language (no German or Dutch for the shop to write); the terms say where they are, and the shop's email lists "how
  to accept" among the points of its answer.
- **Withdrawal page** (Harold, after his test): the link reads "Renoncer à un achat" instead of "Renoncer au contrat
  ici" (readers did not know which contract; CDE VI.61/2 allows "une formule analogue dénuée d'ambiguïté"), in the
  footer's own style, still first (it was larger, lighter and underlined after the blind review's finding 16: the law
  asks for "clairement visible", and email-concluded sales seem outside it anyway). The page now says in four steps
  what withdrawing means: tell us, return the piece within 14 days at your cost (about the delivery price at most),
  refund within 14 days, loss of value deducted. First and last name apart, as in the quote form; the example for the
  purchase describes the piece ("la commode en teck livrée le 12 décembre") instead of a quote date and number.
- **Parcels to France and Germany: like everywhere else** (Harold). Vintage Addict, which sends parcels there, is not
  registered either; Harold accepts the risk for a very low volume ("we'll see if someone complains"), knowing that in
  Germany a complaint usually comes as a competitor's lawyer's warning (Abmahnung, about 1,000 to 1,600 EUR). The
  shop's request email no longer has a packaging paragraph for any country (`SHOP_PACKAGING` removed); Selency and
  Whoppah had been dropped from it earlier the same day.
- **Sold items keep their two buttons on the cards** (Harold: a card without buttons among cards with them looked
  incoherent). "Voir l'objet" opens the item's page as usual (it says "Vendu" and offers the catalogue); "Demander un
  devis" is greyed out and disabled, with no `data-quote-add`, so `quote.js` ignores it. The sold item's page is
  unchanged: no button there.
- **The preview sends to the shop** (Harold): Preview `QUOTE_TO` is the shop's Gmail, as in Production, so the next
  test, with the shop, runs like the live site. Any request sent on the preview now reaches the shop.
- **Germany: two years, like France** (Harold). One year for a German consumer holds only if they accept it in a
  sentence of their own before buying (BGB §476(2)); the request email gave the shop that German sentence to ask for.
  It added a step in a language nobody at the shop speaks, and a missed sentence meant two years anyway. Now the
  terms say two years for France and Germany (four languages, PDFs rebuilt), the shop's email has no German sentence,
  and the shop's sign says so too.
- **Card buttons:** "Demander un devis" filled dark, "Voir l'objet" its outline (Harold: the two looked too alike).
- **The visitor's copy:** "Pour compléter votre demande" read as if the request were unfinished; now "Une question,
  une précision ? Répondez simplement à cet e-mail." The line that named the two attached PDFs is gone (Harold): the
  law asks for the terms on a durable medium before the sale, not for a sentence about them; the PDFs' own names (e.g.
  "Conditions de vente.pdf", "Garantie légale.pdf") say what they are.

## 2026-12-22
- **No pre-written quote any more** (Harold). The request email to the shop held an "Écrire le devis" button (a
  `mailto:` link of 2,000 to 2,500 characters) and the quote text in the customer's language (`quote/reply.js`).
  Harold: simpler for his mum to write each answer herself. The email now lists what the answer must say, the
  points the terms of sale promise a quote holds (delivery price and total, time, known defects), plus, for an
  address in Germany, the German sentence that accepts the one-year guarantee (without it, two years: BGB §476(2);
  dropped on 2026-12-23, see that day).
  The company details (CSA 2:20) the pre-written quote carried now belong in the shop's Gmail signature.
- **First and last name in two fields** on `/demande/`, so the shop knows which is the surname for the invoice.
- **"Voir l'objet" button** on catalogue cards, above "Demander un devis", stacked: side by side the texts wrap.
- **No address autocomplete** (Harold asked about Google's; decided against): it needs a Google Cloud billing account,
  sends each keystroke and the visitor's IP to Google (privacy notice to change), and does not prove a delivery
  address. A wrong address gets sorted out by email.

## 2026-12-21

### Payment within 7 days of the invoice

**Context.** The sale is concluded by the shop's confirmation with the invoice, and paid after it. Nothing said what happens
if a customer never pays, while the piece is taken off sale for them.

**Decision.** The conditions and the quote say: pay by bank transfer within 7 days; without payment by then, the shop may
cancel the sale, telling the customer by email, and sell the piece again (Harold). The shop sets the same due date on
its Falco invoices.

## 2026-12-18

### The quote tool is gone: the shop writes the price by email

**Context.** Harold: the request already says which pieces and where; his mum only has to decide whether delivery is
possible and at what price, agree by email, then send an invoice. She makes invoices in Falco (PDF and Peppol), which
print the bank account, the BIC and a structured communication. The tool asked for things she would not fill in.

**Decision.**
- `/outils/devis/`, its scripts, the structured communication and the EPC QR code are removed (last version: commit
  `bbb755f`). No bank details in the repo: they come with Falco's invoice.
- What never changes from one quote to the next (seller, withdrawal and its form, return cost, guarantee, complaints)
  goes out as a **PDF with the visitor's automatic copy**, made from `/livraison-retours/` by `scripts/conditions_pdf.mjs`.
  If that copy fails or leaves without its PDFs, a third email tells the shop to attach them to the quote.
- What changes is an email **already written in the customer's language** (`quote/reply.js`): pieces, prices, address,
  pickup total, the sentences to accept. Three blanks: delivery price, total, known defects.
- **The estimated maximum return cost is the delivery price in the quote** (CDE VI.45 §1 9° wants one for pieces that
  cannot go by post), so the shop has nothing to estimate.
- Delivery time in the quote: 30 days after payment, the law's own limit (VI.43). The shop can shorten it.

**Worth knowing.** The button is a `mailto:` link of 2,000 to 2,500 characters. Some mail programs cut links that long;
the text under the button is there for that. Try it once in the shop's Gmail before launch.

### Guarantee: one year on second-hand pieces (it was two)

**Context.** Harold, after seeing that Vintage Addict, a comparable shop nearby, does the same. Belgian law allows one year
for second-hand goods when the buyer was told clearly before buying; the shop has to prove it, or two years applies (ancien
Code civil art. 1649quater §1).

**Decision.** One year in the terms, in the quote, and in the shop on a sign and the receipt or invoice. Two exceptions, by
delivery country, in `quote/reply.js`: France gets two years (no shorter period there for second-hand goods), and a customer
in Germany accepts the one year in a sentence of its own (BGB §476(2)). New pieces: two years. (Since 2026-12-23 Germany has
two years like France, and `quote/reply.js` is gone: see those days.)

**Worth knowing.** The EU notice stays as it is: it already says second-hand goods can have a shorter period.

### Parcels to Germany and France: a reminder, no registration

*Replaced on 2026-12-23: no reminder; France and Germany are treated like the other countries (entry of that day).*

**Context.** Both countries want a foreign shop that sends parcels to private customers to register and pay for recycling the
packaging, from the first parcel. Harold wants to keep both countries without paying.

**Decision.** Both stay in the form. The shop's request email says what to do when the address is in one of them: a
marketplace (France), own delivery with the packaging taken back, or pickup. Rules and sources: `quote-request-brief.md`,
section 4.

### The registered seat is written "4802 Verviers"

As the company register and the shop's own invoices write it (Harold, 2026-12-18). It sits in `_data/shop.yml`
(`company.seat`) and in `quote/core.js` (`COMPANY`).

### Blind review of the legal texts: what changed and why

**Context.** A blind review of branch `devis` (commit 204d6c7) gave 29 findings, each checked at its source before
acting. Outcome of each one: `quote-request/README.md` in the HTDev client folder.

**Decision.**
- **The shop's confirmation concludes the sale, not the customer's yes.** Pieces stay on sale for everyone until then
  (Harold), so a quote that could be accepted and paid at once could sell one piece twice. The quote therefore holds no
  bank details: they go with the invoice.
- **The withdrawal form has no honeypot,** and its Function acknowledges the customer before telling the shop. A browser
  that fills the hidden field in made the page say "received" for a statement nobody had.
- **The EU guarantee notice is attached to the visitor's copy of the request** (`assets/legal/`): the law wants it on a
  durable medium before the sale, and a link is not one.
- **Refusing cookies after accepting** revokes the Pixel and deletes `_fbp` and `_fbc`; a choice is kept 6 months
  (`as_cookie_consent_at`; choices made before it existed count from the next visit). Any script that sends an event to
  Meta must check `AS_CONSENT.granted()` first, not only that `fbq` exists.

**Worth knowing.**
- The privacy notice says what Meta receives. Meta's automatic advanced matching was off on 2026-12-18 (dataset settings,
  read through the connector): turning it on, or adding an event, means changing that text in four languages.
- Meta's script also sends button clicks by itself (`SubscribedButtonClick`, with the button's text), seen on the live site
  on 2026-12-18 with sending blocked; the notice says so. It sends nothing to a browser that calls itself headless: test the
  Pixel in WebKit.
- The company line of the automatic emails is in `quote/core.js` (`COMPANY`), not read from `_data/shop.yml`.
- Until `devis` is merged, the live site keeps the old cookie behaviour and privacy notice.

### Privacy notice and cookie choice brought up to date, ahead of the quote requests

**Context.** A blind review of the `devis` branch found faults that the live site has too: the notice said data is
"never passed on to third parties" while Cloudflare, Google and Meta receive some; refusing cookies after accepting them
left the Pixel running until the next page and its cookies in place; the choice was never asked again.

**Decision.** Same fixes as on `devis`, with the texts cut down to what the live site does today (no form, no Resend, no
Turnstile). `assets/js/cookie-consent.js` is the same file as on `devis` (its `AS_PRODUCT` part does nothing here). The
registered seat reads "4802 Verviers", as in the company register, and the register line (RPM) is added.

**Worth knowing.** When `devis` is merged, its versions of `mentions.html` and of the `mentions:` texts win: they cover
the forms too.

Meta's script also sends button clicks by itself (`SubscribedButtonClick`, with the button's text), seen on the live site
on 2026-12-18 with sending blocked; the notice says so. It sends nothing to a browser that calls itself headless: test the
Pixel in WebKit.

## 2026-12-17

### Gemini may read the site: Google-Extended no longer blocked

**Context.** A Google Business Profile email ("Prepare your website for AI
search") prompted a second GEO check. Google's page on the token
(developers.google.com/crawling/docs/google-extended, read 2026-12-17): it
controls training *and* grounding in Google's generative AI products other than
Search, so blocking it keeps Gemini from using the site to answer questions
about the shop. Search, AI Overviews and AI Mode are not affected by it.

**Decision (Harold).** robots.txt no longer blocks `Google-Extended`; being in
Gemini's answers matters more to a local shop than staying out of training. The
other training crawlers stay blocked.

**Findings the same day (Cloudflare dashboard, not in this repo).**
- The zone returns 403 to the `PerplexityBot` user agent (Perplexity's search
  indexer), although robots.txt allows it; `Perplexity-User`, `OAI-SearchBot`,
  `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, bingbot, Applebot and
  DuckAssistBot get 200. The 2026-11-10 entry's "spoofed search-bot user agents
  get 200" no longer holds for PerplexityBot.
- Email Address Obfuscation was on (footer email shown as `[email protected]`
  without JavaScript); turned off in the dashboard later the same day.
- Structured data unchanged and valid: Store/ArtGallery on every page,
  ExhibitionEvent per event on `/evenements/`, all required fields present.

---

## 2026-12-15

### Legal pages, withdrawal function and the shop's quote tool

(The quote tool was removed on 2026-12-18, see above.)

**Context.** Selling at a distance (a quote by email, a "yes" by email) brings the 14-day withdrawal right,
the model withdrawal texts, the EU guarantee notice and fuller privacy information. Harold chose the
2-year guarantee for every piece (changed to one year on 2026-12-18, see above).

**Decision.** `/livraison-retours/` (four languages) holds the conditions, `/retractation/` the online
withdrawal function with its own Function, and `/outils/devis/` (French only) writes the quote email in the
customer's language with every required text, the structured communication and the EPC QR code. Details:
`quote-request-brief.md` section 3a.

**Worth knowing.**
- `lang-exclusive: [fr]` (with a hyphen) builds a page in one language only; `lang: fr` alone still
  builds `/en/`, `/nl/` and `/de/` copies.
- The withdrawal texts are the official model texts (`_includes/conditions/<lang>.html`): never rephrase them.
- The EU guarantee notice must not be edited (Reg. 2025/1960): the Commission's files are used as they come.
  There is no English PNG, so English uses the SVG.
- `wrangler pages dev` refuses today's date as compatibility date (the local runtime is older): pass
  `--compatibility-date 2026-04-01`.

### Quote requests before the shop

**Context.** The full shop (Stripe, carriers, `ecommerce` branch) is too much for now: shipping is
not always feasible and the pieces vary from a vase to a sideboard. Harold wants visitors to ask for a
quote and the shop to price delivery case by case.

**Decision.** A list of items ("Ma demande", in `localStorage`) and a form on `/demande/`, sent to a
Pages Function that stores the request in KV first, then emails the shop and the visitor through the
shop's own Resend account. Email only (no WhatsApp choice), delivery only (no pickup choice), five
countries, no "Réservé" status: items stay on sale until a sale is concluded. Item pages came with it
(`/catalogue/<number>/`). Built on branch `devis` from `main`, not from `ecommerce`, which had drifted
71 commits behind with conflicts around the lightbox. Full brief: `quote-request-brief.md`.

**Worth knowing.**
- Names, prices and sold status in the emails come from `/catalogue.json` (built by
  `catalog_generator.rb`, read by the Function through `env.ASSETS`), never from the request.
- Item pages use the plain group lightbox (`.gallery` + `a[data-lightbox]` with `data-size`), so
  `lightbox.js` and its iPhone fixes did not change.
- A page without a dark photo header sets `nav_solid: true` in its front matter, or the white navbar
  text is invisible on the cream background.
- Items get a page only when their number is plain letters and digits (`SAFE_NUMBER`); the others
  keep a card without a link or button.
- Local test: `wrangler pages dev _site --kv ATELIER_STORE --binding QUOTE_TO=... --binding
  QUOTE_FROM=... --binding RESEND_API_KEY=x --binding RESEND_API_BASE=http://127.0.0.1:<port>` with a
  small server that records `POST /emails`; without `TURNSTILE_SECRET_KEY` the Function uses
  Cloudflare's always-pass test secret, except on the live hostnames (`isProduction` in
  `quote/core.js`), where a missing setting fails every request instead.

## 2026-12-14

### Lightbox: photo sizes written in the page at build time

**Context.** `lightbox.js` took each photo's shape from its thumbnail
(`naturalWidth`), and the shape of an item's extra photos by loading them at
480 px first, with a 1 s limit. Thumbnails load lazily: a photo tapped too early
had no size, and PhotoSwipe drew it as wide and as high as the screen, out of
shape. The same went for the next photos of its gallery and for extra photos on a
slow connection.

**Decision.** The build reads every large photo's size from the file's header
(`_plugins/photo_size.rb`, a Liquid filter `photo_size`; `catalog_generator.rb`
uses the same reader) and writes it in the page: `data-size` on the link,
`data-image-sizes` for an item's other photos. The script uses those, loads
nothing before opening, and only falls back on the thumbnail when a size is
missing. No gem: the reader is forty lines for the two formats the site has, and
reads the 773 catalogue files in about 10 ms. A file it cannot read gives a
warning, never a failed build, because the shop's catalogue updates are published
by the same build.

The photos open at the same size as before: the script keeps the width given in
`srcset` (1400 or 2000) and takes only the shape from the file, since a few large
copies are narrower than 1400 px (447 px for one Vincent Solheid photo).

The viewer also starts from the copy the thumbnail already shows (`currentSrc`),
not the photo's `src`: on catalogue cards that is the 1400 px file, so the viewer
stayed black until it had arrived. With the large files slowed to 4 s, a
catalogue photo now shows after 0.03 s instead of 4 s.

**Also fixed: Enter pressed twice opened two viewers**, and the page jumped to
the top once they were closed. PhotoSwipe moves the focus into the viewer only
when its opening animation has ended, so the second press still reached the link.
The click handler now ignores the photo links while a viewer is open.

Checked on a local build: the 3,188 sizes in the pages against the files; photos
opened before their thumbnails had loaded, with every photo of the viewer walked
through (WebKit and Chromium): 201 of 201 out of shape before, none after, and
the same on a build dated 1 December, with an exhibition on (330 of 330, none).
Simulator (Safari, iOS 26.3.1), images held back: the shopfront fills the whole
screen before, keeps its shape after.

The shop on the `ecommerce` branch opens photos from product pages with the older
script: when it is brought up to date, those photos need `data-size` (and
`data-image-sizes`) too.

### Lightbox: the photo is fitted again when the opening ends

**Context.** After a scroll down the iPhone browsers' bars are small. PhotoSwipe
measures the screen once, at the tap; the hold then brings the full bars back and
the screen gets 40 px (Safari) to 90 px (Chrome) shorter, but PhotoSwipe only
listens for size changes once its opening animation has ended. Every photo sat
too low, and the tallest ones were cut off at the bottom: the vase of item 352
lost 34 px at Firefox's heights and 29 px at Chrome's.

**Decision.** `pswp.on('openingAnimationEnd', () => pswp.updateSize(true))` in
`openPswp`, in every browser. After a scroll the photo moves up in one step as
the opening ends (20 px in Safari). Where the screen's height does not change
(desktop, or no scroll before) nothing changes.

Checked on a local build: 90 headless readings at the three browsers' heights
(five photos, six runs), none cut off; simulator (Safari, iOS 26.3.1), the vase
whole with the 48 px under it that the caption needs, both bands black, page back
at the same place; desktop pixel-identical, keyboard path and focus unchanged.

**Found on the way, fixed the same day (entry above): a photo opened before its
thumbnail has loaded was stretched.** `lightbox.js` took a photo's shape from
its thumbnail on the page (`naturalWidth`). Thumbnails load lazily: tapped too
early, the size was unknown and PhotoSwipe drew the photo as wide and high as
the screen (a landscape shopfront filled a portrait phone), with nothing to see
until the large file was in. The same went for the next photos of a gallery
whose thumbnails were not in yet, and for an item's extra photos after
`fetchDimensions`' 1 s limit. Seen headless with slow images, with and without
this change; in WebKit on a phone screen the homepage's four interior photos had
no size for up to a second after scrolling to them.

### Lightbox: edge boxes that paint nothing, and a background fade in Chrome on iPhone

**Context.** Two faults of the 2026-12-10 version, seen on Harold's iPhone on
2026-12-12, on HTDev's test page and another site with the same code (the
simulator's Safari shows neither). In Firefox and
Chrome the two edge boxes were painted, and showed as thin black lines at the top
and bottom of the page area while the viewer fades in and out. In Chrome, with the
page held, a band in the page's background colour can stay above and under the
viewer; Chrome does not do it in every session.

**Decision.** `.pswp__edge` carries its colour with `background-color` and
`background-clip: text`: Safari reads the colour from the styles, and nothing is
painted, since the box has no text. Never the `background` shorthand after the
clip lines: it resets them. `lightbox.js` also fades the background of `<html>`
and `<body>` to the viewer's colour and back, with PhotoSwipe's own duration and
easing, when the user agent contains `CriOS/` (Chrome on iPhone), and puts both
inline styles back on `destroy`. An `!important` on the page's background would
defeat it; the site has none. Chrome only, because the page's colour shows dark
behind a photo dragged down to close, and the other browsers have no such band.
The hold and `bgOpacity: 1` stay as they were.

Checked on a local build. Simulator (Safari, iOS 26.3.1): first and last La Choza
photo on `/evenements/` and the homepage's "Gravure sur bois" card, black at both
bands, also 3 s later and, for the two event photos, zoomed in; page back at the
same scroll position. The same build without the boxes still shows the cream and
grey bands. Headless, with a Chrome-on-iPhone user agent: both backgrounds black
while open and both inline styles back after closing; with any other user agent
they never change. Desktop: pixel-identical to before, keyboard path and focus
unchanged. Not seen yet: the fade on real Chrome bands, which need a real iPhone
and a session in which Chrome makes them.

---

## 2026-12-10

### Lightbox: edge boxes for Safari on iOS 26

**Context.** With the page held still behind the lightbox (body `position: fixed`,
kept for Firefox and the shrinking bar), Safari on iOS 26 paints the area behind
its bottom bar and the clock's area in a colour it picks itself when the viewer
appears, while PhotoSwipe's backdrop is still transparent, and keeps it until the
viewer closes. On this site every photo tried opened that way in the iPhone
simulator (iOS 26.3.1): the clock's area in the scrolled navbar's cream
(`#faf9f6`) and a band behind Safari's bar, light grey over the page or dark grey
`#181818` when the footer is under the photo. `/evenements/` and `/catalogue/`
wrap their content in `main.bg-stone-50`, a block with its own background; the
homepage has none under its photos and shows the band all the same. Cause, found
on 2026-12-12 and reproduced on a minimal page: the navbar. The hold makes
`window.scrollY` read 0, `navbar.js` switches the navbar to its top-of-page look
while the viewer fades in, and Safari looks again at that moment and keeps the
half-faded page.

**Decision** (the boxes' paint was removed on 2026-12-14, entry above).
`lightbox.js` adds two empty boxes (`.pswp__edge`, `aria-hidden`) to the viewer
on `firstUpdate`, across its top and bottom in the backdrop's colour
(`var(--pswp-bg)`, `#000`); styles in `assets/css/input.css`, inside
`@supports (-webkit-touch-callout: none)`, so only iPhone and iPad browsers draw
them. Safari then takes black for both areas, every time. The hold and
`bgOpacity: 1` stay as they were. Cost: a 5 px black edge over a photo that fills
the viewer's height (zoomed in). Every size and offset comes from HTDev's
PhotoSwipe playbook ("Hold the page still"), where the cause was measured.

Checked in the simulator before and after on a local build: `/evenements/` first
La Choza photo after 3 swipes (zoomed in, 3 s later, closed, on its side), last La
Choza photo after 4 swipes (footer under it), homepage "Gravure sur bois" card
(caption whole). Page back at the same scroll position after closing. Desktop
Chromium and WebKit, and WebKit iPhone emulation: the boxes are in the page with
no style, screenshots identical to before, axe finds nothing in the viewer.

Rebuilding `style.css` for this also dropped the classes of the old hand-made
lightbox (`_includes/lightbox.html`, removed in `01a7197` without a CSS rebuild);
nothing uses them any more.

---

## 2026-12-09

### The hours notice can outlast the temporary hours

**Context.** The 18h closing now ends on Sat 19 December; the shop opens on
Sundays 13 and 20 December, closes from 24 December to 6 January and reopens
on Thu 7 January 2027. The notice has to stay up until the reopening, after
the 18h hours have ended.

**Decision.** `temporary:` takes an optional `notice_until` (defaults to
`until`). `index.hours_notice.text` may be a list, one paragraph per item. The
Sundays and the closure are told by the notice only: the footer, the homepage
hours and the Store JSON-LD keep the weekly hours (14h-17h from 20 December).

**Changed 2026-12-18.** The shop opens on Thu 24 December after all, 14h-17h (its
usual Thursday hours, so only the notice texts change); closed from 25 December.

---

## 2026-11-24

### Temporary opening hours switch on their own dates

**Context.** The shop closes at 18h instead of 17h from 26 November to
31 December 2026, and the homepage needed a notice. The summer
`holiday_banner` did not fit: a large card, switched by hand, and it hides
Thursday.

**Decision.** `_data/shop.yml` takes an optional `temporary:` block (`from`,
`until`, `closes`, `label`). `_plugins/shop_hours.rb` applies it on the days it
is in force, so the footer, the homepage hours and the Store JSON-LD follow, and
sets `notice_active` until `until`, which shows a small notice under the hero
(`index.hours_notice` in the translations, which spells the dates out). The
nightly rebuild switches both on and off; nobody has to remember. It uses the
same Belgian "today" as the events (`EventStatus.today`, faked with
`EVENTS_TODAY`). After it ends, delete the block or reuse it with new dates and
new notice texts.

---

## 2026-11-10

### GEO pass: AI search access, real 404s, one source for hours

**Findings.** robots.txt blocked `ChatGPT-User`, the fetcher ChatGPT uses when
a user asks about a page, so ChatGPT could not open the site. Unknown URLs
returned the homepage with a 200 (no `404.html`, so Pages fell back to
`index.html`). The Store JSON-LD said Thu/Fri 13:30-17:30 and Sat 10-17 while
the page said 14h-17h; hours were typed in three places.

**Decisions.**
- robots.txt blocks AI *training* crawlers only (current names added the same
  day: ClaudeBot, meta-externalagent, Applebot-Extended, Bytespider). Search and user-triggered
  fetchers (OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User,
  Claude-SearchBot, Claude-User) stay allowed. Separately, the Cloudflare zone
  returns 403 to GPTBot and ClaudeBot user agents (a zone-level AI bot block,
  dashboard-side, not in this repo); spoofed search-bot user agents get 200.
- `404.html` exists, built per language by polyglot; Pages serves the nearest
  one with a real 404. Its front matter `noindex: true` makes the layout emit
  `noindex` and skip canonical/hreflang; `sitemap: false` keeps it out of the
  sitemap.
- Opening hours live in `_data/shop.yml`, read by the footer, the homepage and
  the Store JSON-LD (which honours `holiday_banner`).
- Store JSON-LD is `["Store", "ArtGallery"]` with `@id`
  `https://ateliersauvageheusy.be/#store`, a description, and `sameAs` for
  Instagram, Facebook and the Google Business Profile. The GBP share link
  (`share.google/h6HDnjaBVTLN6UkZ0`) resolves to Knowledge Graph id
  `/g/11zjx0w4md`, recorded as `https://www.google.com/search?kgmid=/g/11zjx0w4md`.
- `/evenements/` carries `ExhibitionEvent` JSON-LD per event, built from the
  event front matter (`_includes/event-schema.html`).

**Not done (dashboard or client side).** Cloudflare Email Address Obfuscation
replaces the footer email with `[email protected]` for clients without
JavaScript, i.e. most AI crawlers. Turning it off is a Scrape Shield setting.

---

## 2026-10-26

### Catalog update: a missing photo fails the whole run

**Finding.** Lot 392 was added to the Sheet before its photo reached Drive. The
image-coverage check in `update_catalog.py` stops the run, so none of the other
lots' edits went live until the photo was uploaded and the update re-run. The
failed lot is named in `scripts/.last_run.json` (`missing_lots`), which is what
the Sheets popup shows. Quarantining just that lot (unlike the data rules above)
was considered and not done; revisit if it keeps happening.

### Catalog update: check out latest main

**Context.** A double click queued a second run behind the first (concurrency
group). It checked out the commit it was dispatched on, so after the first run
pushed it rebuilt on a stale tree and hit a rebase conflict on
`.last_run.json` and `catalog_validation.json`. Nothing was lost, but the
failure emailed a red "Run failed".

**Decision.** The update job checks out `ref: main`, so a queued run starts from
what the previous run pushed and normally finds nothing to commit.

---

## 2026-10-19

### Meta assets and the Ads MCP

Business portfolio "Atelier Sauvage Heusy" `717742644715095` owns the ad account
"Atelier Sauvage Ads" `1682492246265215` (EUR), the Pixel/dataset
`1719009352576992` and the Page "Atelier Sauvage" `1046438385209103`. Grant
people or agencies access from that portfolio only (procedure in
`HTDev/business/SOPs/Meta access SOP.md`, outside this repo).

Meta's official Ads MCP (`https://mcp.facebook.com/ads`, OAuth, no token) is
configured locally for this repo. Its OAuth grant reaches every portfolio on
Harold's Facebook login and the consent screen cannot narrow it, so the scope is
enforced locally (all of it under the gitignored `.claude/`):

- `settings.local.json` denies every write tool.
- `hooks/meta_ads_guard.py` (PreToolUse) allows only listed read tools, blocks
  the cross-portfolio listings, and requires every ID in a call to be one of the
  root IDs above or one returned by an earlier allowed call. Fails closed.
- The same script (PostToolUse) appends returned IDs to
  `hooks/meta-ads-seen-ids.txt`. Delete that file to reset what was learned.

New tools Meta adds are blocked until added to `READ_TOOLS` in the script.

---

## 2026-09-02

### Publish from CI, not Cloudflare's Git integration

**Context.** In July 2026 the Cloudflare Pages Git integration silently
disconnected. No build ran for 23 days. The catalog Action, git and
`scripts/.last_run.json` all stayed green while the site served a stale build.
It was noticed only because a human looked at the live site. Reconnecting is
dashboard-only — there is no API or `wrangler` command for it.

**Decision.** `.github/workflows/deploy.yml` builds with Jekyll and publishes
with `wrangler pages deploy`. The Pages Git integration is disconnected, so CI
is the sole publisher.

**Consequences.** A failed publish is a failed workflow run: red in Actions,
emailed, and for catalog runs written into `.last_run.json` in French so the
client's Sheets popup shows it. The trade-off is that if Actions breaks, there
is no silent fallback — but Actions breaking is loud, which is the property that
was missing.

### Verify deploys via the Pages API, not the public URL

**Context.** The natural check after publishing is "does the live site serve
this build?". It cannot be done: Cloudflare's bot protection returns **403 to
the GitHub runner's datacenter IP**, regardless of user-agent. Eight attempts,
eight 403s, while the deploy itself had succeeded.

**Decision.** The verify step checks (1) the deployment URL wrangler just
created serves the sitemap this run built, and (2) the Pages API reports that
same deployment as the project's `canonical_deployment`.

**Consequences.** Together these catch a stale deployment or one that landed on
a preview branch by mistake. What they cannot see is the custom domain mapping.
A WAF skip rule keyed to a secret header would restore that, but it needs
dashboard config and behaves differently across Cloudflare plans, so it is not
worth it unless domain mapping becomes a live risk.

### Catalog data: normalise, quarantine, warn — never fail the run

**Context.** The pipeline wrote the Google Sheet to CSV verbatim. Two prices
carried a trailing space and one description carried an embedded newline that
split its CSV row across two lines. Harmless as display text; not harmless once
a price becomes a charge.

**Decision.** `scripts/validate.py` sits between reading the sheet and writing
the CSV, in three tiers:

- **Normalise silently** — trim, collapse newlines, strip currency symbols and
  thousands separators, canonicalise `statut` and `category` with accent folding
  so `decoration` matches `Décoration`.
- **Quarantine one item** — a structurally unusable row (no number, duplicate)
  is dropped; an ambiguous price only costs that item its `sellable` flag and it
  still appears in the catalogue.
- **Warn, block nothing** — large price moves, items returning from sold, a
  sharp drop in item count, unknown categories.

**Consequences.** One bad cell never costs the client their other twenty edits.
Prices are never guessed at: `1.250` could be 1250 or 1.25, so it is reported
rather than interpreted. Findings surface in French through the existing
`.last_run.json` popup, so there is no new surface for the client to learn.

### Item numbers are text, and we do not renumber

**Context.** 62 of 265 items use letter suffixes — `24b`, `170c`, `219f` — a
historical convention for grouping related pieces. New items are numeric, but
`190b` was added in September 2026, so the convention is still in use.

**Decision.** Item numbers are `TEXT` everywhere: the D1 primary key, the URL
segment, Stripe metadata. The old numbering is left alone.

**Consequences.** An `INTEGER` key would silently drop a quarter of the
catalogue. Renumbering was considered and rejected: it means a coordinated
rename of ~400 image files across Drive *and* git with no transaction protecting
it, and the image filename is the join key to the Sheet. A `TEXT` key costs
nothing.

### Generate the sitemap; one canonical per page

**Context.** `sitemap.xml` was a hand-written stub listing one URL with a
`lastmod` from October 2025. Separately, every page carried two
`<link rel="canonical">` tags — one hand-written, one from `{% I18n_Headers %}` —
which contradicted each other on non-default languages. Google discards all
canonicals when it finds conflicting ones, which is why URL Inspection reported
`User-declared canonical: None`.

**Decision.** The sitemap is generated from `site.html_pages`, 16 URLs with full
hreflang. The hand-written canonical was deleted; polyglot's is language-aware
and correct.

**Consequences.** New pages appear in the sitemap automatically, including the
per-item catalogue pages when those land. A small `_plugins` hook also corrects
polyglot's `x-default`, which its own relativizer was rewriting to the wrong
language.

### `atelier-refresher` is documented here but deployed by hand

**Context.** The homepage Instagram feed depends on a Worker that existed only
in the Cloudflare dashboard for nine months — not in this repo or any notes.

**Decision.** `workers/atelier-refresher/` records it as deployed. It is
deliberately **not** wired into CI: the deploy token carries only
`Cloudflare Pages: Edit`, so the pipeline cannot touch Workers even by accident.

**Consequences.** Redeploying it needs a temporary Workers-scoped token, minted
for the occasion and revoked afterwards. See that directory's README.

*Changed 2026-11-18:* the Mac's account-scoped wrangler token (loaded by the
client folder's `.envrc`) now covers Workers and KV, so no token is minted for
the occasion: `direnv exec . npx wrangler deploy` from the Worker's directory.
CI's token is unchanged (Pages only).

### E-commerce direction (decided, not built; parked 2026-12-15 for quote requests)

Stripe Checkout on the existing static site, with a cart, shipping by a
specialist art carrier, Belgium at launch. Order state lives in **D1**, not KV,
because KV is eventually consistent and a stale read lets two buyers claim the
same one-of-a-kind item. Full brief in [`ecommerce-brief.md`](ecommerce-brief.md).

### Meta Conversions API parked

Blocked on a Meta-side token generation bug since June 2026, and the branch had
drifted months behind `main`. Deleted and archived as the git tag
`archive/meta-capi`; it will be rebuilt alongside the e-commerce work.

---

## Traps worth knowing

Things that cost time to discover.

**Jekyll copies unknown top-level directories into `_site`.** `scripts/*.py` was
publicly downloadable from the live site for months as a result. `docs/`,
`workers/` and `scripts/` are now in the `exclude` list in `_config.yml`. Add
any new top-level directory there unless it is meant to be served.
`functions/` is the deliberate exception: Cloudflare Pages needs it at the
deploy root and compiles it rather than serving the source.

**Every page needs a dark photo header.** The navbar is white text on a
transparent bar until the visitor scrolls, so a page without the `<header>` hero
(see `mentions.html`) has an invisible menu. The first 404 page shipped that way
(2026-11-10). Copy the hero block when adding a page.

**Cloudflare's edge cache outlives the file.** Assets are served with
`s-maxage=604800`. A file removed from a deployment can keep being served for
seven days. Check with a cache-buster query string before concluding something
is still deployed, and purge from Caching → Configuration → Purge Custom URLs.

**HTTP 200 is not proof a file exists.** Before `404.html` was added
(2026-11-10), Pages served `index.html` with a 200 for unmatched paths. It now
returns a 404, but deleting `404.html` would silently bring the fallback back.
Check the content type or the body, not just the status code.

**`workflow_dispatch` resolves workflows from the default branch.** A workflow
that exists only on a feature branch cannot be dispatched at all, even when
targeting that branch. It must land on `main` first. `[skip ci]` in the commit
message is honoured by both GitHub Actions and Cloudflare, which is how to merge
a deploy workflow without immediately triggering it.

**Polyglot re-runs generators for every language.** `Site#process` forks a full
Jekyll pipeline per language, so a `Generator` runs once per language and writes
into that language's destination. Its URL-relativization hook registers on
`:site, :post_render`, *after* generators, so generator-created pages are
localized correctly. Anything hooking `post_render` after polyglot needs
`priority: :low` to win, and should be restricted to HTML — `site.pages`
includes `sitemap.xml`.

**`update_csv()` rewrites the CSV wholesale from the Sheet.** Anything written
into `_database/catalog.csv` by another process is erased on the next catalog
run. The Sheet is the source of truth; write back there, which will need the
OAuth scope widened from `spreadsheets.readonly` to `spreadsheets` *and* the
service account given Editor access on the Sheet itself. Both gates, or it fails
confusingly.

**Cloudflare blocks CI from fetching the site.** See the deploy verification
decision above. Any future health check that runs in Actions has the same
problem.
