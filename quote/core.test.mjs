// node --test quote/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { COMPANY, checkRequest, isProduction, noticeFile, shopEmail, toolLink, visitorEmail } from "./core.js";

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
  name: "  Anna\r\nJanssens ",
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
  assert.equal(out.record.name, "Anna Janssens");
  assert.equal(out.record.country, "NL");
  assert.equal(out.record.message, "3e verdieping\ngeen lift");
  assert.deepEqual(out.record.items.map((i) => i.number), ["12", "24b"]);
  assert.equal(out.record.items[0].prix, "350");
  assert.equal(out.record.items[0].description, "Commode en chêne <b>");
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
  assert.equal(checkRequest({ ...good, name: " " }, catalogue).error, "missing");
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

test("the visitor's email: the company, and the EU notice only when it is attached", () => {
  for (const lang of ["fr", "en", "nl", "de"]) {
    const { record } = checkRequest({ ...good, lang }, catalogue);
    const without = visitorEmail(record);
    const mail = visitorEmail(record, { notice: true });
    const line = { fr: "En pièce jointe", en: "Attached:", nl: "In bijlage", de: "Im Anhang" }[lang];
    assert.ok(mail.html.includes(line) && mail.text.includes(line), lang);
    assert.ok(!without.html.includes(line) && !without.text.includes(line), lang);
    assert.ok(mail.html.includes(COMPANY) && mail.text.includes(COMPANY), lang);
    assert.ok(existsSync(new URL(`..${noticeFile(lang).path}`, import.meta.url)), lang);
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

test("the shop email links to the quote tool, filled in through the URL fragment", () => {
  const { record } = checkRequest(good, catalogue);
  const r = { ...record, id: "20261215-120000-abc123" };
  const link = toolLink(r, "https://devis.atelier-sauvage.pages.dev");
  assert.ok(link.startsWith("https://devis.atelier-sauvage.pages.dev/outils/devis/#"));
  const params = new URLSearchParams(link.split("#")[1]);
  assert.equal(params.get("lang"), "nl");
  assert.equal(params.get("items"), "12,24b");
  assert.equal(params.get("ref"), "20261215-120000-abc123");
  assert.match(params.get("place"), /Nederland$/);
  const mail = shopEmail(r, { origin: "https://devis.atelier-sauvage.pages.dev" });
  assert.ok(mail.html.includes("Préparer le devis"));
  assert.ok(mail.text.includes("https://devis.atelier-sauvage.pages.dev/outils/devis/#"));
});
