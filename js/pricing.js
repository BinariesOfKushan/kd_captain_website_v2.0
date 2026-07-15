(function () {
  "use strict";

  var DEFAULT_PRICING = {
    monthly: 6500,
    weekly: 2500,
    daily: 299,
    shortRide: 150
  };

  function formatINR(value) {
    return "\u20B9" + Number(value).toLocaleString("en-IN");
  }

  function applyPricing(data) {
    document.querySelectorAll("[data-price]").forEach(function (el) {
      var key = el.getAttribute("data-price");
      if (data[key] !== undefined) {
        el.textContent = Number(data[key]).toLocaleString("en-IN");
      }
    });

    document.querySelectorAll("[data-price-formatted]").forEach(function (el) {
      var key = el.getAttribute("data-price-formatted");
      if (data[key] !== undefined) {
        el.textContent = formatINR(data[key]);
      }
    });
  }

  function fetchPricing() {
    var apiUrl = "/api/pricing";
    var jsonUrl = "/pricing.json?t=" + Date.now();

    return fetch(apiUrl)
      .then(function (res) {
        if (res.ok) return res.json();
        return fetch(jsonUrl).then(function (r) {
          if (!r.ok) throw new Error("Pricing unavailable");
          return r.json();
        });
      })
      .catch(function () {
        return fetch(jsonUrl)
          .then(function (r) {
            if (!r.ok) return DEFAULT_PRICING;
            return r.json();
          })
          .catch(function () {
            return DEFAULT_PRICING;
          });
      });
  }

  function initPricing() {
    fetchPricing().then(applyPricing);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPricing);
  } else {
    initPricing();
  }

  window.KDRiderPricing = { fetchPricing: fetchPricing, applyPricing: applyPricing, formatINR: formatINR };
})();
