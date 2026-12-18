// node --test quote/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { composeQuote, TEXTS } from "../assets/js/quote-compose.mjs";

const base = {
  lang: "nl",
  name: "Anna <Janssens>",
  place: "6211 AB Maastricht, Nederland",
  ref: "20261215-120000-abc123",
  items: [
    { number: "12", description: "Commode en chêne", price: 350, dims: "l. 120 x p. 45 x h. 80 cm", condition: "Good", defects: ["Scratch on the top", "Missing key"] },
    { number: "24b", description: "Vase albarello", price: 275, dims: "", condition: "", defects: [] },
  ],
  delivery: { price: 90, by: "carrier", days: 14, returnCost: 120 },
  company: { legal_name: "HAMAPA SRL", seat: "Avenue Prince Baudouin 19, 4802 Heusy", number: "BE 1000.380.596", register: "RPM Liège, division Verviers", shop_name: "Atelier Sauvage", shop_address: "Chaussée de Theux 59, 4802 Verviers", email: "ateliersauvageheusy@gmail.com", phone: "+32 495 29 22 25" },
  origin: "https://devis.atelier-sauvage.pages.dev",
};

test("two totals, each with its own acceptance, defects accepted separately, no bank details", () => {
  const out = composeQuote(base);
  assert.equal(out.total, 715);
  assert.equal(out.totalPickup, 625);
  assert.deepEqual(out.warnings, []);
  assert.match(out.subject, /nr\. 12, 24b/);
  assert.match(out.text, /Ik ga akkoord met deze offerte met levering en verbind me ertoe 715\s€ te betalen\./);
  assert.match(out.text, /kom de objecten in de winkel ophalen en verbind me ertoe 625\s€ te betalen\./);
  assert.ok(!/IBAN|QR/.test(out.html + out.text));
  assert.ok(out.html.includes("/assets/legal/garantie-legale-nl.pdf"));
  assert.ok(out.html.includes("Ik aanvaard de hierboven beschreven bekende gebreken."));
  assert.ok(out.html.includes("Anna &lt;Janssens&gt;"));
  assert.ok(out.html.includes("https://devis.atelier-sauvage.pages.dev/nl/livraison-retours/#retractation"));
  assert.ok(out.text.includes("Scratch on the top"));
  assert.ok(out.text.includes("120"));
});

test("no defects: no second sentence to copy; missing data is flagged", () => {
  const out = composeQuote({ ...base, items: [base.items[1]], delivery: { by: "us" } });
  assert.ok(!out.html.includes(TEXTS.nl.acceptDefects));
  assert.ok(!out.text.includes("bekende gebreken"));
  assert.ok(out.warnings.some((w) => /livraison/.test(w)));
  assert.ok(out.warnings.some((w) => /retour/.test(w)));
});

test("every language: complete, no em-dash, model form present", () => {
  for (const lang of ["fr", "en", "nl", "de"]) {
    const out = composeQuote({ ...base, lang });
    const all = out.subject + out.html + out.text;
    assert.ok(!/—/.test(all), lang);
    assert.ok(out.html.includes(TEXTS[lang].formTitle), lang);
    assert.ok(!/undefined|\(n\) =>/.test(all), lang);
    for (const key of ["consumer", "law", "pay"]) assert.ok(out.text.includes(TEXTS[lang][key]), `${lang} ${key}`);
    // The filled-in model instructions: the online address, the return-cost estimate, "the last good" for 2 items.
    const model = TEXTS[lang].model({ several: true, online: "X", returnCost: "120" });
    assert.ok(out.text.includes(model[1]), lang);
    assert.ok(out.text.includes(model[7]), lang);
    assert.ok(/120 EUR/.test(model[7]), lang);
    const prefix = lang === "fr" ? "" : `/${lang}`;
    assert.ok(out.html.includes(`https://devis.atelier-sauvage.pages.dev${prefix}/retractation/`), lang);
  }
});

test("return cost 0: the shop bears it; one item: the goods, not the last good", () => {
  const out = composeQuote({ ...base, lang: "fr", items: [base.items[0]], delivery: { ...base.delivery, returnCost: 0 } });
  assert.ok(out.text.includes("Nous prendrons en charge les frais de renvoi du bien."));
  assert.ok(out.text.includes("prend physiquement possession du bien."));
  assert.ok(!out.text.includes("du dernier bien"));
});
