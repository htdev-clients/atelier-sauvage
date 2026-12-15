// node --test quote/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  structuredCommunication,
  isStructuredCommunication,
  baseFromDate,
  cleanIban,
  formatIban,
  epcPayload,
} from "../assets/js/payment.mjs";

test("structured communication: check number is base mod 97, 97 for 0", () => {
  // 1234567890 mod 97 = 2
  assert.deepEqual(structuredCommunication("1234567890"), { digits: "123456789002", formatted: "+++123/4567/89002+++" });
  // 0000000097 mod 97 = 0, so the check number is 97
  assert.equal(structuredCommunication("0000000097").digits, "000000009797");
  assert.throws(() => structuredCommunication("123"));
  assert.equal(isStructuredCommunication("+++123/4567/89002+++"), true);
  assert.equal(isStructuredCommunication("123456789003"), false);
});

test("base from date: yymmddHHMM", () => {
  assert.equal(baseFromDate(new Date(2026, 11, 15, 9, 5)), "2612150905");
});

test("IBAN check digits", () => {
  // The example IBAN of the Belgian banks' documentation
  assert.equal(cleanIban("be71 0961 2345 6769"), "BE71096123456769");
  assert.equal(formatIban("BE71096123456769"), "BE71 0961 2345 6769");
  assert.throws(() => cleanIban("BE72096123456769"));
});

test("EPC payload", () => {
  const p = epcPayload({ name: "HAMAPA SRL", iban: "BE71096123456769", bic: "GKCCBEBB", amount: 495, structured: "123456789002" });
  assert.equal(p, ["BCD", "002", "1", "SCT", "GKCCBEBB", "HAMAPA SRL", "BE71096123456769", "EUR495.00", "", "123456789002"].join("\n"));
  const u = epcPayload({ name: "HAMAPA SRL", iban: "BE71096123456769", amount: 12.5, unstructured: "+++123/4567/89002+++" });
  assert.equal(u.split("\n").length, 11);
  assert.equal(u.split("\n")[7], "EUR12.50");
  assert.throws(() => epcPayload({ name: "X", iban: "BE71096123456769", amount: 0, structured: "1" }));
  assert.throws(() => epcPayload({ name: "X", iban: "BE71096123456769", amount: 5, structured: "1", unstructured: "2" }));
});
