// node --test quote/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { checkWithdrawal, receivedLabel, withdrawalAck, withdrawalShopEmail } from "./withdrawal.js";

const body = {
  lang: "de",
  first_name: " Jan\r\n",
  last_name: " Müller ",
  email: "jan@example.de",
  contract: "Angebot vom 3. Dezember 2026, Nr. 24b <b>",
  message: "",
};

test("a complete statement is kept, cleaned", () => {
  const { record } = checkWithdrawal(body);
  assert.deepEqual(record, { lang: "de", first_name: "Jan", last_name: "Müller", name: "Jan Müller", email: "jan@example.de", contract: "Angebot vom 3. Dezember 2026, Nr. 24b <b>", message: "" });
});

test("no honeypot: a statement is never dropped in silence", () => {
  assert.ok(checkWithdrawal({ ...body, website: "x" }).record);
});

test("missing fields, bad email", () => {
  assert.equal(checkWithdrawal({ ...body, contract: " " }).error, "missing");
  assert.equal(checkWithdrawal({ ...body, first_name: "" }).error, "missing");
  assert.equal(checkWithdrawal({ ...body, last_name: " " }).error, "missing");
  assert.equal(checkWithdrawal({ lang: "fr", name: "Jan Müller", email: "jan@example.de", contract: "x" }).error, "missing");
  assert.equal(checkWithdrawal({ ...body, email: "nope" }).error, "email");
  assert.equal(checkWithdrawal(null).error, "generic");
  assert.equal(checkWithdrawal({ ...body, lang: "xx" }).record.lang, "fr");
});

test("received date and time in Belgian time", () => {
  // 15 Dec 2026, 12:08 UTC is 13:08 in Brussels (winter time)
  assert.equal(receivedLabel("2026-12-15T12:08:58.000Z", "fr"), "le 15/12/2026 à 13:08 (heure belge)");
  assert.equal(receivedLabel("2026-07-01T22:30:00.000Z", "en"), "on 02/07/2026 at 00:30 (Belgian time)");
});

test("the acknowledgement holds the statement and when it was received, escaped, no em-dash", () => {
  const { record } = checkWithdrawal(body);
  const r = { ...record, id: "20261215-120858-abc123", receivedAt: "2026-12-15T12:08:58.000Z" };
  const ack = withdrawalAck(r);
  assert.match(ack.subject, /Widerruf/);
  assert.ok(ack.html.includes("am 15/12/2026 um 13:08 Uhr"));
  assert.ok(ack.html.includes("Nr. 24b &lt;b&gt;"));
  assert.ok(ack.text.includes("Guten Tag Jan Müller,"));
  assert.ok(ack.text.includes("Vorname: Jan") && ack.text.includes("Nachname: Müller"));
  assert.ok(ack.text.includes("auf Ihre Kosten"));
  const shop = withdrawalShopEmail(r);
  assert.ok(shop.html.includes("Référence : 20261215-120858-abc123"));
  assert.ok(shop.text.includes("Prénom : Jan") && shop.text.includes("Nom : Müller"));
  assert.equal(shop.subject, "Rétractation : Jan Müller");
  assert.match(shop.text, /ATTENTION : l'accusé de réception n'a pas pu être envoyé/);
  const shopAfterAck = withdrawalShopEmail({ ...r, emailed: { customer: true } });
  assert.match(shopAfterAck.text, /Le client a reçu un accusé de réception/);
  assert.ok(!/ATTENTION/.test(shopAfterAck.text));
  for (const lang of ["fr", "en", "nl", "de"]) {
    const m = withdrawalAck({ ...r, lang });
    assert.ok(!/—/.test(m.html + m.text + m.subject), lang);
    assert.ok(m.text.includes("HAMAPA SRL") && m.html.includes("BE 1000.380.596"), lang);
  }
  assert.ok(!/—/.test(shop.html + shop.text));
});
