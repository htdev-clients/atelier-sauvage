// Bank transfer details for a quote: the Belgian structured communication and the EPC ("SEPA") QR code payload.
// Used by the shop's quote tool (outils/devis.html, assets/js/quote-tool.js); tested in quote/payment.test.mjs.

/**
 * Belgian structured communication ("communication structurée", OGM/VCS) from a 10-digit base:
 * the base followed by its check number, the remainder of base mod 97 (97 when the remainder is 0).
 * Returns { digits: "123456789002", formatted: "+++123/4567/89002+++" }.
 */
export function structuredCommunication(base) {
  const b = String(base);
  if (!/^\d{10}$/.test(b)) throw new Error("the base must be 10 digits");
  const rest = Number(BigInt(b) % 97n);
  const check = String(rest === 0 ? 97 : rest).padStart(2, "0");
  const digits = b + check;
  return { digits, formatted: `+++${digits.slice(0, 3)}/${digits.slice(3, 7)}/${digits.slice(7)}+++` };
}

/** True when a structured communication (with or without +++ and slashes) has the right check number. */
export function isStructuredCommunication(value) {
  const digits = String(value).replace(/[+/\s]/g, "");
  if (!/^\d{12}$/.test(digits)) return false;
  return structuredCommunication(digits.slice(0, 10)).digits === digits;
}

/**
 * A base that changes every minute and is unique for one shop: yymmddHHMM of the given date (local time).
 * Two quotes made in the same minute would share it: the tool adds a minute when asked again.
 */
export function baseFromDate(date) {
  const p = (n) => String(n).padStart(2, "0");
  return `${p(date.getFullYear() % 100)}${p(date.getMonth() + 1)}${p(date.getDate())}${p(date.getHours())}${p(date.getMinutes())}`;
}

/** IBAN without spaces, upper case; throws when its check digits are wrong. */
export function cleanIban(iban) {
  const s = String(iban).replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) throw new Error("IBAN format");
  const moved = s.slice(4) + s.slice(0, 4);
  const numeric = moved.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  if (BigInt(numeric) % 97n !== 1n) throw new Error("IBAN check digits");
  return s;
}

/** "BE71 0961 2345 6769" */
export const formatIban = (iban) => cleanIban(iban).replace(/(.{4})/g, "$1 ").trim();

/**
 * EPC069-12 version 002 payload ("SEPA credit transfer" QR code), lines joined by "\n".
 * amount: euros as a number (0.01 to 999999999.99). Exactly one of structured / unstructured remittance.
 */
export function epcPayload({ name, iban, bic = "", amount, structured = "", unstructured = "" }) {
  const holder = String(name).trim();
  if (!holder || holder.length > 70) throw new Error("beneficiary name: 1 to 70 characters");
  if (!(amount >= 0.01 && amount <= 999999999.99)) throw new Error("amount out of range");
  if (Boolean(structured) === Boolean(unstructured)) throw new Error("one remittance field, structured or unstructured");
  if (structured.length > 35 || unstructured.length > 140) throw new Error("remittance too long");
  const lines = [
    "BCD",
    "002",
    "1", // UTF-8
    "SCT",
    String(bic).replace(/\s+/g, "").toUpperCase(),
    holder,
    cleanIban(iban),
    `EUR${amount.toFixed(2)}`,
    "", // purpose
    structured,
    unstructured,
  ];
  while (lines[lines.length - 1] === "") lines.pop();
  return lines.join("\n");
}
