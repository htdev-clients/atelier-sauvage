// The terms of sale as PDFs, one per language: /livraison-retours/ as it stands, for the automatic copy of each quote
// request (functions/api/devis.js attaches them). The law wants the customer to have these texts on a durable medium
// before buying at a distance; a link to a page that can change is not one.
//
//   bundle exec jekyll build -q && node scripts/conditions_pdf.mjs
//
// Run it after any change to _includes/conditions/, the company block of _data/shop.yml or the withdrawal label, and commit
// assets/legal/conditions-*.pdf with scripts/conditions_pdf.json: quote/conditions-pdf.test.mjs fails while they are behind.
// Needs Chrome for Testing (never Harold's own Chrome): CHROME=<path> to use another one.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const RECORD = join(ROOT, "scripts/conditions_pdf.json");
const SITE = "https://ateliersauvageheusy.be";
export const LANGS = ["fr", "en", "nl", "de"];

const read = (path) => readFileSync(join(ROOT, path), "utf8");

/** A hash of everything the PDF's text comes from. */
export function sourceHash(lang) {
  const company = read("_data/shop.yml").match(/^company:\n(?: {2}.*\n)+/m)[0];
  const labels = read("_data/translations.yml").match(/^ +function_label:.*$/gm).join("\n");
  return createHash("sha256").update([read(`_includes/conditions/${lang}.html`), company, labels].join("\0")).digest("hex");
}

export const recordedHashes = () => JSON.parse(readFileSync(RECORD, "utf8")).sources;

const NOTICE = {
  fr: "La notice officielle de l'Union européenne sur cette garantie est jointe au même e-mail que ce document.",
  en: "The official European Union notice on this guarantee is attached to the same email as this document.",
  nl: "De officiële kennisgeving van de Europese Unie over deze garantie zit bij dezelfde e-mail als dit document.",
  de: "Die offizielle Mitteilung der Europäischen Union über diese Gewährleistung hängt an derselben E-Mail wie dieses Dokument.",
};
const VERSION = { fr: "Version du", en: "Version of", nl: "Versie van", de: "Stand" };

const CSS = `
@page { size: A4; margin: 18mm 18mm 16mm; }
@font-face { font-family: Lato; font-weight: 400; src: url(FONTS/lato-v25-latin-regular.woff2); }
@font-face { font-family: Lato; font-weight: 700; src: url(FONTS/lato-v25-latin-700.woff2); }
@font-face { font-family: "Playfair Display"; src: url(FONTS/playfair-display-v40-latin-regular.woff2); }
body { margin: 0; font: 10pt/1.5 Lato, Helvetica, sans-serif; color: #292524; }
h1, h2, h3 { font-family: "Playfair Display", Georgia, serif; font-weight: 400; break-after: avoid; }
h1 { font-size: 20pt; margin: 0 0 8pt; }
h2 { font-size: 14pt; margin: 20pt 0 6pt; padding-bottom: 3pt; border-bottom: 0.5pt solid #d6d3d1; }
h3 { font-size: 12pt; margin: 14pt 0 4pt; }
h4 { margin: 8pt 0 2pt; break-after: avoid; }
p { margin: 5pt 0 0; orphans: 3; widows: 3; }
ul, ol { margin: 5pt 0 0; padding-left: 16pt; }
li { margin: 0 0 3pt; }
blockquote { margin: 8pt 0 0; padding-left: 10pt; border-left: 1.5pt solid #d6d3d1; }
#formulaire + blockquote { break-inside: avoid; }
a { color: inherit; }
.shop { font-size: 9pt; color: #57534e; margin: 0 0 14pt; }`;

function pageHtml(lang, today) {
  const prefix = lang === "fr" ? "" : `/${lang}`;
  const html = read(`_site${prefix}/livraison-retours/index.html`);
  const swap = (s, pattern, by, what) => {
    if (!pattern.test(s)) throw new Error(`${lang}: ${what} not found in the built page`);
    return s.replace(pattern, by);
  };
  let article = html.match(/<article[^>]*>([\s\S]*?)<\/article>/)?.[1];
  if (!article) throw new Error(`${lang}: no <article> in the built page`);
  article = swap(article, /<nav[\s\S]*?<\/nav>/, "", "the page menu");
  article = swap(article, /<figure class="guarantee-notice[\s\S]*?<\/figure>/, `<p>${NOTICE[lang]}</p>`, "the EU notice");
  article = article
    .replace(/ class="[^"]*"/g, "")
    .replace(/href="\/(?!\/)/g, `href="${SITE}/`)
    .replace(/href="(?:\.\/)?index\.html/g, `href="${SITE}${prefix}/`);
  const css = CSS.replaceAll("FONTS", pathToFileURL(join(ROOT, "assets/fonts")).href);
  const title = article.match(/<h1>([\s\S]*?)<\/h1>/)[1];
  const url = `${SITE.slice(8)}${prefix}/livraison-retours`;
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${title} - Atelier Sauvage</title><style>${css}</style>
<p class="shop">Atelier Sauvage · ${url} · ${VERSION[lang]} ${today}</p>${article}</html>`;
}

function main() {
  const chrome =
    process.env.CHROME ||
    join(homedir(), "Library/Application Support/chrome-for-testing/current/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
  const now = new Date();
  const dir = mkdtempSync(join(tmpdir(), "conditions-"));
  try {
    for (const lang of LANGS) {
      const today = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : `${lang}-BE`, { day: "numeric", month: "long", year: "numeric" }).format(now);
      const file = join(dir, `${lang}.html`);
      writeFileSync(file, pageHtml(lang, today));
      const out = join(ROOT, `assets/legal/conditions-${lang}.pdf`);
      execFileSync(chrome, ["--headless", "--disable-gpu", "--allow-file-access-from-files", `--user-data-dir=${join(dir, "profile")}`, "--no-pdf-header-footer", `--print-to-pdf=${out}`, pathToFileURL(file).href], { stdio: "ignore", timeout: 60_000 });
      console.log(out);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  const sources = Object.fromEntries(LANGS.map((lang) => [lang, sourceHash(lang)]));
  writeFileSync(RECORD, `${JSON.stringify({ made: now.toISOString().slice(0, 10), sources }, null, 2)}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
