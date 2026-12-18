// POST /api/retractation: the online withdrawal function (retractation.html, assets/js/withdrawal.js).
//
// A customer who bought at a distance can withdraw within 14 days; since 19 June 2026 the law asks for a
// function on the website that takes the withdrawal statement and acknowledges it on a durable medium
// (docs/quote-request-brief.md, section 4). This Function:
// 1. checks the statement (quote/withdrawal.js): name, email, which purchase;
// 2. Cloudflare Turnstile (spam check), as on /api/devis;
// 3. stores it in KV (ATELIER_STORE, key "retractation:<yyyymmdd-hhmmss-xxxxxx>", kept 3 years) before any email;
// 4. emails the acknowledgement to the customer first (their language, with the statement and the date and time it was
//    received: the law wants it without delay), then the shop (French, Reply-To = the customer), whose email says
//    whether the acknowledgement went out. Each is tried twice.
//
// The answer is "ok" as soon as the statement is somewhere: stored, acknowledged or in the shop's mailbox. It also
// says what went out, so the page never claims more: `emailed` (acknowledgement) and `notified` (the shop). An error
// means the statement reached nobody, and the page then gives the email address, which is enough to withdraw.
//
// Settings: the same as /api/devis (QUOTE_TO, QUOTE_FROM, RESEND_API_KEY, TURNSTILE_SECRET_KEY); on the live site
// a missing one fails the request rather than skipping the spam check or dropping the email.

import { isProduction } from "../../quote/core.js";
import { TURNSTILE_TEST_SECRET, fail, json, newId, sendEmailWithRetry, turnstileOk } from "../../quote/net.js";
import { checkWithdrawal, withdrawalShopEmail, withdrawalAck } from "../../quote/withdrawal.js";

const RETENTION_SECONDS = 3 * 365 * 24 * 3600;
const MAX_BODY = 10_000;

export const onRequestPost = async ({ request, env }) => {
  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return fail("generic", 413);
    body = JSON.parse(raw);
  } catch {
    return fail("generic", 400);
  }

  const checked = checkWithdrawal(body);
  if (checked.error) return fail(checked.error, checked.status);

  const live = isProduction(new URL(request.url).hostname);
  const emailOn = Boolean(env.RESEND_API_KEY && env.QUOTE_FROM && env.QUOTE_TO);
  if (live && !(env.TURNSTILE_SECRET_KEY && emailOn)) {
    console.error("retractation: live site without TURNSTILE_SECRET_KEY, RESEND_API_KEY, QUOTE_FROM or QUOTE_TO");
    return fail("generic", 500);
  }

  const ip = request.headers.get("cf-connecting-ip") || "";
  if (!(await turnstileOk(String(body.token || ""), ip, env.TURNSTILE_SECRET_KEY || TURNSTILE_TEST_SECRET, "retractation"))) {
    return fail("turnstile", 403);
  }

  const receivedAt = new Date();
  const iso = receivedAt.toISOString();
  const id = newId(iso);
  const record = { id, receivedAt: iso, ...checked.record, emailed: { shop: false, customer: false } };

  const store = env.ATELIER_STORE;
  const save = () =>
    store.put(`retractation:${id}`, JSON.stringify(record), {
      expirationTtl: RETENTION_SECONDS,
      metadata: { receivedAt: iso },
    });
  let stored = false;
  if (store) {
    try {
      await save();
      stored = true;
    } catch (err) {
      console.error("retractation: KV put failed", id, err);
    }
  }

  if (!emailOn) {
    if (!stored) return fail("generic", 500);
    console.warn("retractation: emails not configured, stored only", id);
    return json({ ok: true, id, receivedAt: iso, emailed: false, notified: false });
  }

  const from = `Atelier Sauvage <${env.QUOTE_FROM}>`;
  try {
    await sendEmailWithRetry(env, `${id}-customer`, { from, to: [record.email], reply_to: env.QUOTE_TO, ...withdrawalAck(record) });
    record.emailed.customer = true;
  } catch (err) {
    console.error("retractation: acknowledgement email failed", id, err);
  }

  try {
    await sendEmailWithRetry(env, `${id}-shop`, { from, to: [env.QUOTE_TO], reply_to: record.email, ...withdrawalShopEmail(record) });
    record.emailed.shop = true;
  } catch (err) {
    console.error("retractation: shop email failed", id, err);
  }

  if (!stored && !record.emailed.customer && !record.emailed.shop) return fail("generic", 502);

  if (stored) {
    try {
      await save();
    } catch (err) {
      console.error("retractation: KV update failed", id, err);
    }
  }
  return json({ ok: true, id, receivedAt: iso, emailed: record.emailed.customer, notified: record.emailed.shop });
};

