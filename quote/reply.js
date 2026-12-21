// The quote the shop sends after a request: an email already written in the customer's language, with the pieces, their
// prices and the address filled in. The shop's request email (quote/core.js, shopEmail) opens it in one click through a
// mailto: link, and shows the same text for copying. The shop replaces each "..." (delivery price, total, known defects).
//
// What the law asks for before a distance sale and that does not change from one quote to the next (seller, withdrawal and
// its form, return cost, guarantee, complaints) is in the PDF attached to the customer's automatic copy (termsFile in
// core.js). Here: the pieces and prices, two ways to get them (CDE VI.45/2), the delivery time (30 days is the law's own
// limit, VI.43), a sentence that commits to pay (VI.46 §2), the known defects accepted on their own (ancien Code civil art.
// 1649ter §7), the one-year guarantee for second-hand goods, which only holds when the buyer is told clearly before buying
// (art. 1649quater §1; German law also wants it agreed on its own, BGB §476(2); French law does not allow it: two years),
// and that the shop's confirmation concludes the sale. Plain text: a mailto: link carries nothing else.
// Client-facing texts: no em-dash (HTDev rule).

export const BLANK = "...";

const TEXTS = {
  fr: {
    subject: (nums) => `Votre devis Atelier Sauvage : n° ${nums}`,
    hello: (name) => `Bonjour ${name},`,
    intro: "Merci pour votre demande. Voici notre devis, TVA comprise :",
    item: (d, n, p) => `- ${d} (n° ${n}) : ${p}`,
    delivery: (place, p) => `- Livraison à l'adresse ${place} : ${p}`,
    totalDelivery: (p) => `Total avec la livraison : ${p}`,
    totalPickup: (p) => `Total si vous venez chercher votre achat au magasin : ${p}`,
    defects: `Défauts connus : ${BLANK}`,
    guarantee: "Garantie légale : 1 an à partir de la livraison, car ces objets sont d'occasion.",
    guaranteeTwo: "Garantie légale : 2 ans à partir de la livraison.",
    when: "Livraison au plus tard 30 jours après la réception de votre paiement.",
    accept: "Pour accepter, répondez à cet e-mail en écrivant :",
    sentences: [
      "« J'accepte ce devis avec la livraison et je m'engage à payer le total indiqué. »",
      "ou « J'accepte ce devis, je viens chercher mon achat au magasin et je m'engage à payer le total indiqué. »",
    ],
    acceptYear: "et, sur une ligne à part : « J'accepte que la garantie légale soit d'un an. »",
    acceptDefects: "et, sur une ligne à part : « J'accepte les défauts connus décrits dans ce devis. »",
    after: "Nous vérifions alors que tout est encore disponible et vous confirmons la vente par e-mail, avec la facture à payer par virement dans les 7 jours. La vente est conclue à ce moment-là : jusque-là, ni vous ni nous ne sommes engagés.",
    rights: (link) => `Nos conditions de vente (livraison, droit de rétractation, garantie, réclamations) sont dans le PDF joint à l'e-mail automatique que vous avez reçu après votre demande, et ici : ${link}`,
    bye: "À bientôt,",
  },
  en: {
    subject: (nums) => `Your Atelier Sauvage quote: no. ${nums}`,
    hello: (name) => `Hello ${name},`,
    intro: "Thank you for your request. Here is our quote, VAT included:",
    item: (d, n, p) => `- ${d} (no. ${n}): ${p}`,
    delivery: (place, p) => `- Delivery to ${place}: ${p}`,
    totalDelivery: (p) => `Total with delivery: ${p}`,
    totalPickup: (p) => `Total if you collect your purchase from the shop: ${p}`,
    defects: `Known defects: ${BLANK}`,
    guarantee: "Legal guarantee: 1 year from delivery, because these pieces are second-hand.",
    guaranteeTwo: "Legal guarantee: 2 years from delivery.",
    when: "Delivery no later than 30 days after we receive your payment.",
    accept: "To accept, reply to this email with:",
    sentences: [
      "\"I accept this quote with delivery and agree to pay the total shown.\"",
      "or \"I accept this quote, I will collect my purchase from the shop and agree to pay the total shown.\"",
    ],
    acceptYear: "and, on a separate line: \"I accept that the legal guarantee lasts one year.\"",
    acceptDefects: "and, on a separate line: \"I accept the known defects described in this quote.\"",
    after: "We will then check that everything is still available and confirm the sale by email, with the invoice, to be paid by bank transfer within 7 days. The sale is concluded at that moment: until then, neither you nor we are bound.",
    rights: (link) => `Our terms of sale (delivery, right of withdrawal, guarantee, complaints) are in the PDF attached to the automatic email you received after your request, and here: ${link}`,
    bye: "Best wishes,",
  },
  nl: {
    subject: (nums) => `Je offerte van Atelier Sauvage: nr. ${nums}`,
    hello: (name) => `Hallo ${name},`,
    intro: "Bedankt voor je aanvraag. Hier is onze offerte, btw inbegrepen:",
    item: (d, n, p) => `- ${d} (nr. ${n}): ${p}`,
    delivery: (place, p) => `- Levering op het adres ${place}: ${p}`,
    totalDelivery: (p) => `Totaal met levering: ${p}`,
    totalPickup: (p) => `Totaal als je je aankoop in de winkel ophaalt: ${p}`,
    defects: `Bekende gebreken: ${BLANK}`,
    guarantee: "Wettelijke garantie: 1 jaar vanaf de levering, want deze objecten zijn tweedehands.",
    guaranteeTwo: "Wettelijke garantie: 2 jaar vanaf de levering.",
    when: "Levering uiterlijk 30 dagen nadat we je betaling ontvangen.",
    accept: "Om te aanvaarden, antwoord je op deze e-mail met:",
    sentences: [
      "‘Ik ga akkoord met deze offerte met levering en verbind me ertoe het vermelde totaal te betalen.’",
      "of ‘Ik ga akkoord met deze offerte, haal mijn aankoop in de winkel op en verbind me ertoe het vermelde totaal te betalen.’",
    ],
    acceptYear: "en, op een aparte regel: ‘Ik ga ermee akkoord dat de wettelijke garantie één jaar duurt.’",
    acceptDefects: "en, op een aparte regel: ‘Ik aanvaard de bekende gebreken die in deze offerte staan.’",
    after: "We kijken dan na of alles nog beschikbaar is en bevestigen je de verkoop per e-mail, met de factuur, te betalen per overschrijving binnen 7 dagen. Op dat moment is de verkoop gesloten: tot dan zijn jij noch wij gebonden.",
    rights: (link) => `Onze verkoopvoorwaarden (levering, herroepingsrecht, garantie, klachten) staan in de pdf bij de automatische e-mail die je na je aanvraag kreeg, en hier: ${link}`,
    bye: "Tot binnenkort,",
  },
  de: {
    subject: (nums) => `Ihr Angebot vom Atelier Sauvage: Nr. ${nums}`,
    hello: (name) => `Guten Tag ${name},`,
    intro: "Vielen Dank für Ihre Anfrage. Hier ist unser Angebot, inklusive Mehrwertsteuer:",
    item: (d, n, p) => `- ${d} (Nr. ${n}): ${p}`,
    delivery: (place, p) => `- Lieferung an die Adresse ${place}: ${p}`,
    totalDelivery: (p) => `Gesamtbetrag mit Lieferung: ${p}`,
    totalPickup: (p) => `Gesamtbetrag, wenn Sie Ihren Einkauf im Laden abholen: ${p}`,
    defects: `Bekannte Mängel: ${BLANK}`,
    guarantee: "Gesetzliche Gewährleistung: 1 Jahr ab Lieferung, weil diese Objekte gebraucht sind.",
    guaranteeTwo: "Gesetzliche Gewährleistung: 2 Jahre ab Lieferung.",
    when: "Lieferung spätestens 30 Tage nach Eingang Ihrer Zahlung.",
    accept: "Um anzunehmen, antworten Sie auf diese E-Mail mit:",
    sentences: [
      "„Ich nehme dieses Angebot mit Lieferung an und verpflichte mich, den angegebenen Gesamtbetrag zu zahlen.“",
      "oder „Ich nehme dieses Angebot an, hole meinen Einkauf im Laden ab und verpflichte mich, den angegebenen Gesamtbetrag zu zahlen.“",
    ],
    acceptYear: "und in einer eigenen Zeile: „Ich bin damit einverstanden, dass die gesetzliche Gewährleistung ein Jahr beträgt.“",
    acceptDefects: "und in einer eigenen Zeile: „Ich akzeptiere die in diesem Angebot beschriebenen bekannten Mängel.“",
    after: "Wir prüfen dann, ob alles noch verfügbar ist, und bestätigen Ihnen den Kauf per E-Mail mit der Rechnung, zahlbar per Überweisung innerhalb von 7 Tagen. In diesem Moment ist der Kauf geschlossen: Bis dahin sind weder Sie noch wir gebunden.",
    rights: (link) => `Unsere Verkaufsbedingungen (Lieferung, Widerrufsrecht, Gewährleistung, Beschwerden) stehen im PDF im Anhang der automatischen E-Mail, die Sie nach Ihrer Anfrage erhalten haben, und hier: ${link}`,
    bye: "Bis bald,",
  },
};

const isPrice = (prix) => /^\d+$/.test(prix);

/** The quote to send: { subject, body }. `place` in the customer's language, `signature` the lines that close it. */
export function quoteReply(record, { place, link, signature }) {
  const t = TEXTS[record.lang] || TEXTS.fr;
  const price = (prix) => `${isPrice(prix) ? prix : BLANK} €`;
  const known = record.items.every((i) => isPrice(i.prix));
  const pieces = known ? String(record.items.reduce((sum, i) => sum + Number(i.prix), 0)) : "";
  const body = [
    t.hello(record.name),
    "",
    t.intro,
    ...record.items.map((i) => t.item(i.description, i.number, price(i.prix))),
    t.delivery(place, price("")),
    t.totalDelivery(price("")),
    t.totalPickup(price(pieces)),
    "",
    t.defects,
    "",
    t.when,
    record.country === "FR" ? t.guaranteeTwo : t.guarantee,
    "",
    t.accept,
    ...t.sentences,
    ...(record.country === "DE" ? [t.acceptYear] : []),
    t.acceptDefects,
    "",
    t.after,
    "",
    t.rights(link),
    "",
    t.bye,
    ...signature,
  ].join("\n");
  return { subject: t.subject(record.items.map((i) => i.number).join(", ")), body };
}

/** A link that opens a new email to the customer, already written. */
export const mailtoLink = (email, { subject, body }) =>
  `mailto:${encodeURIComponent(email).replace(/%40/g, "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
