// node --test quote/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { checkWithdrawal, receivedLabel, withdrawalAck, withdrawalShopEmail } from "./withdrawal.js";

const body = {
  lang: "de",
  name: " Jan\r\nMüller ",
  email: "jan@example.de",
  contract: "Angebot vom 3. Dezember 2026, Nr. 24b <b>",
  message: "",
  website: "",
};

test("a complete statement is kept, cleaned", () => {
  const { record } = checkWithdrawal(body);
  assert.deepEqual(record, { lang: "de", name: "Jan Müller", email: "jan@example.de", contract: "Angebot vom 3. Dezember 2026, Nr. 24b <b>", message: "" });
});

test("honeypot, missing fields, bad email", () => {
  assert.deepEqual(checkWithdrawal({ ...body, website: "x" }), { spam: true });
  assert.equal(checkWithdrawal({ ...body, contract: " " }).error, "missing");
  assert.equal(checkWithdrawal({ ...body, name: "" }).error, "missing");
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
  assert.ok(ack.text.includes("Jan Müller"));
  const shop = withdrawalShopEmail(r);
  assert.ok(shop.html.includes("Référence : 20261215-120858-abc123"));
  for (const lang of ["fr", "en", "nl", "de"]) {
    const m = withdrawalAck({ ...r, lang });
    assert.ok(!/—/.test(m.html + m.text + m.subject), lang);
  }
  assert.ok(!/—/.test(shop.html + shop.text));
});
