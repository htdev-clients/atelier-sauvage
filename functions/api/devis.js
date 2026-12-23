// POST /api/devis: a quote request from /demande/ (demande.html, assets/js/quote.js).
//
// 1. Checks the request against the build's /catalogue.json (quote/core.js): fields, delivery country,
//    items still for sale. A filled honeypot is answered "ok" and dropped.
// 2. Cloudflare Turnstile (spam check).
// 3. Stores the request in KV (ATELIER_STORE, key "devis:<yyyymmdd-hhmmss-xxxxxx>", kept a year) before any email, so
//    nothing is lost if an email fails.
// 4. Emails the shop (French, Reply-To = the visitor) and the visitor (their language, Reply-To = the shop)
//    through Resend, when RESEND_API_KEY, QUOTE_FROM and QUOTE_TO are set, each with one retry. The visitor's copy
//    carries two PDFs (assets/legal/): the terms of sale and the EU notice on the legal guarantee, which the law asks
//    for on a durable medium before a distance sale. If that copy fails, or goes out without them, a third email tells
//    the shop to attach them to the quote. If the shop's email fails, the visitor is told it did not go through (it
//    stays in KV), rather than waiting for an answer that will never come.
//
// Answers JSON: { ok: true } or { ok: false, error: "<code>", items? }; the page shows the text for the code
// (translations.<lang>.quote.error_<code>).
//
// Settings on the Pages project (Production and Preview):
//   QUOTE_TO              where requests go: the shop's Gmail (Preview too since 2026-12-23, for the test with the shop)
//   QUOTE_FROM            sender, on a domain verified in Resend, e.g. devis@ateliersauvageheusy.be
//   RESEND_API_KEY        secret: the shop's own Resend account, a sending-only key
//   TURNSTILE_SECRET_KEY  secret: from the Turnstile widget; without it, previews use Cloudflare's always-pass test
//                         secret, and the live site refuses every request
//   RESEND_API_BASE       optional, for local tests only

import { checkRequest, copyProblemEmail, isProduction, noticeFile, shopEmail, termsFile, visitorEmail } from "../../quote/core.js";
import { TURNSTILE_TEST_SECRET, fail, json, newId, sendEmailWithRetry, siteAttachment, turnstileOk } from "../../quote/net.js";

const RETENTION_SECONDS = 365 * 24 * 3600;
const MAX_BODY = 20_000;

export const onRequestPost = async ({ request, env }) => {
  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return fail("generic", 413);
    body = JSON.parse(raw);
  } catch {
    return fail("generic", 400);
  }

  let catalogue;
  try {
    const res = await env.ASSETS.fetch(new URL("/catalogue.json", request.url));
    if (!res.ok) throw new Error(`catalogue.json ${res.status}`);
    catalogue = await res.json();
  } catch (err) {
    console.error("devis: catalogue unreadable", err);
    return fail("generic", 500);
  }

  const checked = checkRequest(body, catalogue);
  if (checked.spam) return json({ ok: true });
  if (checked.error) return fail(checked.error, checked.status, checked.items ? { items: checked.items } : {});

  // On the live site a missing setting is an error, never a silent fallback: no spam check, or requests no one reads.
  const live = isProduction(new URL(request.url).hostname);
  const emailOn = Boolean(env.RESEND_API_KEY && env.QUOTE_FROM && env.QUOTE_TO);
  if (live && !(env.TURNSTILE_SECRET_KEY && emailOn)) {
    console.error("devis: live site without TURNSTILE_SECRET_KEY, RESEND_API_KEY, QUOTE_FROM or QUOTE_TO");
    return fail("generic", 500);
  }

  const ip = request.headers.get("cf-connecting-ip") || "";
  if (!(await turnstileOk(String(body.token || ""), ip, env.TURNSTILE_SECRET_KEY || TURNSTILE_TEST_SECRET, "devis"))) {
    return fail("turnstile", 403);
  }

  const receivedAt = new Date().toISOString();
  const id = newId(receivedAt);
  const record = { id, receivedAt, ...checked.record, emailed: { shop: false, visitor: false } };

  const store = env.ATELIER_STORE;
  const save = () =>
    store.put(`devis:${id}`, JSON.stringify(record), {
      expirationTtl: RETENTION_SECONDS,
      metadata: { receivedAt, items: record.items.length },
    });
  let stored = false;
  if (store) {
    try {
      await save();
      stored = true;
    } catch (err) {
      console.error("devis: KV put failed", id, err);
    }
  }

  if (!emailOn) {
    // Previews only (refused above on the live site): the request is at least stored.
    if (!stored) return fail("generic", 500);
    console.warn("devis: emails not configured, request stored only", id);
    return json({ ok: true });
  }

  const from = `Atelier Sauvage <${env.QUOTE_FROM}>`;
  try {
    const mail = shopEmail(record);
    await sendEmailWithRetry(env, `${id}-shop`, { from, to: [env.QUOTE_TO], reply_to: record.email, ...mail });
    record.emailed.shop = true;
  } catch (err) {
    console.error("devis: shop email failed", id, err);
    return fail("generic", 502);
  }

  let attachments = [];
  try {
    attachments = await Promise.all(
      [termsFile(record.lang), noticeFile(record.lang)].map(({ path, filename }) => siteAttachment(env, request.url, path, filename))
    );
  } catch (err) {
    console.error("devis: terms or guarantee notice unreadable, copy sent without them", id, err);
  }
  const attached = attachments.length > 0;
  const files = attached ? { attachments } : {};
  try {
    const mail = visitorEmail(record);
    await sendEmailWithRetry(env, `${id}-visitor`, { from, to: [record.email], reply_to: env.QUOTE_TO, ...mail, ...files });
    record.emailed.visitor = true;
  } catch (err) {
    console.error("devis: visitor email failed", id, err);
  }
  if (!record.emailed.visitor || !attached) {
    try {
      const mail = copyProblemEmail(record, { sent: record.emailed.visitor, attached });
      await sendEmailWithRetry(env, `${id}-copy`, { from, to: [env.QUOTE_TO], reply_to: record.email, ...mail, ...files });
    } catch (err) {
      console.error("devis: the shop was not told about the visitor's copy", id, err);
    }
  }

  if (stored) {
    try {
      await save();
    } catch (err) {
      console.error("devis: KV update failed", id, err);
    }
  }
  return json({ ok: true });
};

