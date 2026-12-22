// node --test quote/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { COMPANY, checkRequest, copyProblemEmail, isProduction, noticeFile, replyFor, shopEmail, termsFile, visitorEmail } from "./core.js";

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
  assert.match(replyFor(record).body, /^Hallo Anna Janssens,/);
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

test("the visitor's email: the company, and the two PDFs only when they are attached", () => {
  for (const lang of ["fr", "en", "nl", "de"]) {
    const { record } = checkRequest({ ...good, lang }, catalogue);
    const without = visitorEmail(record);
    const mail = visitorEmail(record, { attached: true });
    const line = { fr: "En pièces jointes", en: "Attached:", nl: "In bijlage", de: "Im Anhang" }[lang];
    assert.ok(mail.html.includes(line) && mail.text.includes(line), lang);
    assert.ok(!without.html.includes(line) && !without.text.includes(line), lang);
    assert.ok(mail.html.includes(COMPANY) && mail.text.includes(COMPANY), lang);
    for (const file of [termsFile(lang), noticeFile(lang)]) assert.ok(existsSync(new URL(`..${file.path}`, import.meta.url)), file.path);
  }
});

test("the live site is told apart from previews", () => {
  for (const host of ["ateliersauvageheusy.be", "www.ateliersauvageheusy.be", "atelier-sauvage.pages.dev"]) {
    assert.equal(isProduction(host), true, host);
  }
  for (const host of ["devis.atelier-sauvage.pages.dev", "e4182e4.atelier-sauvage.pages.dev", "localhost", "ateliersauvageheusy.be.evil.test"]) {
    assert.equal(isProduction(host), false, host);
  }
});

test("the quote to send back: the visitor's language, pieces, prices, address, both totals, the sentences to accept", () => {
  const words = {
    fr: [/^Bonjour Anna Janssens,/, "Pays-Bas : ... €", "m'engage à payer", "/livraison-retours/"],
    en: [/^Hello Anna Janssens,/, "Netherlands: ... €", "agree to pay", "/en/livraison-retours/"],
    nl: [/^Hallo Anna Janssens,/, "Nederland: ... €", "te betalen", "/nl/livraison-retours/"],
    de: [/^Guten Tag Anna Janssens,/, "Niederlande: ... €", "zu zahlen", "/de/livraison-retours/"],
  };
  for (const lang of ["fr", "en", "nl", "de"]) {
    const { subject, body } = replyFor(checkRequest({ ...good, lang }, catalogue).record);
    const [hello, ...rest] = words[lang];
    assert.match(body, hello);
    for (const part of [...rest, "350 €", "275 €", "625 €", "Vrijthof 12, 6211 AB Maastricht", COMPANY, "+32 495 29 22 25"]) {
      assert.ok(body.includes(part), `${lang}: ${part}`);
    }
    assert.match(subject, /12, 24b$/);
    assert.equal(body.match(/\.\.\./g).length, 3, `${lang}: delivery, total, defects`);
    assert.doesNotMatch(subject + body, /—|undefined/);
  }
});

test("the guarantee in the quote: one year, two for France, agreed on its own line for Germany", () => {
  const year = { fr: "1 an", en: "1 year", nl: "1 jaar", de: "1 Jahr" };
  const two = { fr: "2 ans", en: "2 years", nl: "2 jaar", de: "2 Jahre" };
  const own = { fr: "soit d'un an", en: "lasts one year", nl: "één jaar duurt", de: "ein Jahr beträgt" };
  for (const lang of ["fr", "en", "nl", "de"]) {
    for (const country of ["BE", "NL", "LU", "DE", "FR"]) {
      const { body } = replyFor(checkRequest({ ...good, lang, country }, catalogue).record);
      assert.equal(body.includes(year[lang]), country !== "FR", `${lang} ${country}`);
      assert.equal(body.includes(two[lang]), country === "FR", `${lang} ${country}`);
      assert.equal(body.includes(own[lang]), country === "DE", `${lang} ${country}`);
    }
  }
});

test("the shop is reminded of the packaging rules for France and Germany only", () => {
  for (const country of ["BE", "NL", "LU", "DE", "FR"]) {
    const mail = shopEmail(checkRequest({ ...good, country }, catalogue).record);
    const reminded = ["DE", "FR"].includes(country);
    assert.equal(mail.html.includes("recyclage des emballages"), reminded, country);
    assert.equal(mail.text.includes("recyclage des emballages"), reminded, country);
    assert.ok(!replyFor(checkRequest({ ...good, country }, catalogue).record).body.includes("emballages"));
  }
});

test("a piece without a price leaves the totals to fill in", () => {
  const { record } = checkRequest(good, { ...catalogue, items: { ...catalogue.items, 12: { description: "Commode", prix: "Sur demande", sold: false } } });
  const { body } = replyFor(record);
  assert.ok(!body.includes("275 €\n\n") && !/ophaalt: 275/.test(body));
  assert.match(body, /ophaalt: \.\.\. €/);
});

test("the shop's email opens the quote in one click: a mailto: link to the visitor, the same text to copy", () => {
  const { record } = checkRequest({ ...good, last_name: 'Zoë "Z" & <b>Co</b>', email: "zoe+a@example.be" }, catalogue);
  const mail = shopEmail(record);
  const href = mail.html.match(/href="(mailto:[^"]+\?subject=[^"]+)"/)[1].replace(/&amp;/g, "&");
  assert.ok(href.startsWith("mailto:zoe%2Ba@example.be?subject="));
  const query = new URLSearchParams(href.split("?")[1]);
  const reply = replyFor(record);
  assert.equal(query.get("subject"), reply.subject);
  assert.equal(query.get("body").replace(/\r\n/g, "\n"), reply.body);
  assert.ok(mail.text.includes(reply.body));
  assert.ok(!mail.html.includes("<b>Co</b>"));
});

test("the shop is told when the visitor's copy, or its PDFs, did not go out", () => {
  const { record } = checkRequest(good, catalogue);
  assert.match(copyProblemEmail(record, { sent: false, attached: true }).text, /n'a pas pu être envoyée à Anna Janssens[\s\S]*joints à cet e-mail/);
  assert.match(copyProblemEmail(record, { sent: true, attached: false }).text, /sans ses deux PDF[\s\S]*prévenir Harold/);
});
