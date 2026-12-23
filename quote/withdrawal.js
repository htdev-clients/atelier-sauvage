// The online withdrawal statement (functions/api/retractation.js): checking it, the shop's email (French) and the
// acknowledgement to the customer (their language), which must hold the statement and the date and time it was
// received. Tested by quote/withdrawal.test.mjs. Client-facing texts: no em-dash (HTDev rule).

import { COMPANY, FONT, SIGNATURE, companyHtml, esc, line, pickLang, text } from "./core.js";

const LIMITS = { first_name: 80, last_name: 80, email: 200, contract: 500, message: 2000 };

/**
 * Returns { record } when the statement is complete, or { error, status }. No honeypot here: a browser that fills
 * the hidden field in would make the page say "received" for a statement nobody has. Turnstile keeps the bots out.
 * The statement holds what the law asks for: the name, what identifies the contract, the email for the acknowledgement.
 */
export function checkWithdrawal(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "generic", status: 400 };
  const first_name = line(body.first_name, LIMITS.first_name);
  const last_name = line(body.last_name, LIMITS.last_name);
  const record = {
    lang: pickLang(body.lang),
    first_name,
    last_name,
    name: `${first_name} ${last_name}`.trim(),
    email: line(body.email, LIMITS.email),
    contract: text(body.contract, LIMITS.contract),
    message: text(body.message, LIMITS.message),
  };
  if (!first_name || !last_name || !record.email || !record.contract) return { error: "missing", status: 400 };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) return { error: "email", status: 400 };
  return { record };
}

/** "15/12/2026 à 13:08" style date and time in Belgian time, in the customer's language. */
export function receivedLabel(iso, lang) {
  const t = ACK[lang] || ACK.fr;
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("fr-BE", { timeZone: "Europe/Brussels", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("fr-BE", { timeZone: "Europe/Brussels", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  return t.at(date, time);
}

const ACK = {
  fr: {
    subject: "Votre rétractation : accusé de réception",
    hello: (n) => `Bonjour ${n},`,
    intro: "Nous avons bien reçu votre déclaration de rétractation. Voici ce que vous nous avez envoyé :",
    at: (d, t) => `le ${d} à ${t} (heure belge)`,
    received: "Reçue",
    first_name: "Prénom",
    last_name: "Nom",
    email: "E-mail",
    contract: "Ce que vous avez acheté",
    message: "Message",
    next: "Nous vous écrivons très vite pour organiser la suite. Si votre achat donne droit à la rétractation et que le délai est respecté, nous vous remboursons au plus tard 14 jours après la réception de cette déclaration (nous pouvons attendre d'avoir récupéré l'objet, ou la preuve que vous l'avez renvoyé). De votre côté, si vous avez déjà reçu l'objet, renvoyez-le ou rapportez-le, à vos frais, au plus tard 14 jours après l'envoi de cette déclaration.",
    keep: "Gardez cet e-mail : il prouve la date de votre rétractation.",
    bye: "À bientôt,",
  },
  en: {
    subject: "Your withdrawal: acknowledgement of receipt",
    hello: (n) => `Hello ${n},`,
    intro: "We have received your withdrawal statement. This is what you sent us:",
    at: (d, t) => `on ${d} at ${t} (Belgian time)`,
    received: "Received",
    first_name: "First name",
    last_name: "Last name",
    email: "Email",
    contract: "What you bought",
    message: "Message",
    next: "We will write to you shortly to arrange what comes next. If your purchase carries the right of withdrawal and the deadline is met, we will refund you no later than 14 days after we received this statement (we may wait until we have the item back, or proof that you have sent it). For your part, if you have already received the item, send it back or bring it back, at your own cost, no later than 14 days after sending this statement.",
    keep: "Keep this email: it proves the date of your withdrawal.",
    bye: "Best wishes,",
  },
  nl: {
    subject: "Je herroeping: ontvangstbevestiging",
    hello: (n) => `Hallo ${n},`,
    intro: "We hebben je verklaring van herroeping goed ontvangen. Dit heb je ons gestuurd:",
    at: (d, t) => `op ${d} om ${t} (Belgische tijd)`,
    received: "Ontvangen",
    first_name: "Voornaam",
    last_name: "Achternaam",
    email: "E-mail",
    contract: "Wat je gekocht hebt",
    message: "Bericht",
    next: "We schrijven je snel om het vervolg te regelen. Als je aankoop recht geeft op herroeping en de termijn is nageleefd, betalen we je uiterlijk 14 dagen na ontvangst van deze verklaring terug (we mogen wachten tot we het object terug hebben, of tot je aantoont dat je het hebt teruggestuurd). Heb je het object al ontvangen, stuur het dan op eigen kosten terug of breng het terug, uiterlijk 14 dagen na het versturen van deze verklaring.",
    keep: "Bewaar deze e-mail: hij bewijst de datum van je herroeping.",
    bye: "Tot binnenkort,",
  },
  de: {
    subject: "Ihr Widerruf: Eingangsbestätigung",
    hello: (n) => `Guten Tag ${n},`,
    intro: "Wir haben Ihre Widerrufserklärung erhalten. Das haben Sie uns geschickt:",
    at: (d, t) => `am ${d} um ${t} Uhr (belgische Zeit)`,
    received: "Eingegangen",
    first_name: "Vorname",
    last_name: "Nachname",
    email: "E-Mail",
    contract: "Was Sie gekauft haben",
    message: "Nachricht",
    next: "Wir melden uns in Kürze, um das Weitere zu regeln. Wenn für Ihren Kauf ein Widerrufsrecht besteht und die Frist eingehalten ist, erstatten wir Ihnen Ihr Geld spätestens 14 Tage nach Eingang dieser Erklärung (wir können warten, bis wir das Objekt zurückerhalten haben oder Sie die Rücksendung nachgewiesen haben). Wenn Sie das Objekt schon erhalten haben, senden oder bringen Sie es bitte auf Ihre Kosten spätestens 14 Tage nach dem Absenden dieser Erklärung zurück.",
    keep: "Bewahren Sie diese E-Mail auf: Sie belegt das Datum Ihres Widerrufs.",
    bye: "Bis bald,",
  },
};

function rows(pairs) {
  return pairs
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:3px 16px 3px 0;color:#78716c;vertical-align:top">${esc(k)}</td><td style="padding:3px 0;white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join("");
}

/** The acknowledgement of receipt, in the customer's language (a durable medium: an email they keep). */
export function withdrawalAck(record) {
  const r = record;
  const t = ACK[r.lang] || ACK.fr;
  const when = receivedLabel(r.receivedAt, r.lang);
  const pairs = [
    [t.received, when],
    [t.first_name, r.first_name],
    [t.last_name, r.last_name],
    [t.email, r.email],
    [t.contract, r.contract],
    [t.message, r.message],
  ];
  const html = `<div style="${FONT}">
<p>${esc(t.hello(r.name))}</p>
<p>${esc(t.intro)}</p>
<table style="border-collapse:collapse;${FONT}">${rows(pairs)}</table>
<p>${esc(t.next)}</p>
<p>${esc(t.keep)}</p>
<p>${esc(t.bye)}<br>${SIGNATURE.map(esc).join("<br>")}</p>
${companyHtml}
</div>`;
  const textBody = [
    t.hello(r.name),
    "",
    t.intro,
    "",
    ...pairs.filter(([, v]) => v).map(([k, v]) => `${k}${r.lang === "fr" ? " : " : ": "}${v}`),
    "",
    t.next,
    t.keep,
    "",
    t.bye,
    ...SIGNATURE,
    "",
    COMPANY,
  ].join("\n");
  return { subject: t.subject, html, text: textBody };
}

/**
 * The shop's copy, in French. Reply-To is the customer. Sent after the acknowledgement, so it says truthfully
 * whether the customer got one (record.emailed.customer): the law asks for it without delay.
 */
export function withdrawalShopEmail(record) {
  const r = record;
  const ack = r.emailed?.customer
    ? "Le client a reçu un accusé de réception."
    : "ATTENTION : l'accusé de réception n'a pas pu être envoyé au client. Réponds-lui aujourd'hui, en recopiant sa déclaration et la date ci-dessous : la loi demande de confirmer sans tarder.";
  const todo = "À faire : vérifier que l'achat a été fait à distance et que le délai est respecté (14 jours après la réception de l'objet), lui répondre pour organiser le retour, puis le rembourser au plus tard 14 jours après cette date (livraison comprise ; tu peux attendre d'avoir récupéré l'objet, ou la preuve de son renvoi).";
  const when = receivedLabel(r.receivedAt, "fr");
  const pairs = [
    ["Reçue", when],
    ["Prénom", r.first_name],
    ["Nom", r.last_name],
    ["E-mail", r.email],
    ["Achat concerné", r.contract],
    ["Message", r.message],
    ["Langue", r.lang],
  ];
  const html = `<div style="${FONT}">
<p><b>Rétractation reçue sur le site web.</b> ${esc(ack)} ${esc(todo)}</p>
<table style="border-collapse:collapse;${FONT}">${rows(pairs)}</table>
<p style="margin:24px 0 0;color:#78716c;font-size:13px">Répondre à cet e-mail écrit directement à ${esc(r.name)} (${esc(r.email)}). Référence : ${esc(r.id || "")}</p>
</div>`;
  const textBody = [
    `Rétractation reçue sur le site web. ${ack} ${todo}`,
    "",
    ...pairs.filter(([, v]) => v).map(([k, v]) => `${k} : ${v}`),
    "",
    `Référence : ${r.id || ""}`,
  ].join("\n");
  return { subject: `Rétractation : ${r.name}`, html, text: textBody };
}

