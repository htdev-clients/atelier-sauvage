/* The visitor's quote list ("Ma demande") and the quote request form.
 *
 * - Every "Demander un devis" button (_includes/quote-button.html, on catalogue cards and item pages) puts its
 *   item in the list and opens /demande/.
 * - The navbar shows "Ma demande" with a count while the list holds something (_includes/navbar.html).
 * - /demande/ (demande.html) shows the list and sends the request to /api/devis (functions/api/devis.js).
 *
 * The list lives in the browser (localStorage), as item snapshots. Nothing in it is trusted by the server: the
 * Function reads names, prices and sold status from the build's /catalogue.json.
 */
(function () {
  "use strict";

  var KEY = "as_quote";
  var MAX_ITEMS = 20; // same limit in functions/api/devis.js

  var cfg = { lang: "fr", prefix: "" };
  try {
    var el = document.getElementById("quote-config");
    if (el) cfg = JSON.parse(el.textContent);
  } catch (e) { /* defaults */ }

  // ── storage ──────────────────────────────────────────────────────────────
  function getList() {
    try {
      var list = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(list) ? list.filter(function (i) { return i && typeof i.number === "string"; }) : [];
    } catch (e) {
      return [];
    }
  }
  function setList(list) {
    try {
      if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
      else localStorage.removeItem(KEY);
    } catch (e) { /* storage blocked: the list does not persist */ }
    updateNav();
    reflectButtons();
  }
  function has(number) {
    return getList().some(function (i) { return i.number === number; });
  }

  // ── helpers ──────────────────────────────────────────────────────────────
  function pageUrl(path) { return cfg.prefix + path; }
  function itemUrl(number) { return pageUrl("/catalogue/" + encodeURIComponent(number) + "/"); }
  function thumbUrl(number) { return "/assets/img/catalog/480/" + encodeURIComponent(number) + "-480.webp"; }
  function fmtPrice(value) {
    var n = Number(value);
    if (!value || !isFinite(n)) return "";
    try {
      return new Intl.NumberFormat(cfg.lang + "-BE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
    } catch (e) {
      return n + " €";
    }
  }
  function track(event, params) {
    var consent = window.AS_CONSENT;
    if (typeof window.fbq === "function" && consent && consent.granted && consent.granted()) {
      try { window.fbq("track", event, params || {}); } catch (e) { /* ignore */ }
    }
  }

  // ── every page: navbar count and buttons ─────────────────────────────────
  function updateNav() {
    var n = getList().length;
    document.querySelectorAll("[data-quote-count]").forEach(function (el) { el.textContent = String(n); });
    document.querySelectorAll("[data-quote-nav]").forEach(function (el) { el.classList.toggle("hidden", n === 0); });
  }

  function reflectButtons() {
    var numbers = getList().map(function (i) { return i.number; });
    document.querySelectorAll("[data-quote-add]").forEach(function (btn) {
      var inList = numbers.indexOf(btn.getAttribute("data-quote-add")) !== -1;
      var add = btn.querySelector("[data-label-add]");
      var inn = btn.querySelector("[data-label-in]");
      if (add) add.classList.toggle("hidden", inList);
      if (inn) inn.classList.toggle("hidden", !inList);
    });
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-quote-add]");
    if (!btn) return;
    var number = btn.getAttribute("data-quote-add");
    var list = getList();
    if (!has(number) && list.length < MAX_ITEMS) {
      list.push({
        number: number,
        description: btn.getAttribute("data-description") || "",
        price: btn.getAttribute("data-price") || ""
      });
      setList(list);
    }
    window.location.href = pageUrl("/demande/");
  });

  // Back from /demande/ with the browser's back button: the page comes from the cache, with old labels.
  window.addEventListener("pageshow", function () {
    updateNav();
    reflectButtons();
  });

  // ── /demande/ ────────────────────────────────────────────────────────────
  function initQuotePage() {
    var page = document.querySelector("[data-quote-page]");
    if (!page) return;

    var texts = {};
    try { texts = JSON.parse(document.getElementById("quote-texts").textContent); } catch (e) { /* none */ }

    var listView = page.querySelector("[data-quote-list-view]");
    var emptyView = page.querySelector("[data-quote-empty]");
    var successView = page.querySelector("[data-quote-success]");
    var itemsEl = page.querySelector("[data-quote-items]");
    var noticeEl = page.querySelector("[data-quote-notice]");
    var errorEl = page.querySelector("[data-quote-error]");
    var template = page.querySelector("#quote-item-template");
    var form = page.querySelector("[data-quote-form]");
    var submit = form.querySelector("[type=submit]");
    var addMore = page.querySelector("[data-quote-add-more]");

    function show(view) {
      [listView, emptyView, successView].forEach(function (v) { v.classList.toggle("hidden", v !== view); });
    }

    function notice(text, items) {
      if (!text) { noticeEl.classList.add("hidden"); noticeEl.textContent = ""; return; }
      noticeEl.textContent = text + " " + items.map(function (i) {
        return (i.description || "") + " (" + i.number + ")";
      }).join(", ");
      noticeEl.classList.remove("hidden");
    }

    function error(text) {
      errorEl.textContent = text || "";
      errorEl.classList.toggle("hidden", !text);
    }

    function render() {
      var list = getList();
      itemsEl.innerHTML = "";
      if (!list.length) { show(emptyView); return; }
      show(listView);
      list.forEach(function (item) {
        var node = template.content.cloneNode(true);
        node.querySelectorAll("[data-link]").forEach(function (a) { a.href = itemUrl(item.number); });
        var img = node.querySelector("[data-img]");
        img.src = thumbUrl(item.number);
        img.alt = item.description || item.number;
        node.querySelector("[data-title]").textContent = item.description || item.number;
        node.querySelector("[data-number]").textContent = item.number;
        node.querySelector("[data-price]").textContent = fmtPrice(item.price);
        var remove = node.querySelector("[data-remove]");
        remove.setAttribute("aria-label", (texts.remove || "Retirer") + " " + (item.description || item.number));
        remove.addEventListener("click", function () {
          setList(getList().filter(function (i) { return i.number !== item.number; }));
          notice("");
          error("");
          render();
        });
        itemsEl.appendChild(node);
      });
    }

    // Bring the snapshots up to date with the current build: a piece may have been sold in the shop since,
    // or its name or price changed in the Sheet.
    function refreshFromBuild() {
      var list = getList();
      if (!list.length) return;
      fetch("/catalogue.json", { headers: { Accept: "application/json" } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !data.items) return;
          var removed = [];
          var next = [];
          getList().forEach(function (item) {
            var live = data.items[item.number];
            if (!live || live.sold) { removed.push(item); return; }
            next.push({ number: item.number, description: live.description, price: live.prix });
          });
          setList(next);
          render();
          if (removed.length) notice(texts.error_unavailable, removed);
        })
        .catch(function () { /* offline: keep the snapshot */ });
    }

    // "Ajouter d'autres objets": back to the catalogue where the visitor was, when they came from it.
    if (addMore) {
      addMore.addEventListener("click", function (e) {
        var ref = document.referrer;
        if (ref && ref.indexOf(window.location.origin + pageUrl("/catalogue/")) === 0 && window.history.length > 1) {
          e.preventDefault();
          window.history.back();
        }
      });
    }

    function resetTurnstile() {
      if (window.turnstile && typeof window.turnstile.reset === "function") {
        try { window.turnstile.reset(); } catch (e) { /* ignore */ }
      }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      error("");
      var list = getList();
      if (!list.length) { error(texts.error_empty); return; }

      var data = new FormData(form);
      var field = function (name) { return String(data.get(name) || "").trim(); };
      var payload = {
        lang: cfg.lang,
        items: list.map(function (i) { return i.number; }),
        first_name: field("first_name"),
        last_name: field("last_name"),
        email: field("email"),
        country: field("country"),
        street: field("street"),
        postcode: field("postcode"),
        town: field("town"),
        message: field("message"),
        website: field("website"),
        token: field("cf-turnstile-response")
      };
      if (!payload.first_name || !payload.last_name || !payload.email || !payload.country || !payload.street || !payload.postcode || !payload.town) {
        error(texts.error_missing);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
        error(texts.error_email);
        return;
      }

      submit.disabled = true;
      var label = submit.textContent;
      submit.textContent = texts.sending || label;

      fetch("/api/devis", {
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
            track("Lead", { content_ids: payload.items, content_type: "product", num_items: payload.items.length });
            setList([]);
            form.reset();
            show(successView);
            var heading = successView.querySelector("h2");
            if (heading) heading.focus();
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }
          resetTurnstile();
          var code = (out && out.error) || "generic";
          if (code === "unavailable" && Array.isArray(out.items)) {
            var gone = getList().filter(function (i) { return out.items.indexOf(i.number) !== -1; });
            setList(getList().filter(function (i) { return out.items.indexOf(i.number) === -1; }));
            render();
            notice(texts.error_unavailable, gone);
            if (getList().length) noticeEl.scrollIntoView({ block: "center" });
            return;
          }
          error(texts["error_" + code] || texts.error_generic);
        });
    });

    render();
    refreshFromBuild();
  }

  function init() {
    updateNav();
    reflectButtons();
    initQuotePage();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
