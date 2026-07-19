(function () {
  "use strict";

  var DEFAULT_CARDS = [
    { key: "monthly", title: "Monthly Plan", price: 6500, duration: "30 Days", description: "Maximum savings for long-term riders.", features: ["Best monthly rate", "Priority booking", "Dedicated support"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 1 },
    { key: "weekly", title: "Weekly Plan", price: 2500, duration: "7 Days", description: "Best for regular commuters.", features: ["Flexible pickup", "Helmet included", "Roadside assist"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 2 },
    { key: "daily", title: "Daily Rental", price: 299, duration: "1 Day", description: "Most popular — full-day access across Kolkata.", features: ["Electric or petrol", "Free hub swap", "Priority support"], buttonText: "Book Now", buttonLink: "contact.html", featured: true, active: true, sortOrder: 3 },
    { key: "shortRide", title: "Quick Ride", price: 150, duration: "2 Hours", description: "Quick errands and short hops.", features: ["Any available scooty", "Helmet included", "Easy pickup"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 4 }
  ];

  var refreshTimer = null;

  function logPricing(event, detail) {
    if (typeof console !== "undefined" && console.log) {
      console.log("[KDCaptainPricing]", event, detail !== undefined ? detail : "");
    }
  }

  function getConfig() {
    return window.KDCaptainConfig || {};
  }

  function getSheetConfig() {
    return getConfig().pricingSheet || {};
  }

  function getWebAppUrl() {
    return getSheetConfig().webAppUrl || "";
  }

  function getRefreshMs() {
    var mins = getSheetConfig().refreshMinutes || 5;
    return Math.max(1, mins) * 60 * 1000;
  }

  function formatINR(value) {
    return "\u20B9" + Number(value).toLocaleString("en-IN");
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function legacyFromCards(cards) {
    var legacy = {};
    cards.forEach(function (card) {
      if (card.key) legacy[card.key] = Number(card.price);
    });
    return legacy;
  }

  function legacyKeysToCards(data) {
    var keys = ["monthly", "weekly", "daily", "shortRide"];
    var hasLegacy = keys.some(function (k) {
      return data[k] !== undefined && !isNaN(Number(data[k]));
    });
    if (!hasLegacy) return null;
    logPricing("converting legacy Apps Script format to cards", {
      monthly: data.monthly,
      weekly: data.weekly,
      daily: data.daily,
      shortRide: data.shortRide
    });
    return DEFAULT_CARDS.map(function (card) {
      return Object.assign({}, card, {
        price: data[card.key] !== undefined ? Number(data[card.key]) : card.price
      });
    });
  }

  function normalizePayload(data) {
    if (!data || data.error) return null;
    var cards = Array.isArray(data.cards) && data.cards.length ? data.cards : legacyKeysToCards(data);
    if (!cards || !cards.length) return null;
    return {
      cards: cards,
      legacy: data.legacy || legacyFromCards(cards),
      source: data.source === "google-sheets" ? "google-sheets-live" : (data.source || "google-sheets-live"),
      fetchedAt: data.fetchedAt || new Date().toISOString(),
      updatedAt: data.updatedAt || data.fetchedAt || new Date().toISOString(),
      warning: data.warning
    };
  }

  function fetchLiveViaAppsScript() {
    var webAppUrl = getWebAppUrl();
    if (!webAppUrl) return Promise.reject(new Error("webAppUrl not configured"));
    var url = webAppUrl + (webAppUrl.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
    logPricing("fetch live Apps Script", url);
    return fetch(url, { cache: "no-store", redirect: "follow" })
      .then(function (res) {
        return res.text().then(function (text) {
          logPricing("Apps Script response", { status: res.status, body: text.slice(0, 300) });
          if (!res.ok) throw new Error("Apps Script unavailable");
          var normalized = normalizePayload(JSON.parse(text));
          if (!normalized) throw new Error("Unrecognized Apps Script response format");
          return normalized;
        });
      });
  }

  function fetchViaApi() {
    var url = "/api/pricing?t=" + Date.now();
    logPricing("fetch /api/pricing", url);
    return fetch(url, { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        logPricing("/api/pricing body", data);
        if (data.source === "default" || data.warning) throw new Error(data.warning || "API fallback");
        var normalized = normalizePayload(data);
        if (!normalized) throw new Error("Unrecognized API response format");
        return normalized;
      });
  }

  function fetchPricing() {
    return fetchLiveViaAppsScript()
      .catch(function (err) {
        logPricing("live failed", err.message);
        return fetchViaApi();
      })
      .catch(function (err) {
        logPricing("all sources failed", err.message);
        return {
          cards: DEFAULT_CARDS.slice(),
          legacy: legacyFromCards(DEFAULT_CARDS),
          source: "default",
          warning: "Google Sheet unavailable — using fallback pricing",
          fetchedAt: new Date().toISOString()
        };
      })
      .then(function (data) {
        logPricing("pricing loaded", data);
        return data;
      });
  }

  function applyLegacyPrices(legacy) {
    if (!legacy) return;
    document.querySelectorAll("[data-price]").forEach(function (el) {
      var key = el.getAttribute("data-price");
      if (legacy[key] !== undefined) el.textContent = Number(legacy[key]).toLocaleString("en-IN");
    });
    document.querySelectorAll("[data-price-formatted]").forEach(function (el) {
      var key = el.getAttribute("data-price-formatted");
      if (legacy[key] !== undefined) el.textContent = formatINR(legacy[key]);
    });
  }

  function renderPricingCards(container, cards) {
    if (!container || !cards.length) return;
    container.innerHTML = cards.map(function (card, index) {
      var featured = card.featured ? " pricing-card--featured" : "";
      var delay = (index + 1) * 100;
      var features = (card.features || []).map(function (f) {
        return "<li>" + escapeHtml(f) + "</li>";
      }).join("");
      var badge = card.featured ? '<p class="pricing-card__badge">Best Value</p>' : "";
      var btnClass = card.featured ? "btn btn--primary btn--md" : "btn btn--outline btn--md";
      return (
        '<article class="pricing-card motion-item' + featured + '" data-animation="fadeInUp" data-delay="' + delay + '">' +
          '<p class="pricing-card__plan">' + escapeHtml(card.title) + '</p>' +
          '<p class="pricing-card__price">' + formatINR(card.price) + ' <span>/ ' + escapeHtml(card.duration) + '</span></p>' +
          badge +
          '<p class="pricing-card__desc">' + escapeHtml(card.description) + '</p>' +
          '<ul class="pricing-card__features">' + features + '</ul>' +
          '<a href="' + escapeHtml(card.buttonLink || "contact.html") + '" class="' + btnClass + '">' + escapeHtml(card.buttonText || "Book Now") + '</a>' +
        '</article>'
      );
    }).join("");

    if (window.KDCaptainMotion && window.KDCaptainMotion.refresh) {
      window.KDCaptainMotion.refresh(container);
    }
  }

  function applyPricing(data) {
    applyLegacyPrices(data.legacy);
    document.querySelectorAll("[data-pricing-cards]").forEach(function (container) {
      renderPricingCards(container, data.cards || DEFAULT_CARDS);
    });
  }

  function refreshPricing() {
    var loader = window.KDCaptainLoader;
    var section = document.querySelector("[data-pricing-cards]");
    var request = fetchPricing().then(function (data) {
      applyPricing(data);
      document.querySelectorAll("[data-pricing-cards]").forEach(function (container) {
        container.classList.add("is-loaded");
      });
      return data;
    });
    if (loader && loader.trackSection && section) return loader.trackSection(section, request);
    if (loader && loader.trackInitial) return loader.trackInitial(request);
    return request;
  }

  function pricingMatches(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every(function (card, i) {
      return card.key === b[i].key && Number(card.price) === Number(b[i].price);
    });
  }

  function startAutoRefresh() {
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(refreshPricing, getRefreshMs());
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refreshPricing();
    });
  }

  function initPricing() {
    refreshPricing().then(startAutoRefresh);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPricing);
  } else {
    initPricing();
  }

  window.KDCaptainPricing = {
    DEFAULT_CARDS: DEFAULT_CARDS,
    fetchPricing: fetchPricing,
    applyPricing: applyPricing,
    refreshPricing: refreshPricing,
    renderPricingCards: renderPricingCards,
    formatINR: formatINR,
    pricingMatches: pricingMatches,
    legacyFromCards: legacyFromCards
  };
})();
