// The quote request's logic, without network or storage: checking a request against the build's
// /catalogue.json, and the two emails (to the shop in French, to the visitor in their language). The shop writes its quote
// itself, answering the request email (Harold, 2026-12-22; before, a pre-written quote and an "Écrire le devis" button).
// Used by functions/api/devis.js; tested by quote/core.test.mjs (`node --test quote/`).
//
// Client-facing texts: no em-dash (HTDev rule).


export const SITE = "https://ateliersauvageheusy.be";
export const LANGS = ["fr", "en", "nl", "de"];
export const MAX_ITEMS = 20; // same limit in assets/js/quote.js
export const SAFE_NUMBER = /^[0-9A-Za-z]{1,20}$/; // same rule in _plugins/catalog_generator.rb

const LIMITS = { first_name: 80, last_name: 80, email: 200, street: 150, postcode: 12, town: 100, message: 3000 };

// One line, no control characters (names and towns end up in email subjects and headers).
export const line = (value, max) =>
  String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

export const text = (value, max) =>
  String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ")
    .trim()
    .slice(0, max);

export const pickLang = (value) => (LANGS.includes(value) ? value : "fr");

// The live site: its own domain, and the project's own pages.dev name (previews are <branch or hash>.atelier-sauvage.pages.dev).
// There the Function never falls back on Turnstile's test secret, nor answers "ok" to a request no email carried.
export const isProduction = (hostname) =>
  /^(www\.)?ateliersauvageheusy\.be$/.test(hostname) || hostname === "atelier-sauvage.pages.dev";

/**
 * Checks a request body against the catalogue.
 * Returns { record } when it is good, { spam: true } for a filled honeypot, or { error, status, items? }.
 * `catalogue` is the parsed /catalogue.json: { countries: [...], items: { "<number>": { description, prix, sold } } }.
 */
export function checkRequest(body, catalogue) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "generic", status: 400 };

  // Bots fill the hidden field: pretend it worked, do nothing.
  if (line(body.website, 200)) return { spam: true };

  const lang = pickLang(body.lang);

  if (!Array.isArray(body.items) || body.items.length === 0) return { error: "empty", status: 400 };
  if (body.items.length > MAX_ITEMS) return { error: "generic", status: 400 };
  const numbers = [];
  for (const raw of body.items) {
    if (typeof raw !== "string" || !SAFE_NUMBER.test(raw.trim())) return { error: "generic", status: 400 };
    if (!numbers.includes(raw.trim())) numbers.push(raw.trim());
  }

  // First and last name come in two fields (Belgians often write the surname first: the shop needs to
  // know which is which for the invoice); `name` is the two together, for greetings and subjects.
  const first_name = line(body.first_name, LIMITS.first_name);
  const last_name = line(body.last_name, LIMITS.last_name);
  const fields = {
    first_name,
    last_name,
    name: `${first_name} ${last_name}`.trim(),
    email: line(body.email, LIMITS.email),
    country: line(body.country, 2).toUpperCase(),
    street: line(body.street, LIMITS.street),
    postcode: line(body.postcode, LIMITS.postcode),
    town: line(body.town, LIMITS.town),
    message: text(body.message, LIMITS.message),
  };
  const countries = Array.isArray(catalogue?.countries) ? catalogue.countries : [];
  if (!fields.first_name || !fields.last_name || !fields.email || !fields.street || !fields.postcode || !fields.town || !countries.includes(fields.country)) {
    return { error: "missing", status: 400 };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return { error: "email", status: 400 };
  if (!/^[0-9A-Za-z][0-9A-Za-z -]*$/.test(fields.postcode)) return { error: "missing", status: 400 };

  // Names and prices come from the build, never from the request. A piece sold since the visitor
  // added it is refused, so the visitor can take it out and send the rest.
  const items = [];
  const unavailable = [];
  for (const number of numbers) {
    const live = catalogue?.items?.[number];
    if (!live || live.sold) unavailable.push(number);
    else items.push({ number, description: String(live.description || ""), prix: String(live.prix || "") });
  }
  if (unavailable.length) return { error: "unavailable", status: 409, items: unavailable };

  return { record: { lang, ...fields, items } };
}

// ── emails ──────────────────────────────────────────────────────────────────

export const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const euros = (prix) => (/^\d+$/.test(prix) ? `${prix} €` : prix || "");

const itemUrl = (lang, number) => `${SITE}${lang === "fr" ? "" : `/${lang}`}/catalogue/${encodeURIComponent(number)}/`;

export const FONT = "font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#292524";

const COUNTRIES = {
  fr: { BE: "Belgique", NL: "Pays-Bas", DE: "Allemagne", FR: "France", LU: "Luxembourg" },
  en: { BE: "Belgium", NL: "Netherlands", DE: "Germany", FR: "France", LU: "Luxembourg" },
  nl: { BE: "België", NL: "Nederland", DE: "Duitsland", FR: "Frankrijk", LU: "Luxemburg" },
  de: { BE: "Belgien", NL: "Niederlande", DE: "Deutschland", FR: "Frankreich", LU: "Luxemburg" },
};

const LANGUAGE_NAMES_FR = { fr: "français", en: "anglais", nl: "néerlandais", de: "allemand" };

const placeOf = (r) => `${r.street}, ${r.postcode} ${r.town}, ${(COUNTRIES[r.lang] || COUNTRIES.fr)[r.country] || r.country}`;

// What the shop's answer must say: what the terms of sale promise the customer a quote holds (_includes/conditions/,
// "vous recevez un devis : le prix des objets et de la livraison, le délai, et les défauts connus"). Falco is the shop's
// invoicing program.
const SHOP_REPLY_INTRO = "Clique sur Répondre : ta réponse part chez le client. Écris-lui, si possible dans sa langue :";
const SHOP_REPLY = [
  "le prix de la livraison et le total, ou une autre solution si la livraison n'est pas possible ;",
  "le délai de livraison (sans délai écrit, c'est au plus tard 30 jours après la vente) ;",
  "les défauts connus de chaque objet, s'il y en a ;",
  "comment accepter : avec une des phrases de l'e-mail de confirmation qu'il a reçu (elles disent qu'il s'engage à payer le total ; la loi le demande).",
];
// Parcels to these countries: packaging rules the shop has to meet first (docs/quote-request-brief.md, section 5).
const SHOP_PACKAGING = {
  DE: "Livraison en Allemagne : avant d'y envoyer un colis, la loi allemande demande de s'enregistrer et de payer pour le recyclage des emballages. Sans cette formalité : livrer soi-même en reprenant les couvertures et les emballages, ou proposer au client de venir chercher l'objet.",
  FR: "Livraison en France : avant d'y envoyer un colis, la loi française demande de s'enregistrer et de payer pour le recyclage des emballages. Sans cette formalité : livrer soi-même en reprenant les couvertures et les emballages, ou proposer au client de venir chercher l'objet.",
};
const SHOP_STEPS = [
  "Quand le client accepte en écrivant qu'il s'engage à payer le total (et, si tu as signalé des défauts, qu'il les accepte sur une ligne à part), vérifier que les objets sont encore là.",
  "Faire la facture dans Falco et l'envoyer au client par e-mail, en écrivant que la vente est confirmée. Mettre les objets en « Vendu » dans le tableau du catalogue.",
  "Livrer une fois le virement reçu.",
];

/** The shop's email, in French. Reply-To is the visitor: answering it writes to them. */
export function shopEmail(record) {
  const r = record;
  const packaging = SHOP_PACKAGING[r.country] || "";
  const country = COUNTRIES.fr[r.country] || r.country;
  const where = `${r.street}, ${r.postcode} ${r.town} (${country})`;
  const numbers = r.items.map((i) => i.number).join(", ");
  const total = r.items.reduce((sum, i) => sum + (/^\d+$/.test(i.prix) ? Number(i.prix) : 0), 0);
  const subject = `Demande de devis : n° ${numbers} · ${r.postcode} ${r.town} (${country})`;
  const language = LANGUAGE_NAMES_FR[r.lang] || r.lang;

  const rows = [
    ["Prénom", esc(r.first_name)],
    ["Nom", esc(r.last_name)],
    ["E-mail", `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>`],
    ["Livraison vers", esc(where)],
    ["Langue", r.lang === "fr" ? "français" : `${language} (si possible, répondre en ${language})`],
  ]
    .map(([k, v]) => `<tr><td style="padding:3px 16px 3px 0;color:#78716c;vertical-align:top">${k}</td><td style="padding:3px 0">${v}</td></tr>`)
    .join("");

  const itemRows = r.items
    .map(
      (i) => `<tr>
<td style="padding:8px 12px 8px 0;vertical-align:top"><a href="${itemUrl("fr", i.number)}"><img src="${SITE}/assets/img/catalog/480/${encodeURIComponent(i.number)}-480.webp" width="64" alt="" style="display:block;border:0;border-radius:2px"></a></td>
<td style="padding:8px 12px 8px 0;vertical-align:top"><a href="${itemUrl("fr", i.number)}" style="color:#292524">n° ${esc(i.number)} · ${esc(i.description)}</a></td>
<td style="padding:8px 0;vertical-align:top;white-space:nowrap;font-weight:bold">${esc(euros(i.prix))}</td>
</tr>`
    )
    .join("");

  const html = `<div style="${FONT}">
<p>Nouvelle demande de devis reçue sur le site.</p>
<table style="border-collapse:collapse;${FONT}">${rows}</table>
${r.message ? `<p style="margin:16px 0 4px;color:#78716c">Message :</p><p style="margin:0;white-space:pre-wrap">${esc(r.message)}</p>` : ""}
<p style="margin:20px 0 4px;font-weight:bold">Objets (${r.items.length})</p>
<table style="border-collapse:collapse;${FONT}">${itemRows}</table>
<p style="margin:8px 0 0">Total des objets : <b>${total} €</b> (sans la livraison)</p>
<p style="margin:20px 0 4px;font-weight:bold">Ta réponse</p>
<p style="margin:0 0 4px">${esc(SHOP_REPLY_INTRO)}</p>
<ul style="margin:0;padding-left:20px">${SHOP_REPLY.map((s) => `<li style="margin:0 0 4px">${esc(s)}</li>`).join("")}</ul>
${packaging ? `<p style="margin:8px 0 0">${esc(packaging)}</p>
` : ""}<p style="margin:20px 0 4px;font-weight:bold">Et ensuite</p>
<ol style="margin:0;padding-left:20px">${SHOP_STEPS.map((s) => `<li style="margin:0 0 4px">${esc(s)}</li>`).join("")}</ol>
<p style="margin:24px 0 0;color:#78716c;font-size:13px">Répondre à cet e-mail écrit aussi directement à ${esc(r.name)} (${esc(r.email)}).${r.id ? ` Référence : ${esc(r.id)}` : ""}</p>
</div>`;

  const textBody = [
    "Nouvelle demande de devis reçue sur le site.",
    "",
    `Prénom : ${r.first_name}`,
    `Nom : ${r.last_name}`,
    `E-mail : ${r.email}`,
    `Livraison vers : ${where}`,
    `Langue : ${language}`,
    ...(r.message ? ["", "Message :", r.message] : []),
    "",
    `Objets (${r.items.length}) :`,
    ...r.items.map((i) => `- n° ${i.number} · ${i.description} · ${euros(i.prix)}\n  ${itemUrl("fr", i.number)}`),
    "",
    `Total des objets : ${total} € (sans la livraison)`,
    "",
    "Ta réponse :",
    SHOP_REPLY_INTRO,
    ...SHOP_REPLY.map((s) => `- ${s}`),
    "",
    ...(packaging ? [packaging, ""] : []),
    "Et ensuite :",
    ...SHOP_STEPS.map((s, n) => `${n + 1}. ${s}`),
    "",
    `Répondre à cet e-mail écrit aussi directement à ${r.name} (${r.email}).${r.id ? ` Référence : ${r.id}` : ""}`,
  ].join("\n");

  return { subject, html, text: textBody };
}

const VISITOR = {
  fr: {
    subject: "Votre demande de devis à l'Atelier Sauvage",
    hello: (name) => `Bonjour ${name},`,
    received: "Merci pour votre demande de devis. Nous l'avons bien reçue, pour ces objets :",
    number: "n°",
    delivery: "Livraison vers :",
    next: "La livraison n'est pas toujours possible : nous étudions chaque demande au cas par cas et vous répondons par e-mail dans les 5 jours ouvrables (plus tard pendant nos fermetures), avec un prix ou pour chercher une solution ensemble.",
    onSale: "Tant que la vente n'est pas conclue, les objets restent en vente, au magasin comme sur le site.",
    reply: "Une question, une précision ? Répondez simplement à cet e-mail.",
    accept: "Si notre réponse vous convient, acceptez-la en y répondant par l'une de ces phrases :",
    acceptLines: ["« J'accepte ce devis avec la livraison et je m'engage à payer le total indiqué. »", "« J'accepte ce devis, je viens chercher mon achat au magasin et je m'engage à payer le total indiqué. »"],
    acceptDefects: "Et si nous vous signalons des défauts, ajoutez sur une ligne à part : « J'accepte les défauts connus décrits dans ce devis. »",
    bye: "À bientôt,",
  },
  en: {
    subject: "Your quote request at Atelier Sauvage",
    hello: (name) => `Hello ${name},`,
    received: "Thank you for your quote request. We have received it, for these pieces:",
    number: "no.",
    delivery: "Delivery to:",
    next: "Delivery is not always possible: we look at each request individually and will reply by email within 5 working days (later when we are closed), with a price or to look for a solution together.",
    onSale: "Until the sale is agreed, the pieces stay on sale, in the shop and on the site.",
    reply: "A question, or something to add? Just reply to this email.",
    accept: "If our reply suits you, accept it by answering with one of these sentences:",
    acceptLines: ["\"I accept this quote with delivery and agree to pay the total shown.\"", "\"I accept this quote, I will collect my purchase from the shop and agree to pay the total shown.\""],
    acceptDefects: "And if we point out any defects, add on a separate line: \"I accept the known defects described in this quote.\"",
    bye: "Best wishes,",
  },
  nl: {
    subject: "Je offerteaanvraag bij Atelier Sauvage",
    hello: (name) => `Hallo ${name},`,
    received: "Bedankt voor je offerteaanvraag. We hebben je aanvraag goed ontvangen, voor deze objecten:",
    number: "nr.",
    delivery: "Levering naar:",
    next: "Levering is niet altijd mogelijk: we bekijken elke aanvraag apart en antwoorden je per e-mail binnen 5 werkdagen (later tijdens onze sluitingsperiodes), met een prijs of om samen een oplossing te zoeken.",
    onSale: "Zolang de verkoop niet rond is, blijven de objecten te koop, in de winkel en op de site.",
    reply: "Een vraag, of wil je iets toevoegen? Antwoord gewoon op deze e-mail.",
    accept: "Past ons antwoord je, aanvaard het dan door te antwoorden met een van deze zinnen:",
    acceptLines: ["‘Ik ga akkoord met deze offerte met levering en verbind me ertoe het vermelde totaal te betalen.’", "‘Ik ga akkoord met deze offerte, haal mijn aankoop in de winkel op en verbind me ertoe het vermelde totaal te betalen.’"],
    acceptDefects: "En als we gebreken vermelden, voeg dan op een aparte regel toe: ‘Ik aanvaard de bekende gebreken die in deze offerte staan.’",
    bye: "Tot binnenkort,",
  },
  de: {
    subject: "Ihre Angebotsanfrage beim Atelier Sauvage",
    hello: (name) => `Guten Tag ${name},`,
    received: "Vielen Dank für Ihre Angebotsanfrage. Wir haben sie für folgende Objekte erhalten:",
    number: "Nr.",
    delivery: "Lieferung nach:",
    next: "Eine Lieferung ist nicht immer möglich: Wir prüfen jede Anfrage einzeln und antworten Ihnen per E-Mail innerhalb von 5 Werktagen (während unserer Schließzeiten später), mit einem Preis oder um gemeinsam nach einer Lösung zu suchen.",
    onSale: "Solange der Kauf nicht abgeschlossen ist, stehen die Objekte weiterhin zum Verkauf, im Laden wie auf der Website.",
    reply: "Eine Frage oder eine Ergänzung? Antworten Sie einfach auf diese E-Mail.",
    accept: "Wenn Ihnen unsere Antwort zusagt, nehmen Sie sie an, indem Sie mit einem dieser Sätze antworten:",
    acceptLines: ["„Ich nehme dieses Angebot mit Lieferung an und verpflichte mich, den angegebenen Gesamtbetrag zu zahlen.“", "„Ich nehme dieses Angebot an, hole meinen Einkauf im Laden ab und verpflichte mich, den angegebenen Gesamtbetrag zu zahlen.“"],
    acceptDefects: "Und wenn wir Mängel nennen, fügen Sie in einer eigenen Zeile hinzu: „Ich akzeptiere die in diesem Angebot beschriebenen bekannten Mängel.“",
    bye: "Bis bald,",
  },
};

// The emails the website sends end with the shop and, as company law asks (CSA art. 2:20), the company behind it.
// Keep the company line in step with _data/shop.yml (company).
export const SIGNATURE = ["Atelier Sauvage", "Chaussée de Theux 59, 4802 Verviers", "ateliersauvageheusy.be"];
export const COMPANY = "HAMAPA SRL · Avenue Prince Baudouin 19, 4802 Verviers · BE 1000.380.596 · RPM Liège, division Verviers";
export const companyHtml = `<p style="margin:20px 0 0;color:#78716c;font-size:13px">${esc(COMPANY)}</p>`;

/** The EU notice on the legal guarantee (Regulation (EU) 2025/1960), attached to the visitor's copy. */
export const noticeFile = (lang) => {
  const l = pickLang(lang);
  return {
    path: `/assets/legal/garantie-legale-${l}.pdf`,
    filename: { fr: "Garantie légale.pdf", en: "Legal guarantee.pdf", nl: "Wettelijke garantie.pdf", de: "Gewährleistung.pdf" }[l],
  };
};

/** The terms of sale as a PDF, attached to the visitor's copy: the page /livraison-retours/ (scripts/conditions_pdf.mjs). */
export const termsFile = (lang) => {
  const l = pickLang(lang);
  return {
    path: `/assets/legal/conditions-${l}.pdf`,
    filename: { fr: "Conditions de vente.pdf", en: "Terms of sale.pdf", nl: "Verkoopvoorwaarden.pdf", de: "Verkaufsbedingungen.pdf" }[l],
  };
};

/**
 * To the shop, when the visitor's copy did not go out, or went out without its two PDFs: they hold what the law wants the
 * customer to have in hand before buying, so they must travel with the quote instead.
 */
export function copyProblemEmail(record, { sent = false, attached = false } = {}) {
  const r = record;
  const lines = [
    sent
      ? `La copie automatique de la demande est partie chez ${r.name} (${r.email}), mais sans ses deux PDF (conditions de vente et garantie légale).`
      : `La copie automatique de la demande n'a pas pu être envoyée à ${r.name} (${r.email}).`,
    attached
      ? "Les deux PDF sont joints à cet e-mail : les ajouter au devis avant de l'envoyer. Le client doit les avoir reçus avant d'acheter."
      : "Les deux PDF manquent aussi ici : prévenir Harold avant d'envoyer le devis. Le client doit les avoir reçus avant d'acheter.",
    ...(sent ? [] : ["Si le devis revient aussi en erreur, l'adresse e-mail est sans doute mal écrite."]),
  ];
  return {
    subject: `À joindre au devis de ${r.name} : les conditions de vente`,
    html: `<div style="${FONT}">${lines.map((l) => `<p>${esc(l)}</p>`).join("")}</div>`,
    text: lines.join("\n\n"),
  };
}

/** The visitor's copy, in their language. Reply-To is the shop. The two PDFs (terms, EU notice) go with it, unannounced
 * in the text (Harold, 2026-12-23: the line about them read as clutter). */
export function visitorEmail(record) {
  const r = record;
  const t = VISITOR[r.lang] || VISITOR.fr;
  const where = placeOf(r);

  const itemList = r.items
    .map(
      (i) =>
        `<li style="margin:0 0 6px"><a href="${itemUrl(r.lang, i.number)}" style="color:#292524">${esc(i.description)}</a> <span style="color:#78716c">(${t.number} ${esc(i.number)}, ${esc(euros(i.prix))})</span></li>`
    )
    .join("");

  const html = `<div style="${FONT}">
<p>${esc(t.hello(r.name))}</p>
<p>${esc(t.received)}</p>
<ul style="padding-left:20px;margin:0 0 16px">${itemList}</ul>
<p>${esc(t.delivery)} ${esc(where)}</p>
<p>${esc(t.next)}</p>
<p>${esc(t.onSale)}</p>
<p style="margin-bottom:4px">${esc(t.accept)}</p>
<ul style="padding-left:20px;margin:0 0 8px">${t.acceptLines.map((s) => `<li style="margin:0 0 4px">${esc(s)}</li>`).join("")}</ul>
<p>${esc(t.acceptDefects)}</p>
<p>${esc(t.reply)}</p>
<p>${esc(t.bye)}<br>${SIGNATURE.map(esc).join("<br>").replace("ateliersauvageheusy.be", `<a href="${SITE}${r.lang === "fr" ? "" : `/${r.lang}`}/" style="color:#292524">ateliersauvageheusy.be</a>`)}</p>
${companyHtml}
</div>`;

  const textBody = [
    t.hello(r.name),
    "",
    t.received,
    ...r.items.map((i) => `- ${i.description} (${t.number} ${i.number}, ${euros(i.prix)})\n  ${itemUrl(r.lang, i.number)}`),
    "",
    `${t.delivery} ${where}`,
    "",
    t.next,
    t.onSale,
    "",
    t.accept,
    ...t.acceptLines.map((s) => `- ${s}`),
    t.acceptDefects,
    "",
    t.reply,
    "",
    t.bye,
    ...SIGNATURE,
    "",
    COMPANY,
  ].join("\n");

  return { subject: t.subject, html, text: textBody };
}
