import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { termsFile } from "./core.js";
import { LANGS, recordedHashes, sourceHash } from "../scripts/conditions_pdf.mjs";

test("the PDFs of the terms of sale match the page (if not: jekyll build, then node scripts/conditions_pdf.mjs)", () => {
  const recorded = recordedHashes();
  for (const lang of LANGS) {
    assert.equal(recorded[lang], sourceHash(lang), lang);
    assert.ok(statSync(new URL(`..${termsFile(lang).path}`, import.meta.url)).size > 10_000, lang);
  }
});
