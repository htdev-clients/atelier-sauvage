// What the two form Functions share (functions/api/devis.js, functions/api/retractation.js): JSON answers,
// the Turnstile check and sending through Resend. Kept here because every file under functions/ is a route.

// Cloudflare's documented test secret: every token passes. Previews only, until the real widget exists.
export const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA";

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const fail = (error, status, extra = {}) => json({ ok: false, error, ...extra }, status);

/** Request id like 20261215-120858-9ce622, from the time it came in. */
export const newId = (iso) => `${iso.slice(0, 19).replace(/[-:]/g, "").replace("T", "-")}-${crypto.randomUUID().slice(0, 6)}`;

export async function turnstileOk(token, ip, secret, label) {
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const out = await res.json();
    return out.success === true;
  } catch (err) {
    console.error(`${label}: Turnstile unreachable`, err);
    return false;
  }
}

export async function sendEmail(env, idempotencyKey, message) {
  const base = env.RESEND_API_BASE || "https://api.resend.com";
  const res = await fetch(`${base}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

/** Sends with one retry a second later. The idempotency key keeps Resend from sending the same email twice. */
export async function sendEmailWithRetry(env, idempotencyKey, message) {
  try {
    await sendEmail(env, idempotencyKey, message);
  } catch (err) {
    console.warn("email failed once, trying again", idempotencyKey, err);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await sendEmail(env, idempotencyKey, message);
  }
}

/** A file of the site (env.ASSETS) as a Resend attachment. Throws when it is missing. */
export async function siteAttachment(env, requestUrl, path, filename) {
  const res = await env.ASSETS.fetch(new URL(path, requestUrl));
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { filename, content: btoa(binary) };
}
