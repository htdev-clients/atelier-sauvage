// The shop's quote tool (outils/devis.html): reads the form and writes the quote email in the customer's language
// (quote-compose.mjs). Once the customer has accepted, it gives what the confirmation email needs to be paid: the
// structured communication and the EPC QR code (payment.mjs). Those stay out of the quote, so that nobody pays for a
// piece sold in the meantime.
// Filled in from the URL fragment set by the request email: #lang=nl&items=12,24b&name=...&place=...&ref=...
import { composeQuote } from "./quote-compose.mjs";
import { structuredCommunication, baseFromDate, epcPayload } from "./payment.mjs";

const form = document.querySelector("[data-tool]");
const itemsBox = document.querySelector("[data-tool-items]");
const template = document.getElementById("tool-item-template");
const preview = document.querySelector("[data-tool-preview]");
const subjectEl = document.querySelector("[data-tool-subject]");
const emailButtons = document.querySelectorAll('[data-tool-copy="email"], [data-tool-copy="subject"]');
const payTotalEl = document.querySelector("[data-tool-pay-total]");
const warningEl = document.querySelector("[data-tool-warning]");
const statusEl = document.querySelector("[data-tool-status]");
const commEl = document.querySelector("[data-tool-comm]");
const qrLink = document.querySelector("[data-tool-qr-download]");
const config = JSON.parse(document.getElementById("tool-config").textContent);

let catalogue = { items: {} };
let commDate = new Date();
let comm = structuredCommunication(baseFromDate(commDate));
let current = null; // last composed { subject, html, text, warnings, png }

// ── items ────────────────────────────────────────────────────────────────
function addItem(number = "") {
  const node = template.content.firstElementChild.cloneNode(true);
  itemsBox.appendChild(node);
  const num = node.querySelector('[data-field="number"]');
  num.value = number;
  fillFromCatalogue(node);
  num.addEventListener("change", () => { fillFromCatalogue(node, true); render(); });
  node.querySelector("[data-tool-remove-item]").addEventListener("click", () => { node.remove(); render(); });
  return node;
}

function fillFromCatalogue(node, force = false) {
  const number = node.querySelector('[data-field="number"]').value.trim();
  const item = catalogue.items[number];
  const desc = node.querySelector('[data-field="description"]');
  const price = node.querySelector('[data-field="price"]');
  if (!number) { desc.textContent = ""; return; }
  if (!item) { desc.textContent = catalogue.loaded ? "Ce numéro n'est pas dans le catalogue." : ""; return; }
  desc.textContent = item.description + (item.sold ? " (VENDU)" : "");
  if (force || !price.value) price.value = /^\d+$/.test(item.prix) ? item.prix : "";
}

function readItems() {
  return [...itemsBox.querySelectorAll("[data-tool-item]")].map((node) => {
    const get = (f) => node.querySelector(`[data-field="${f}"]`).value.trim();
    const number = get("number");
    const item = catalogue.items[number];
    return {
      number,
      description: item ? item.description : "",
      sold: Boolean(item && item.sold),
      price: Number(get("price")) || 0,
      dims: get("dims"),
      condition: get("condition"),
      defects: get("defects").split("\n").map((s) => s.trim()).filter(Boolean),
    };
  }).filter((i) => i.number);
}

// ── compose ──────────────────────────────────────────────────────────────
function readData() {
  const f = new FormData(form);
  const num = (k) => (f.get(k) === "" || f.get(k) === null ? null : Number(f.get(k)));
  return {
    lang: f.get("lang") || "fr",
    name: String(f.get("name") || "").trim(),
    place: String(f.get("place") || "").trim(),
    ref: String(f.get("ref") || "").trim(),
    items: readItems(),
    delivery: { price: num("delivery_price"), by: f.get("delivery_by") || "us", days: num("delivery_days"), returnCost: num("return_cost") },
    payTotal: f.get("pay_total") || "delivery",
    company: config.company || {},
    origin: location.origin,
  };
}

function qrFor(amount) {
  const p = config.payment;
  if (!p || !p.iban || !p.holder || !(amount > 0) || typeof window.qrcode !== "function") return null;
  try {
    // Febelfin's guideline "QR-code on invoice for credit transfer initiation" (v1.0, 2025) puts the Belgian structured
    // communication in the structured remittance field, written +++123/4567/89012+++. Check with a banking app before
    // launch (docs/quote-request-brief.md): some tools write the 12 digits only.
    const payload = epcPayload({ name: p.holder, iban: p.iban, bic: p.bic || "", amount, structured: comm.formatted });
    const qr = window.qrcode(0, "M");
    qr.stringToBytes = window.qrcode.stringToBytesFuncs["UTF-8"];
    qr.addData(payload, "Byte");
    qr.make();
    return qr;
  } catch (e) {
    return null;
  }
}

async function qrPng(qr) {
  // A PNG with a white margin, 8 px per module: crisp when pasted into an email.
  const cells = qr.getModuleCount();
  const cell = 8, margin = 4 * cell;
  const size = cells * cell + 2 * margin;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000";
  for (let r = 0; r < cells; r++) for (let c = 0; c < cells; c++) if (qr.isDark(r, c)) ctx.fillRect(margin + c * cell, margin + r * cell, cell, cell);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

async function render() {
  const data = readData();
  const out = composeQuote(data);
  commEl.textContent = comm.formatted;
  subjectEl.textContent = out.subject;
  preview.innerHTML = out.html;
  warningEl.classList.toggle("hidden", !out.warnings.length);
  warningEl.innerHTML = out.warnings.map((w) => `<span class="block">${w}</span>`).join("");
  // An incomplete quote lacks something the law asks for: it can be read here, not copied.
  emailButtons.forEach((b) => {
    b.disabled = out.warnings.length > 0;
    b.classList.toggle("opacity-40", b.disabled);
    b.classList.toggle("cursor-not-allowed", b.disabled);
  });
  const amount = data.payTotal === "pickup" ? out.totalPickup : out.total;
  payTotalEl.textContent = `${amount} €`;
  const qr = out.warnings.length ? null : qrFor(amount);
  const png = qr ? await qrPng(qr) : null;
  if (qrLink.dataset.url) URL.revokeObjectURL(qrLink.dataset.url);
  if (png) {
    const url = URL.createObjectURL(png);
    qrLink.href = url;
    qrLink.dataset.url = url;
    qrLink.download = `virement-${comm.digits}.png`;
    qrLink.classList.remove("opacity-40", "pointer-events-none");
  } else {
    qrLink.removeAttribute("href");
    qrLink.classList.add("opacity-40", "pointer-events-none");
  }
  current = { ...out, png };
}

// ── copy ─────────────────────────────────────────────────────────────────
function say(message) {
  statusEl.textContent = message;
  clearTimeout(say.timer);
  say.timer = setTimeout(() => (statusEl.textContent = ""), 6000);
}

async function copy(kind) {
  if (!current) return;
  if (kind !== "qr" && current.warnings.length) return;
  try {
    if (kind === "email") {
      await navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([current.html], { type: "text/html" }),
        "text/plain": new Blob([current.text], { type: "text/plain" }),
      })]);
      say("E-mail copié. Dans Gmail : Répondre, puis Cmd+V (ou Ctrl+V).");
    } else if (kind === "subject") {
      await navigator.clipboard.writeText(current.subject);
      say("Objet copié.");
    } else if (kind === "qr") {
      if (!current.png) return say("Pas de QR code : le devis est incomplet, ou les coordonnées bancaires manquent.");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": current.png })]);
      say("QR code copié : colle-le dans l'e-mail de confirmation, sous les coordonnées bancaires.");
    }
  } catch (e) {
    say("La copie n'a pas marché dans ce navigateur. Sélectionne l'aperçu à la main et copie-le.");
  }
}

// ── start ────────────────────────────────────────────────────────────────
function prefill() {
  const params = new URLSearchParams(location.hash.slice(1));
  for (const key of ["lang", "name", "place", "ref"]) {
    const v = params.get(key);
    if (v && form.elements[key]) form.elements[key].value = v;
  }
  const numbers = (params.get("items") || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (numbers.length) numbers.forEach((n) => addItem(n));
  else addItem();
}

form.addEventListener("input", render);
form.addEventListener("change", render);
document.querySelector("[data-tool-add-item]").addEventListener("click", () => { addItem(); render(); });
document.querySelector("[data-tool-new-comm]").addEventListener("click", () => {
  commDate = new Date(commDate.getTime() + 60000);
  comm = structuredCommunication(baseFromDate(commDate));
  render();
});
document.querySelectorAll("[data-tool-copy]").forEach((b) => b.addEventListener("click", () => copy(b.dataset.toolCopy)));

prefill();
render();
fetch("/catalogue.json", { cache: "no-store" })
  .then((r) => r.json())
  .then((json) => {
    catalogue = { ...json, loaded: true };
    itemsBox.querySelectorAll("[data-tool-item]").forEach((node) => fillFromCatalogue(node));
    render();
  })
  .catch(() => say("Le catalogue n'a pas pu être chargé : les descriptions manqueront."));
