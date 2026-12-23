/* The online withdrawal function (retractation.html): sends the statement to /api/retractation
 * (functions/api/retractation.js) and shows the acknowledgement: what was sent and when it was received.
 */
(function () {
  "use strict";

  var page = document.querySelector("[data-withdrawal-page]");
  if (!page) return;
  var form = page.querySelector("[data-withdrawal-form]");
  var done = page.querySelector("[data-withdrawal-done]");
  var errorEl = page.querySelector("[data-withdrawal-error]");
  var submit = form.querySelector('button[type="submit"]');
  var texts = {};
  try { texts = JSON.parse(document.getElementById("withdrawal-texts").textContent); } catch (e) { /* none */ }
  var lang = "fr";
  try { lang = JSON.parse(document.getElementById("quote-config").textContent).lang || "fr"; } catch (e) { /* default */ }

  function error(msg) {
    errorEl.textContent = msg || "";
    errorEl.classList.toggle("hidden", !msg);
  }

  // "15/12/2026, 13:08" in Belgian time, as in the acknowledgement email.
  function receivedLabel(iso) {
    var d = new Date(iso);
    try {
      var date = new Intl.DateTimeFormat("fr-BE", { timeZone: "Europe/Brussels", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
      var time = new Intl.DateTimeFormat("fr-BE", { timeZone: "Europe/Brussels", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
      return (texts.received_at || "{date} {time}").replace("{date}", date).replace("{time}", time);
    } catch (e) {
      return d.toString();
    }
  }

  function resetTurnstile() {
    if (window.turnstile && typeof window.turnstile.reset === "function") {
      try { window.turnstile.reset(); } catch (e) { /* ignore */ }
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    error("");
    var data = new FormData(form);
    var field = function (name) { return String(data.get(name) || "").trim(); };
    var payload = {
      lang: lang,
      first_name: field("first_name"),
      last_name: field("last_name"),
      email: field("email"),
      contract: field("contract"),
      message: field("message"),
      token: field("cf-turnstile-response")
    };
    if (!payload.first_name || !payload.last_name || !payload.email || !payload.contract) { error(texts.error_missing); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) { error(texts.error_email); return; }

    submit.disabled = true;
    var label = submit.textContent;
    submit.textContent = texts.sending || label;

    fetch("/api/retractation", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "generic" }; }); })
      .catch(function () { return { ok: false, error: "generic" }; })
      .then(function (out) {
        submit.disabled = false;
        submit.textContent = label;
        if (out && out.ok) {
          var set = function (key, value) { var el = done.querySelector('[data-done="' + key + '"]'); if (el) el.textContent = value; };
          set("received", out.receivedAt ? receivedLabel(out.receivedAt) : "");
          set("first_name", payload.first_name);
          set("last_name", payload.last_name);
          set("email", payload.email);
          set("contract", payload.contract);
          set("message", payload.message);
          if (!payload.message) {
            done.querySelector("[data-done-message-label]").classList.add("hidden");
            done.querySelector('[data-done="message"]').classList.add("hidden");
          }
          // Say only what happened: the acknowledgement email, and the email that tells the shop.
          done.querySelector("[data-withdrawal-no-email]").classList.toggle("hidden", out.emailed !== false);
          done.querySelector("[data-withdrawal-keep]").classList.toggle("hidden", out.emailed === false);
          done.querySelector("[data-withdrawal-no-shop]").classList.toggle("hidden", out.notified !== false);
          form.classList.add("hidden");
          var formHeading = page.querySelector("[data-withdrawal-form-heading]");
          if (formHeading) formHeading.classList.add("hidden");
          done.classList.remove("hidden");
          var h = done.querySelector("h2");
          if (h) h.focus({ preventScroll: true });
          // The acknowledgement replaces the form, below the steps: bring it into view.
          done.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        resetTurnstile();
        error(texts["error_" + ((out && out.error) || "generic")] || texts.error_generic);
      });
  });
})();
