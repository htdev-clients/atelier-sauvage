// node --test quote/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { COMPANY, checkRequest, copyProblemEmail, isProduction, noticeFile, shopEmail, termsFile, visitorEmail } from "./core.js";

const catalogue = {
  countries: ["BE", "NL", "DE", "FR", "LU"],
  items: {
    "12": { description: "Commode en chêne <b>", prix: "350", sold: false },
    "24b": { description: "Vase albarello", prix: "275", sold: false },
    "30": { description: "Lampe", prix: "90", sold: true },
  },
};

const good = {
  lang: "nl",
  items: ["12", "24b", "12"],
  first_name: "  Anna\r\n",
  last_name: " Janssens ",
  email: "anna@example.be",
  country: "nl",
  street: "Vrijthof 12",
  postcode: "6211 AB",
  town: "Maastricht",
  message: "3e verdieping\r\ngeen lift",
  website: "",
};

test("a good request gives a clean record, names and prices from the catalogue", () => {
  const out = checkRequest({ ...good, items: ["12", "24b", "12"] }, catalogue);
  assert.ok(out.record);
  assert.equal(out.record.lang, "nl");
  assert.equal(out.record.first_name, "Anna");
  assert.equal(out.record.last_name, "Janssens");
  assert.equal(out.record.name, "Anna Janssens");
  assert.equal(out.record.country, "NL");
  assert.equal(out.record.message, "3e verdieping\ngeen lift");
  assert.deepEqual(out.record.items.map((i) => i.number), ["12", "24b"]);
  assert.equal(out.record.items[0].prix, "350");
  assert.equal(out.record.items[0].description, "Commode en chêne <b>");
});

test("the shop's email says which is the first name and which the last name", () => {
  const { record } = checkRequest(good, catalogue);
  const mail = shopEmail(record);
  assert.match(mail.text, /Prénom : Anna\nNom : Janssens\n/);
  assert.match(mail.html, />Prénom<\/td><td[^>]*>Anna<\/td>/);
  assert.match(mail.html, />Nom<\/td><td[^>]*>Janssens<\/td>/);
});

test("the honeypot is answered as spam", () => {
  assert.deepEqual(checkRequest({ ...good, website: "http://spam" }, catalogue), { spam: true });
});

test("sold or unknown items are refused with their numbers", () => {
  const out = checkRequest({ ...good, items: ["12", "30", "999"] }, catalogue);
  assert.equal(out.error, "unavailable");
  assert.equal(out.status, 409);
  assert.deepEqual(out.items, ["30", "999"]);
});

test("missing fields, a bad email, a country outside the list, a bad item number", () => {
  assert.equal(checkRequest({ ...good, first_name: " " }, catalogue).error, "missing");
  assert.equal(checkRequest({ ...good, last_name: "" }, catalogue).error, "missing");
  assert.equal(checkRequest({ ...good, first_name: undefined, last_name: undefined, name: "Anna Janssens" }, catalogue).error, "missing");
  assert.equal(checkRequest({ ...good, town: "" }, catalogue).error, "missing");
  assert.equal(checkRequest({ ...good, street: " " }, catalogue).error, "missing");
  assert.equal(checkRequest({ ...good, country: "ES" }, catalogue).error, "missing");
  assert.equal(checkRequest({ ...good, postcode: "<x>" }, catalogue).error, "missing");
  assert.equal(checkRequest({ ...good, email: "anna@" }, catalogue).error, "email");
  assert.equal(checkRequest({ ...good, items: [] }, catalogue).error, "empty");
  assert.equal(checkRequest({ ...good, items: ["../x"] }, catalogue).error, "generic");
  assert.equal(checkRequest({ ...good, items: Array(21).fill("12") }, catalogue).error, "generic");
  assert.equal(checkRequest(null, catalogue).error, "generic");
  assert.equal(checkRequest([], catalogue).error, "generic");
});

test("an unknown language falls back to French", () => {
  assert.equal(checkRequest({ ...good, lang: "es" }, catalogue).record.lang, "fr");
});

test("the shop's email: French, escaped, items with links, total, the visitor's language", () => {
  const { record } = checkRequest(good, catalogue);
  const mail = shopEmail({ ...record, id: "20261215-120000-abc123" });
  assert.equal(mail.subject, "Demande de devis : n° 12, 24b · 6211 AB Maastricht (Pays-Bas)");
  assert.match(mail.html, /Commode en chêne &lt;b&gt;/);
  assert.doesNotMatch(mail.html, /<b>"/);
  assert.match(mail.html, /https:\/\/ateliersauvageheusy\.be\/catalogue\/24b\//);
  assert.match(mail.html, /625 €/);
  assert.match(mail.html, /néerlandais \(si possible, répondre en néerlandais\)/);
  assert.match(mail.text, /Message :\n3e verdieping\ngeen lift/);
  assert.doesNotMatch(mail.html + mail.text + mail.subject, /—/);
});

test("the visitor's email is in their language, with links to their language's pages", () => {
  for (const lang of ["fr", "en", "nl", "de"]) {
    const { record } = checkRequest({ ...good, lang }, catalogue);
    const mail = visitorEmail(record);
    assert.ok(mail.subject.includes("Atelier Sauvage"));
    assert.ok(mail.html.includes(`ateliersauvageheusy.be${lang === "fr" ? "" : "/" + lang}/catalogue/12/`));
    assert.ok(mail.text.includes("Anna Janssens"));
    assert.doesNotMatch(mail.html + mail.text + mail.subject, /—/);
  }
  const nl = visitorEmail(checkRequest(good, catalogue).record);
  assert.match(nl.text, /^Hallo Anna Janssens,/);
  assert.match(nl.text, /Levering naar: Vrijthof 12, 6211 AB Maastricht, Nederland/);
});

test("the visitor's email: the company, no line about the attachments, and the two PDFs exist", () => {
  for (const lang of ["fr", "en", "nl", "de"]) {
    const { record } = checkRequest({ ...good, lang }, catalogue);
    const mail = visitorEmail(record);
    assert.doesNotMatch(mail.html + mail.text, /pièces jointes|Attached|In bijlage|Im Anhang|undefined/, lang);
    assert.ok(mail.html.includes(COMPANY) && mail.text.includes(COMPANY), lang);
    for (const file of [termsFile(lang), noticeFile(lang)]) assert.ok(existsSync(new URL(`..${file.path}`, import.meta.url)), file.path);
  }
});

test("the visitor's copy says how to accept: the sentences that commit to pay (CDE VI.46 §2), and defects apart", () => {
  const want = {
    fr: ["je m'engage à payer le total indiqué", "je viens chercher mon achat au magasin", "sur une ligne à part"],
    en: ["agree to pay the total shown", "collect my purchase from the shop", "on a separate line"],
    nl: ["verbind me ertoe het vermelde totaal te betalen", "haal mijn aankoop in de winkel op", "op een aparte regel"],
    de: ["verpflichte mich, den angegebenen Gesamtbetrag zu zahlen", "hole meinen Einkauf im Laden ab", "in einer eigenen Zeile"],
  };
  for (const lang of ["fr", "en", "nl", "de"]) {
    const mail = visitorEmail(checkRequest({ ...good, lang }, catalogue).record);
    for (const part of want[lang]) {
      const html = part.replace(/'/g, "&#39;");
      assert.ok(mail.text.includes(part) && (mail.html.includes(part) || mail.html.includes(html)), `${lang}: ${part}`);
    }
    assert.doesNotMatch(mail.html + mail.text, /—|undefined/, lang);
  }
  const shop = shopEmail(checkRequest(good, catalogue).record);
  assert.ok(shop.text.includes("comment accepter") && shop.text.includes("s'engage à payer le total"));
});

test("the live site is told apart from previews", () => {
  for (const host of ["ateliersauvageheusy.be", "www.ateliersauvageheusy.be", "atelier-sauvage.pages.dev"]) {
    assert.equal(isProduction(host), true, host);
  }
  for (const host of ["devis.atelier-sauvage.pages.dev", "e4182e4.atelier-sauvage.pages.dev", "localhost", "ateliersauvageheusy.be.evil.test"]) {
    assert.equal(isProduction(host), false, host);
  }
});

test("the shop's email: no pre-written quote, a short list of what the answer must say", () => {
  const { record } = checkRequest({ ...good, last_name: 'Zoë "Z" & <b>Co</b>', email: "zoe+a@example.be" }, catalogue);
  const mail = shopEmail(record);
  for (const part of ["Ta réponse", "Clique sur Répondre", "le prix de la livraison et le total", "au plus tard 30 jours", "les défauts connus de chaque objet"]) {
    assert.ok(mail.html.includes(part) && mail.text.includes(part), part);
  }
  assert.ok(!/Écrire le devis|\?subject=|\.\.\. €/.test(mail.html + mail.text));
  assert.ok(!mail.html.includes("<b>Co</b>"));
  assert.doesNotMatch(mail.html + mail.text, /—|undefined/);
});

test("no country gets a sentence to sign about the guarantee (Germany has two years, like France, since 2026-12-23)", () => {
  for (const country of ["BE", "NL", "LU", "DE", "FR"]) {
    const mail = shopEmail(checkRequest({ ...good, country }, catalogue).record);
    assert.doesNotMatch(mail.html + mail.text, /Gewährleistung ein Jahr|ligne à part :/, country);
  }
});

test("the shop is reminded of the packaging rules for France and Germany only", () => {
  for (const country of ["BE", "NL", "LU", "DE", "FR"]) {
    const mail = shopEmail(checkRequest({ ...good, country }, catalogue).record);
    const reminded = ["DE", "FR"].includes(country);
    assert.equal(mail.html.includes("recyclage des emballages"), reminded, country);
    assert.equal(mail.text.includes("recyclage des emballages"), reminded, country);
  }
});

test("the shop is told when the visitor's copy, or its PDFs, did not go out", () => {
  const { record } = checkRequest(good, catalogue);
  assert.match(copyProblemEmail(record, { sent: false, attached: true }).text, /n'a pas pu être envoyée à Anna Janssens[\s\S]*joints à cet e-mail/);
  assert.match(copyProblemEmail(record, { sent: true, attached: false }).text, /sans ses deux PDF[\s\S]*prévenir Harold/);
});
