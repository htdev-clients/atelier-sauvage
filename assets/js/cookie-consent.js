/* Cookie consent + Meta Pixel loader.
 *
 * GDPR (Belgium/EU): the Meta Pixel sets cookies and sends data to Meta, so it must
 * NOT load until the visitor explicitly accepts. This script:
 *   - shows the banner when no prior choice is stored;
 *   - on Accept  -> stores the choice and loads the Pixel (PageView + catalogue event);
 *   - on Reject  -> stores the choice, loads nothing, stops a Pixel already loaded and deletes its cookies;
 *   - asks again 6 months after the choice (Belgian data protection authority's cookie checklist);
 *   - lets the visitor reopen the banner from any [data-cookie-reopen] control
 *     (footer "Cookies" link, legal page) to change their mind.
 *
 * The Pixel ID comes from window.AS_CONSENT.pixelId (set in _includes/cookie-consent.html
 * from _config.yml -> meta_pixel_id). While that is still the placeholder, we skip loading.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "as_cookie_consent"; // values: "accepted" | "rejected"
  var DATE_KEY = "as_cookie_consent_at"; // when the choice was made (ms)
  var MAX_AGE = 183 * 24 * 3600 * 1000; // 6 months
  var cfg = (window.AS_CONSENT = window.AS_CONSENT || {});
  var pixelId = cfg.pixelId || "";
  var pixelLoaded = false;

  function getChoice() {
    try {
      var value = localStorage.getItem(STORAGE_KEY);
      if (!value) return null;
      var at = Number(localStorage.getItem(DATE_KEY));
      if (!at) localStorage.setItem(DATE_KEY, String(Date.now())); // chosen before dates were kept: count from now
      else if (Date.now() - at > MAX_AGE) return null; // ask again
      return value;
    } catch (e) {
      return null; // privacy mode / storage blocked -> treat as undecided
    }
  }

  function setChoice(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
      localStorage.setItem(DATE_KEY, String(Date.now()));
    } catch (e) {
      /* ignore */
    }
  }

  // For the other scripts (assets/js/quote.js): may an event be sent to Meta right now?
  cfg.granted = function () {
    return getChoice() === "accepted";
  };

  function deletePixelCookies() {
    var host = window.location.hostname;
    var domains = ["", host];
    var parts = host.split(".");
    for (var i = 0; i < parts.length - 1; i++) domains.push("." + parts.slice(i).join("."));
    ["_fbp", "_fbc"].forEach(function (name) {
      domains.forEach(function (domain) {
        document.cookie = name + "=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT" + (domain ? "; domain=" + domain : "");
      });
    });
  }

  function pixelConfigured() {
    // Guard against the placeholder so we never call Meta with a bogus ID.
    return /^\d{10,20}$/.test(pixelId);
  }

  function onCataloguePage() {
    return /(^|\/)catalogue\/?$/.test(window.location.pathname);
  }

  function loadPixel() {
    if (pixelLoaded || !pixelConfigured()) return;
    pixelLoaded = true;

    /* Standard Meta Pixel bootstrap snippet. */
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

    window.fbq("init", pixelId);
    window.fbq("track", "PageView");
    if (onCataloguePage()) {
      window.fbq("track", "ViewContent", { content_category: "catalogue" });
    } else if (window.AS_PRODUCT) {
      // An item's page (_layouts/product.html sets AS_PRODUCT).
      var product = window.AS_PRODUCT;
      window.fbq("track", "ViewContent", {
        content_type: "product",
        content_ids: [product.number],
        content_category: product.category,
        value: Number(product.price) || 0,
        currency: "EUR"
      });
    }
  }

  var banner = document.getElementById("cookie-consent");

  function showBanner() {
    if (banner) banner.classList.remove("hidden");
  }

  function hideBanner() {
    if (banner) banner.classList.add("hidden");
  }

  function accept() {
    setChoice("accepted");
    hideBanner();
    if (pixelLoaded) window.fbq("consent", "grant"); // refused, then accepted again on the same page
    loadPixel();
  }

  function reject() {
    setChoice("rejected");
    hideBanner();
    // A Pixel loaded earlier on this page stays in memory: revoke stops it sending and setting cookies.
    if (pixelLoaded) window.fbq("consent", "revoke");
    deletePixelCookies();
  }

  // Wire up banner buttons.
  if (banner) {
    var acceptBtn = banner.querySelector("[data-cookie-accept]");
    var rejectBtn = banner.querySelector("[data-cookie-reject]");
    if (acceptBtn) acceptBtn.addEventListener("click", accept);
    if (rejectBtn) rejectBtn.addEventListener("click", reject);
  }

  // "Cookies" reopen controls anywhere on the page.
  document.querySelectorAll("[data-cookie-reopen]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      showBanner();
    });
  });

  // Initial state.
  var choice = getChoice();
  if (choice === "accepted") {
    loadPixel();
  } else {
    deletePixelCookies(); // left from an earlier yes
    if (choice !== "rejected") showBanner(); // undecided, or asked more than 6 months ago
  }
})();
