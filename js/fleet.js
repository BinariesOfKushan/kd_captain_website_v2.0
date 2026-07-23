(function () {
  "use strict";

  function formatINR(value) {
    return Number(value || 0).toLocaleString("en-IN");
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseSpecs(specs) {
    if (Array.isArray(specs)) return specs;
    try { return JSON.parse(specs || "[]"); } catch (e) { return []; }
  }

  function themedImageUrl(url) {
    if (window.KDCaptainSettings && window.KDCaptainSettings.resolveAssetUrl) {
      return window.KDCaptainSettings.resolveAssetUrl(url);
    }
    return url;
  }

  function renderFleetCard(item, options) {
    options = options || {};
    var imageUrl = themedImageUrl(item.imageUrl);
    var badgeClass = item.category === "petrol" ? " fleet-card__badge--petrol" : "";
    var badge = item.badge ? '<span class="fleet-card__badge' + badgeClass + '">' + escapeHtml(item.badge) + "</span>" : "";
    var specs = parseSpecs(item.specs);
    var specsHtml = "";
    if (options.showSpecs && specs.length) {
      specsHtml = '<div class="fleet-card__specs fleet-card__specs--quad">' +
        specs.map(function (spec) {
          return '<div class="fleet-card__spec"><div class="fleet-card__spec-label">' + escapeHtml(spec.label) + '</div><div class="fleet-card__spec-value">' + escapeHtml(spec.value) + "</div></div>";
        }).join("") + "</div>";
    }
    return (
      '<article class="fleet-card motion-item" data-animation="fadeInUp">' +
        badge +
        '<div class="fleet-card__image"><img src="' + escapeHtml(imageUrl) + '" alt="' + escapeHtml(item.name) + '" width="140" height="105" loading="lazy" decoding="async"></div>' +
        '<div class="fleet-card__header"><h3 class="fleet-card__name">' + escapeHtml(item.name) + '</h3><p class="fleet-card__price">From ₹' + formatINR(item.dailyPrice) + "/day</p></div>" +
        '<div class="fleet-card__divider"></div>' +
        (item.description ? '<p class="fleet-card__usage">' + escapeHtml(item.description) + "</p>" : "") +
        specsHtml +
        '<a href="contact.html" class="btn btn--primary btn--lg">Book Now</a>' +
      "</article>"
    );
  }

  function renderFleetInto(container, items, options) {
    if (!container) return;
    if (!items.length) {
      container.innerHTML = '<p class="fleet-grid__empty">Fleet information will appear here soon.</p>';
      return;
    }

    var mode = container.getAttribute("data-fleet-mode") || "grid";
    var limit = Number(container.getAttribute("data-fleet-limit") || 0);

    if (mode === "teaser") {
      var teaserItems = items.slice(0, limit || 4);
      container.innerHTML = teaserItems.map(function (item) {
        return renderFleetCard(item, { showSpecs: false });
      }).join("");
      if (window.KDCaptainMotion && window.KDCaptainMotion.refresh) {
        window.KDCaptainMotion.refresh(container);
      }
      return;
    }

    if (mode === "full") {
      var electric = items.filter(function (item) { return item.category === "electric"; });
      var petrol = items.filter(function (item) { return item.category === "petrol"; });
      container.innerHTML =
        renderCategory("Electric Scooters", "Electric", electric, options) +
        renderCategory("Petrol Scooters", "Petrol", petrol, options);
      if (window.KDCaptainMotion && window.KDCaptainMotion.refresh) {
        window.KDCaptainMotion.refresh(container);
      }
      return;
    }

    container.innerHTML = items.map(function (item) {
      return renderFleetCard(item, options);
    }).join("");
  }

  function renderCategory(title, badgeLabel, items, options) {
    if (!items.length) return "";
    return (
      '<div class="fleet-category motion-item" data-animation="fadeInUp">' +
        '<div class="fleet-category__header">' +
          '<span class="fleet-category__badge' + (badgeLabel === "Petrol" ? " fleet-category__badge--petrol" : "") + '">' + badgeLabel + "</span>" +
          '<h3 class="fleet-category__title">' + title + "</h3>" +
        '</div>' +
        '<div class="fleet-grid">' +
          items.map(function (item) { return renderFleetCard(item, { showSpecs: true }); }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function fetchFleet() {
    return fetch("/api/fleet?t=" + Date.now(), { cache: "default" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        return { items: data.items || [], source: data.source || "default" };
      })
      .catch(function () {
        return { items: [], source: "default" };
      });
  }

  function initFleet() {
    var containers = document.querySelectorAll("[data-fleet-cards]");
    if (!containers.length) return;

    var loader = window.KDCaptainLoader;
    var section = containers[0];
    var request = fetchFleet().then(function (data) {
      containers.forEach(function (container) {
        renderFleetInto(container, data.items, { showSpecs: container.getAttribute("data-fleet-mode") === "full" });
        container.classList.add("is-loaded");
      });
      if (window.KDCaptainSettings && window.KDCaptainSettings.applyFleetImages) {
        window.KDCaptainSettings.applyFleetImages();
      }
    });

    if (loader && loader.trackSection) loader.trackSection(section, request);
    else request;
  }

  window.addEventListener("kdcaptain:settings", function () {
    if (window.KDCaptainSettings && window.KDCaptainSettings.applyFleetImages) {
      window.KDCaptainSettings.applyFleetImages();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFleet);
  } else {
    initFleet();
  }

  window.KDCaptainFleet = {
    fetchFleet: fetchFleet,
    renderFleetInto: renderFleetInto
  };
})();
