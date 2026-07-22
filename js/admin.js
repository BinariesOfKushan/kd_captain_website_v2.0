(function () {
  "use strict";

  var loginScreen = document.getElementById("admin-login-screen");
  var dashboard = document.getElementById("admin-dashboard");
  var loginForm = document.getElementById("admin-login");
  var loginBtn = document.getElementById("admin-login-btn");
  var loginError = document.getElementById("admin-login-error");
  var passwordToggle = document.getElementById("admin-password-toggle");
  var passwordInput = document.getElementById("admin-key");
  var refreshBtn = document.getElementById("admin-refresh-btn");
  var toastContainer = document.getElementById("admin-toast");
  var lastUpdatedEl = document.getElementById("admin-last-updated");
  var sourceEl = document.getElementById("admin-pricing-source");
  var warningEl = document.getElementById("admin-sheet-warning");
  var statsContainer = document.getElementById("admin-stats");
  var settingsForm = document.getElementById("admin-settings-form");
  var settingsSaveBtn = document.getElementById("admin-settings-save-btn");
  var settingsRefreshBtn = document.getElementById("admin-settings-refresh-btn");
  var enquiriesBody = document.getElementById("admin-enquiries-body");
  var enquiriesMeta = document.getElementById("admin-enquiries-meta");
  var enqSearch = document.getElementById("enq-search");
  var enqStatus = document.getElementById("enq-status");
  var enqDateFrom = document.getElementById("enq-date-from");
  var enqFilterBtn = document.getElementById("enq-filter-btn");
  var enqRefreshBtn = document.getElementById("enq-refresh-btn");
  var enqPrevBtn = document.getElementById("enq-prev-btn");
  var enqNextBtn = document.getElementById("enq-next-btn");
  var enqPageInfo = document.getElementById("enq-page-info");
  var logoutBtn = document.getElementById("admin-logout-btn");
  var bookingsBody = document.getElementById("admin-bookings-body");
  var bookingsMeta = document.getElementById("admin-bookings-meta");
  var bkgSearch = document.getElementById("bkg-search");
  var bkgStatus = document.getElementById("bkg-status");
  var bkgDateFrom = document.getElementById("bkg-date-from");
  var bkgFilterBtn = document.getElementById("bkg-filter-btn");
  var bkgRefreshBtn = document.getElementById("bkg-refresh-btn");
  var bkgPrevBtn = document.getElementById("bkg-prev-btn");
  var bkgNextBtn = document.getElementById("bkg-next-btn");
  var bkgPageInfo = document.getElementById("bkg-page-info");
  var pricingBody = document.getElementById("admin-pricing-body");
  var pricingSearch = document.getElementById("pricing-search");
  var pricingPrevBtn = document.getElementById("pricing-prev-btn");
  var pricingNextBtn = document.getElementById("pricing-next-btn");
  var pricingPageInfo = document.getElementById("pricing-page-info");
  var pricingAddBtn = document.getElementById("admin-pricing-add-btn");
  var fleetBody = document.getElementById("admin-fleet-body");
  var fleetSearch = document.getElementById("fleet-search");
  var fleetPrevBtn = document.getElementById("fleet-prev-btn");
  var fleetNextBtn = document.getElementById("fleet-next-btn");
  var fleetPageInfo = document.getElementById("fleet-page-info");
  var fleetRefreshBtn = document.getElementById("admin-fleet-refresh-btn");
  var fleetAddBtn = document.getElementById("admin-fleet-add-btn");
  var themeForm = document.getElementById("admin-theme-form");
  var themeSaveBtn = document.getElementById("admin-theme-save-btn");
  var themePreview = document.getElementById("admin-theme-preview");
  var adminModal = document.getElementById("admin-modal");
  var adminModalTitle = document.getElementById("admin-modal-title");
  var adminModalBody = document.getElementById("admin-modal-body");
  var adminModalSave = document.getElementById("admin-modal-save");
  var confirmModal = document.getElementById("admin-confirm-modal");
  var confirmBody = document.getElementById("admin-confirm-body");
  var confirmYes = document.getElementById("admin-confirm-yes");

  var adminKey = "";
  var SESSION_KEY = "kdcaptain_admin_session";
  var SESSION_TTL_MS = 8 * 60 * 60 * 1000;
  var currentCards = [];
  var currentSettings = {};
  var currentFleet = [];
  var enquiriesPage = 1;
  var enquiriesLimit = 15;
  var enquiriesTotal = 0;
  var bookingsPage = 1;
  var bookingsLimit = 15;
  var bookingsTotal = 0;
  var pricingPage = 1;
  var pricingLimit = 10;
  var fleetPage = 1;
  var fleetLimit = 10;
  var activeSection = "pricing";
  var modalContext = null;
  var confirmCallback = null;

  var ENQUIRY_STATUSES = ["New", "Contacted", "Closed"];
  var BOOKING_STATUSES = ["New", "Contacted", "Confirmed", "Closed"];

  function logAdmin(event, detail) {
    if (typeof console !== "undefined" && console.log) {
      console.log("[KDCaptainAdmin]", event, detail !== undefined ? detail : "");
    }
  }

  function formatINR(value) {
    return Number(value).toLocaleString("en-IN");
  }

  function setLoading(btn, loading, label) {
    if (!btn) return;
    if (loading) {
      btn.classList.add("btn--loading");
      btn.dataset.originalText = btn.textContent;
      btn.textContent = label || "Loading…";
      btn.disabled = true;
    } else {
      btn.classList.remove("btn--loading");
      btn.textContent = btn.dataset.originalText || btn.textContent;
      btn.disabled = false;
    }
  }

  function formatTimestamp(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("en-IN", {
        day: "numeric", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit"
      });
    } catch (e) {
      return "—";
    }
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message, isError) {
    if (!toastContainer) return;
    var item = document.createElement("div");
    item.className = "admin-toast__item" + (isError ? " admin-toast__item--error" : " admin-toast__item--success");
    item.innerHTML = '<span class="admin-toast__icon' + (isError ? " admin-toast__icon--error" : " admin-toast__icon--success") + '" aria-hidden="true"></span>' +
      '<span class="admin-toast__text">' + message + "</span>";
    toastContainer.appendChild(item);
    setTimeout(function () {
      item.style.opacity = "0";
      item.style.transform = "translateY(8px)";
      item.style.transition = "opacity 0.3s, transform 0.3s";
      setTimeout(function () { item.remove(); }, 300);
    }, 4500);
  }

  function showLoginError(message) {
    if (!loginError) return;
    if (!message) {
      loginError.hidden = true;
      loginError.textContent = "";
      return;
    }
    loginError.hidden = false;
    loginError.textContent = message;
  }

  function saveSession(key) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ key: key, at: Date.now() }));
    } catch (e) { /* ignore */ }
  }

  function loadSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data.key || Date.now() - data.at > SESSION_TTL_MS) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return data.key;
    } catch (e) {
      return null;
    }
  }

  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    adminKey = "";
    if (loginScreen) loginScreen.hidden = false;
    if (dashboard) dashboard.hidden = true;
    if (loginForm) loginForm.reset();
    showLoginError("");
  }

  function verifyAdminKey(key) {
    return fetch("/api/enquiries?page=1&limit=1&t=" + Date.now(), {
      headers: { "X-Admin-Key": key }
    }).then(function (r) {
      if (r.status === 401) throw new Error("INVALID_PASSWORD");
      if (!r.ok) throw new Error("Could not verify admin access.");
      return true;
    });
  }

  function applyAdminBranding(settings) {
    if (window.KDCaptainSettings && window.KDCaptainSettings.applySettings) {
      window.KDCaptainSettings.applySettings({ settings: settings });
    }
  }

  function formatPhoneDisplay(tel) {
    var digits = String(tel || "").replace(/\D/g, "");
    if (digits.length === 12 && digits.indexOf("91") === 0) {
      return "+91 " + digits.slice(2, 7) + " " + digits.slice(7);
    }
    return tel;
  }

  function normalizeSettingsForForm(settings) {
    var merged = Object.assign({}, getDefaultSettings(), settings || {});
    merged.facebook = merged.facebook || merged.socialFacebook || "";
    merged.instagram = merged.instagram || merged.socialInstagram || "";
    merged.youtube = merged.youtube || merged.socialYoutube || "";
    merged.footerText = merged.footerText || merged.footerCopyright || "";
    return merged;
  }

  function unlockDashboard(pricingData, settings) {
    loadPricingIntoDashboard(pricingData);
    populateSettingsForm(settings);
    applyAdminBranding(normalizeSettingsForForm(settings));
    if (loginScreen) loginScreen.hidden = true;
    if (dashboard) dashboard.hidden = false;
    showSection(activeSection || "pricing");
    showToast(
      pricingData.source === "default" ? "Sheet unavailable — showing fallback data." : "Dashboard loaded from Google Sheets.",
      pricingData.source === "default"
    );
  }

  function showSection(name) {
    activeSection = name;
    document.querySelectorAll(".admin-section").forEach(function (section) {
      section.hidden = section.id !== "section-" + name;
    });
    document.querySelectorAll(".admin-sidebar__link[data-section]").forEach(function (link) {
      link.classList.toggle("admin-sidebar__link--active", link.getAttribute("data-section") === name);
    });
    if (name === "enquiries") loadEnquiries();
    if (name === "bookings") loadBookings();
    if (name === "fleet") loadFleetAdmin();
    if (name === "theme") populateThemeForm();
    if (name === "pricing") renderPricingTable();
  }

  document.querySelectorAll(".admin-sidebar__link[data-section]").forEach(function (link) {
    link.addEventListener("click", function () {
      showSection(link.getAttribute("data-section"));
    });
  });

  /* ── Modals ── */

  function openModal(title, bodyHtml, onSave) {
    modalContext = { onSave: onSave };
    if (adminModalTitle) adminModalTitle.textContent = title;
    if (adminModalBody) adminModalBody.innerHTML = bodyHtml;
    if (adminModal) adminModal.hidden = false;
    document.body.classList.add("admin-modal-open");
  }

  function closeModal() {
    modalContext = null;
    if (adminModal) adminModal.hidden = true;
    if (adminModalBody) adminModalBody.innerHTML = "";
    document.body.classList.remove("admin-modal-open");
  }

  function openConfirm(title, message, onConfirm) {
    confirmCallback = onConfirm;
    if (document.getElementById("admin-confirm-title")) {
      document.getElementById("admin-confirm-title").textContent = title;
    }
    if (confirmBody) confirmBody.textContent = message;
    if (confirmModal) confirmModal.hidden = false;
    document.body.classList.add("admin-modal-open");
  }

  function closeConfirm() {
    confirmCallback = null;
    if (confirmModal) confirmModal.hidden = true;
    if (!adminModal || adminModal.hidden) document.body.classList.remove("admin-modal-open");
  }

  if (adminModal) {
    adminModal.querySelectorAll("[data-modal-close]").forEach(function (el) {
      el.addEventListener("click", closeModal);
    });
  }
  if (confirmModal) {
    confirmModal.querySelectorAll("[data-confirm-close]").forEach(function (el) {
      el.addEventListener("click", closeConfirm);
    });
  }
  if (adminModalSave) {
    adminModalSave.addEventListener("click", function () {
      if (!modalContext || !modalContext.onSave) return;
      modalContext.onSave();
    });
  }
  if (confirmYes) {
    confirmYes.addEventListener("click", function () {
      if (confirmCallback) confirmCallback();
      closeConfirm();
    });
  }

  /* ── Pricing ── */

  function showSheetWarning(data) {
    if (!warningEl) return;
    var isFallback = data.source === "default" || data.warning;
    warningEl.hidden = !isFallback;
    if (isFallback && data.warning) warningEl.textContent = "⚠ " + data.warning;
  }

  function updateSourceLabel(data) {
    if (!sourceEl) return;
    if (data.source === "google-sheets-live") {
      sourceEl.textContent = "Source: Google Sheets (live cards)";
      sourceEl.classList.remove("admin-header__source--warn");
    } else {
      sourceEl.textContent = "Source: Fallback defaults — Google Sheet unavailable";
      sourceEl.classList.add("admin-header__source--warn");
    }
  }

  function updateLastUpdated(data) {
    if (!lastUpdatedEl) return;
    lastUpdatedEl.classList.remove("admin-meta--loading");
    var span = lastUpdatedEl.querySelector("span:last-child");
    var ts = data.updatedAt || data.fetchedAt;
    if (span) span.textContent = "Last updated: " + formatTimestamp(ts);
    updateSourceLabel(data);
    showSheetWarning(data);
  }

  function renderStats(cards) {
    if (!statsContainer) return;
    statsContainer.innerHTML = cards.map(function (card) {
      var featured = card.featured ? " admin-stat--featured" : "";
      var badge = card.featured ? '<span class="admin-stat__badge">Featured</span>' : "";
      return (
        '<article class="admin-stat' + featured + '">' +
          '<div class="admin-stat__icon admin-stat__icon--card" aria-hidden="true"></div>' +
          '<p class="admin-stat__label">' + escapeHtml(card.title) + '</p>' +
          '<p class="admin-stat__value">₹' + formatINR(card.price) + ' <span>/ ' + escapeHtml(card.duration) + '</span></p>' +
          badge +
        '</article>'
      );
    }).join("");
  }

  function getFilteredPricingCards() {
    var query = pricingSearch ? pricingSearch.value.trim().toLowerCase() : "";
    if (!query) return currentCards.slice();
    return currentCards.filter(function (card) {
      return [card.key, card.title, card.duration, card.description].join(" ").toLowerCase().indexOf(query) !== -1;
    });
  }

  function updatePricingPagination(total) {
    var totalPages = Math.max(1, Math.ceil(total / pricingLimit));
    if (pricingPage > totalPages) pricingPage = totalPages;
    if (pricingPageInfo) pricingPageInfo.textContent = "Page " + pricingPage + " of " + totalPages;
    if (pricingPrevBtn) pricingPrevBtn.disabled = pricingPage <= 1;
    if (pricingNextBtn) pricingNextBtn.disabled = pricingPage >= totalPages;
  }

  function renderPricingTable() {
    if (!pricingBody) return;
    var filtered = getFilteredPricingCards();
    var totalPages = Math.max(1, Math.ceil(filtered.length / pricingLimit));
    if (pricingPage > totalPages) pricingPage = totalPages;
    var start = (pricingPage - 1) * pricingLimit;
    var pageItems = filtered.slice(start, start + pricingLimit);

    if (!filtered.length) {
      pricingBody.innerHTML = '<tr><td colspan="7" class="admin-table__empty">No pricing plans found.</td></tr>';
      updatePricingPagination(0);
      return;
    }

    pricingBody.innerHTML = pageItems.map(function (card) {
      var index = currentCards.indexOf(card);
      return (
        "<tr>" +
          "<td><code>" + escapeHtml(card.key) + "</code></td>" +
          "<td>" + escapeHtml(card.title) + "</td>" +
          "<td>₹" + formatINR(card.price) + "</td>" +
          "<td>" + escapeHtml(card.duration) + "</td>" +
          "<td>" + (card.featured ? '<span class="admin-badge admin-badge--accent">Yes</span>' : "—") + "</td>" +
          "<td>" + (card.active !== false ? '<span class="admin-badge admin-badge--success">Active</span>' : '<span class="admin-badge">Inactive</span>') + "</td>" +
          '<td class="admin-table__actions">' +
            '<button type="button" class="btn btn--outline btn--xs admin-edit-pricing" data-index="' + index + '">Edit</button>' +
            '<button type="button" class="btn btn--outline btn--xs admin-delete-pricing" data-index="' + index + '">Delete</button>' +
          "</td>" +
        "</tr>"
      );
    }).join("");

    pricingBody.querySelectorAll(".admin-edit-pricing").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openPricingModal(Number(btn.getAttribute("data-index")));
      });
    });
    pricingBody.querySelectorAll(".admin-delete-pricing").forEach(function (btn) {
      btn.addEventListener("click", function () {
        confirmDeletePricing(Number(btn.getAttribute("data-index")));
      });
    });
    updatePricingPagination(filtered.length);
  }

  function pricingModalHtml(card, isNew) {
    card = card || {};
    return (
      '<div class="admin-form-grid">' +
        '<div class="form-group"><label>Plan Key</label><input type="text" id="modal-pricing-key" value="' + escapeHtml(card.key || "") + '"' + (isNew ? "" : " readonly") + ' required></div>' +
        '<div class="form-group"><label>Title</label><input type="text" id="modal-pricing-title" value="' + escapeHtml(card.title || "") + '" required></div>' +
        '<div class="form-group"><label>Price (INR)</label><input type="number" id="modal-pricing-price" min="0" step="1" value="' + Number(card.price || 0) + '" required></div>' +
        '<div class="form-group"><label>Duration</label><input type="text" id="modal-pricing-duration" value="' + escapeHtml(card.duration || "") + '" required></div>' +
        '<div class="form-group admin-form-grid__full"><label>Description</label><textarea id="modal-pricing-description" rows="2" required>' + escapeHtml(card.description || "") + '</textarea></div>' +
        '<div class="form-group admin-form-grid__full"><label>Features (one per line)</label><textarea id="modal-pricing-features" rows="3">' + escapeHtml((card.features || []).join("\n")) + '</textarea></div>' +
        '<div class="form-group"><label>Button Text</label><input type="text" id="modal-pricing-buttonText" value="' + escapeHtml(card.buttonText || "Book Now") + '"></div>' +
        '<div class="form-group"><label>Button Link</label><input type="text" id="modal-pricing-buttonLink" value="' + escapeHtml(card.buttonLink || "contact.html") + '"></div>' +
        '<div class="form-group"><label><input type="checkbox" id="modal-pricing-featured"' + (card.featured ? " checked" : "") + '> Featured</label></div>' +
        '<div class="form-group"><label><input type="checkbox" id="modal-pricing-active"' + (card.active !== false ? " checked" : "") + '> Active</label></div>' +
      '</div>'
    );
  }

  function readPricingModal(index) {
    var base = typeof index === "number" && currentCards[index] ? currentCards[index] : {};
    return {
      key: String(document.getElementById("modal-pricing-key").value || base.key || "").trim(),
      title: String(document.getElementById("modal-pricing-title").value || "").trim(),
      price: Number(document.getElementById("modal-pricing-price").value),
      duration: String(document.getElementById("modal-pricing-duration").value || "").trim(),
      description: String(document.getElementById("modal-pricing-description").value || "").trim(),
      features: String(document.getElementById("modal-pricing-features").value || "").split("\n").map(function (f) { return f.trim(); }).filter(Boolean),
      buttonText: String(document.getElementById("modal-pricing-buttonText").value || "Book Now").trim(),
      buttonLink: String(document.getElementById("modal-pricing-buttonLink").value || "contact.html").trim(),
      featured: document.getElementById("modal-pricing-featured").checked,
      active: document.getElementById("modal-pricing-active").checked,
      sortOrder: base.sortOrder || currentCards.length + 1
    };
  }

  function openPricingModal(index) {
    var card = typeof index === "number" ? currentCards[index] : null;
    var isNew = typeof index !== "number";
    openModal(isNew ? "Add Pricing Plan" : "Edit Pricing Plan", pricingModalHtml(card, isNew), function () {
      var updated = readPricingModal(index);
      if (!updated.key || !updated.title) {
        showToast("Plan key and title are required.", true);
        return;
      }
      setLoading(adminModalSave, true, "Saving…");
      var nextCards = currentCards.slice();
      if (isNew) nextCards.push(updated);
      else nextCards[index] = updated;
      savePricingCards(nextCards).then(function () {
        closeModal();
      }).finally(function () {
        setLoading(adminModalSave, false);
      });
    });
  }

  function confirmDeletePricing(index) {
    var card = currentCards[index];
    if (!card) return;
    openConfirm("Delete Pricing Plan", 'Delete "' + card.title + '"? This cannot be undone.', function () {
      var nextCards = currentCards.slice();
      nextCards.splice(index, 1);
      savePricingCards(nextCards);
    });
  }

  function savePricingCards(cards) {
    return fetch("/api/pricing", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Key": adminKey },
      body: JSON.stringify({ cards: cards })
    })
      .then(function (res) {
        return res.text().then(function (text) {
          var data;
          try { data = JSON.parse(text); } catch (err) { throw new Error("Invalid server response"); }
          if (!res.ok || !data.success) throw new Error(data.error || "Save failed");
          return data;
        });
      })
      .then(function () {
        return verifyPersistedCards(cards);
      })
      .then(function (verified) {
        if (!verified) throw new Error("Save could not be verified on live sheet.");
        loadPricingIntoDashboard(verified);
        showToast("Pricing plans saved successfully.");
        return verified;
      })
      .catch(function (err) {
        showToast(err.message || "Could not save pricing plans.", true);
        throw err;
      });
  }

  function loadPricingIntoDashboard(data) {
    if (!data || !Array.isArray(data.cards) || !data.cards.length) {
      throw new Error("Invalid pricing data — no cards returned");
    }
    currentCards = data.cards.slice();
    renderStats(currentCards);
    renderPricingTable();
    updateLastUpdated(data);
  }

  function fetchPricing() {
    if (lastUpdatedEl) lastUpdatedEl.classList.add("admin-meta--loading");
    if (window.KDCaptainPricing && window.KDCaptainPricing.fetchPricing) {
      return window.KDCaptainPricing.fetchPricing();
    }
    return fetch("/api/pricing?t=" + Date.now()).then(function (r) { return r.json(); });
  }

  function verifyPersistedCards(expected) {
    return fetchPricing().then(function (fresh) {
      if (fresh.source === "default" || fresh.warning) throw new Error("Could not verify save on live sheet");
      if (window.KDCaptainPricing && window.KDCaptainPricing.pricingMatches) {
        if (!window.KDCaptainPricing.pricingMatches(expected, fresh.cards)) {
          throw new Error("Saved card prices do not match live sheet");
        }
      }
      return fresh;
    });
  }

  /* ── Settings ── */

  function getDefaultSettings() {
    if (window.KDCaptainSettings && window.KDCaptainSettings.getDefaults) {
      return window.KDCaptainSettings.getDefaults();
    }
    return {};
  }

  function fetchSettings() {
    return fetch("/api/settings?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        currentSettings = Object.assign({}, getDefaultSettings(), data.settings || {});
        return currentSettings;
      });
  }

  function populateSettingsForm(settings) {
    var merged = normalizeSettingsForForm(settings);
    document.querySelectorAll("#admin-settings-form [data-setting]").forEach(function (el) {
      var key = el.getAttribute("data-setting");
      if (!key || merged[key] === undefined) return;
      el.value = merged[key];
    });
    populateThemeForm(merged);
  }

  function collectAllSettingsFromForms() {
    var settings = Object.assign({}, getDefaultSettings(), currentSettings);
    document.querySelectorAll("#admin-settings-form [data-setting]").forEach(function (el) {
      var key = el.getAttribute("data-setting");
      if (key) settings[key] = el.value;
    });
    if (settings.facebook) settings.socialFacebook = settings.facebook;
    if (settings.instagram) settings.socialInstagram = settings.instagram;
    if (settings.youtube) settings.socialYoutube = settings.youtube;
    if (settings.footerText) settings.footerCopyright = settings.footerText;
    ["phone1", "phone2", "phone3"].forEach(function (key) {
      var displayKey = key + "Display";
      if (settings[key] && !settings[displayKey]) {
        settings[displayKey] = formatPhoneDisplay(settings[key]);
      }
    });
    return settings;
  }

  function saveSettings(settings, btn) {
    setLoading(btn, true, "Saving…");
    return fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Key": adminKey },
      body: JSON.stringify({ settings: settings })
    })
      .then(function (res) {
        return res.text().then(function (text) {
          var data;
          try { data = JSON.parse(text); } catch (e) { throw new Error("Invalid server response"); }
          if (!res.ok || data.error) throw new Error(data.error || "Save failed");
          return data;
        });
      })
      .then(function (data) {
        currentSettings = Object.assign({}, settings, data.settings || {});
        populateSettingsForm(currentSettings);
        if (window.KDCaptainSettings) {
          var normalized = window.KDCaptainSettings.normalizeSettings(currentSettings);
          window.KDCaptainSettings.applySettings({ settings: normalized });
          if (window.KDCaptainSettings.persistSettings) {
            window.KDCaptainSettings.persistSettings({ settings: normalized, source: "admin" });
          }
        }
        showToast("Website settings saved to Google Sheets.");
        return data;
      })
      .finally(function () {
        setLoading(btn, false);
      });
  }

  /* ── Enquiries ── */

  function updateEnquiriesMeta(total) {
    if (!enquiriesMeta) return;
    var span = enquiriesMeta.querySelector("span:last-child");
    if (span) span.textContent = "Total: " + total;
  }

  function renderEnquiriesTable(items) {
    if (!enquiriesBody) return;
    if (!items.length) {
      enquiriesBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">No enquiries found.</td></tr>';
      return;
    }

    enquiriesBody.innerHTML = items.map(function (item) {
      var statusOptions = ENQUIRY_STATUSES.map(function (status) {
        var selected = item.status === status ? " selected" : "";
        return '<option value="' + status + '"' + selected + ">" + status + "</option>";
      }).join("");

      return (
        "<tr>" +
          "<td><code>" + escapeHtml(item.id) + "</code></td>" +
          "<td>" + escapeHtml(item.name) + "</td>" +
          "<td>" + escapeHtml(item.phone) + "</td>" +
          "<td><a href=\"mailto:" + escapeHtml(item.email) + "\">" + escapeHtml(item.email) + "</a></td>" +
          "<td>" + escapeHtml(item.subject) + "</td>" +
          "<td class=\"admin-table__message\" title=\"" + escapeHtml(item.message) + "\">" + escapeHtml(item.message) + "</td>" +
          "<td>" + formatTimestamp(item.createdAt) + "</td>" +
          "<td><select class=\"admin-status-select\" data-enquiry-id=\"" + escapeHtml(item.id) + "\">" + statusOptions + "</select></td>" +
        "</tr>"
      );
    }).join("");

    enquiriesBody.querySelectorAll(".admin-status-select").forEach(function (select) {
      select.addEventListener("change", function () {
        updateEnquiryStatus(select.getAttribute("data-enquiry-id"), select.value, select);
      });
    });
  }

  function updatePagination() {
    var totalPages = Math.max(1, Math.ceil(enquiriesTotal / enquiriesLimit));
    if (enqPageInfo) enqPageInfo.textContent = "Page " + enquiriesPage + " of " + totalPages;
    if (enqPrevBtn) enqPrevBtn.disabled = enquiriesPage <= 1;
    if (enqNextBtn) enqNextBtn.disabled = enquiriesPage >= totalPages;
  }

  function loadEnquiries() {
    if (!enquiriesBody) return;
    enquiriesBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">Loading enquiries…</td></tr>';

    var params = new URLSearchParams({
      page: String(enquiriesPage),
      limit: String(enquiriesLimit),
      search: enqSearch ? enqSearch.value.trim() : "",
      status: enqStatus ? enqStatus.value : "",
      dateFrom: enqDateFrom ? enqDateFrom.value : "",
      t: String(Date.now())
    });

    fetch("/api/enquiries?" + params.toString(), { headers: { "X-Admin-Key": adminKey } })
      .then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok) throw new Error(data.error || "Could not load enquiries");
          return data;
        });
      })
      .then(function (data) {
        enquiriesTotal = data.total || 0;
        renderEnquiriesTable(data.items || []);
        updateEnquiriesMeta(enquiriesTotal);
        updatePagination();
      })
      .catch(function (err) {
        enquiriesBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">' + escapeHtml(err.message) + "</td></tr>";
        showToast(err.message || "Could not load enquiries.", true);
      });
  }

  function updateEnquiryStatus(id, status, selectEl) {
    if (selectEl) selectEl.disabled = true;
    fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Key": adminKey },
      body: JSON.stringify({ id: id, status: status })
    })
      .then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok || data.error) throw new Error(data.error || "Update failed");
          return data;
        });
      })
      .then(function () {
        showToast("Enquiry " + id + " marked as " + status + ".");
      })
      .catch(function (err) {
        showToast(err.message || "Could not update status.", true);
        loadEnquiries();
      })
      .finally(function () {
        if (selectEl) selectEl.disabled = false;
      });
  }

  /* ── Theme ── */

  function getSelectedThemeId() {
    var checked = document.querySelector('#admin-theme-form input[name="activeTheme"]:checked');
    return checked ? checked.value : "theme1";
  }

  function updateThemePreview(themeId) {
    if (!themePreview || !window.KDCaptainThemes) return;
    var preset = window.KDCaptainThemes.getThemePreset(themeId);
    themePreview.style.setProperty("--preview-header", preset.headerColor);
    themePreview.style.setProperty("--preview-primary", preset.primaryColor);
    themePreview.style.setProperty("--preview-card", preset.cardBackground);
    themePreview.style.setProperty("--preview-button", preset.buttonColor);
    themePreview.style.setProperty("--preview-footer", preset.footerColor);
  }

  function populateThemeForm(settings) {
    settings = settings || currentSettings;
    var themeId = window.KDCaptainThemes && window.KDCaptainThemes.detectThemeId
      ? window.KDCaptainThemes.detectThemeId(settings)
      : (settings.activeTheme || "theme1");
    document.querySelectorAll('#admin-theme-form input[name="activeTheme"]').forEach(function (radio) {
      radio.checked = radio.value === themeId;
    });
    updateThemePreview(themeId);
  }

  function saveThemeSelection(btn) {
    var themeId = getSelectedThemeId();
    var preset = window.KDCaptainThemes ? window.KDCaptainThemes.getThemePreset(themeId) : {};
    var settings = Object.assign({}, collectAllSettingsFromForms(), preset, { activeTheme: themeId });
    return saveSettings(settings, btn);
  }

  /* ── Bookings ── */

  function updateBookingsMeta(total) {
    if (!bookingsMeta) return;
    var span = bookingsMeta.querySelector("span:last-child");
    if (span) span.textContent = "Total: " + total;
  }

  function renderBookingsTable(items) {
    if (!bookingsBody) return;
    if (!items.length) {
      bookingsBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">No bookings found.</td></tr>';
      return;
    }

    bookingsBody.innerHTML = items.map(function (item) {
      var statusOptions = BOOKING_STATUSES.map(function (status) {
        var selected = item.status === status ? " selected" : "";
        return '<option value="' + status + '"' + selected + ">" + status + "</option>";
      }).join("");

      return (
        "<tr>" +
          "<td><code>" + escapeHtml(item.id) + "</code></td>" +
          "<td>" + escapeHtml(item.name) + "</td>" +
          "<td>" + escapeHtml(item.phone) + "</td>" +
          "<td>" + escapeHtml(item.area) + "</td>" +
          "<td>" + escapeHtml(item.pickupDate) + "</td>" +
          "<td>" + escapeHtml(item.returnDate) + "</td>" +
          "<td>" + formatTimestamp(item.createdAt) + "</td>" +
          '<td><select class="admin-status-select" data-booking-id="' + escapeHtml(item.id) + '">' + statusOptions + "</select></td>" +
        "</tr>"
      );
    }).join("");

    bookingsBody.querySelectorAll(".admin-status-select").forEach(function (select) {
      select.addEventListener("change", function () {
        updateBookingStatus(select.getAttribute("data-booking-id"), select.value, select);
      });
    });
  }

  function updateBookingsPagination() {
    var totalPages = Math.max(1, Math.ceil(bookingsTotal / bookingsLimit));
    if (bkgPageInfo) bkgPageInfo.textContent = "Page " + bookingsPage + " of " + totalPages;
    if (bkgPrevBtn) bkgPrevBtn.disabled = bookingsPage <= 1;
    if (bkgNextBtn) bkgNextBtn.disabled = bookingsPage >= totalPages;
  }

  function loadBookings() {
    if (!bookingsBody) return;
    bookingsBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">Loading bookings…</td></tr>';

    var params = new URLSearchParams({
      page: String(bookingsPage),
      limit: String(bookingsLimit),
      search: bkgSearch ? bkgSearch.value.trim() : "",
      status: bkgStatus ? bkgStatus.value : "",
      dateFrom: bkgDateFrom ? bkgDateFrom.value : "",
      t: String(Date.now())
    });

    fetch("/api/bookings?" + params.toString(), { headers: { "X-Admin-Key": adminKey } })
      .then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok) throw new Error(data.error || "Could not load bookings");
          return data;
        });
      })
      .then(function (data) {
        bookingsTotal = data.total || 0;
        renderBookingsTable(data.items || []);
        updateBookingsMeta(bookingsTotal);
        updateBookingsPagination();
      })
      .catch(function (err) {
        bookingsBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">' + escapeHtml(err.message) + "</td></tr>";
        showToast(err.message || "Could not load bookings.", true);
      });
  }

  function updateBookingStatus(id, status, selectEl) {
    if (selectEl) selectEl.disabled = true;
    fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Key": adminKey },
      body: JSON.stringify({ action: "updateBooking", id: id, status: status })
    })
      .then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok || data.error) throw new Error(data.error || "Update failed");
          return data;
        });
      })
      .then(function () {
        showToast("Booking " + id + " marked as " + status + ".");
      })
      .catch(function (err) {
        showToast(err.message || "Could not update status.", true);
        loadBookings();
      })
      .finally(function () {
        if (selectEl) selectEl.disabled = false;
      });
  }

  /* ── Fleet ── */

  function getFilteredFleet() {
    var query = fleetSearch ? fleetSearch.value.trim().toLowerCase() : "";
    if (!query) return currentFleet.slice();
    return currentFleet.filter(function (item) {
      return [item.id, item.name, item.category, item.badge, item.description].join(" ").toLowerCase().indexOf(query) !== -1;
    });
  }

  function updateFleetPagination(total) {
    var totalPages = Math.max(1, Math.ceil(total / fleetLimit));
    if (fleetPage > totalPages) fleetPage = totalPages;
    if (fleetPageInfo) fleetPageInfo.textContent = "Page " + fleetPage + " of " + totalPages;
    if (fleetPrevBtn) fleetPrevBtn.disabled = fleetPage <= 1;
    if (fleetNextBtn) fleetNextBtn.disabled = fleetPage >= totalPages;
  }

  function renderFleetTable() {
    if (!fleetBody) return;
    var filtered = getFilteredFleet();
    var totalPages = Math.max(1, Math.ceil(filtered.length / fleetLimit));
    if (fleetPage > totalPages) fleetPage = totalPages;
    var start = (fleetPage - 1) * fleetLimit;
    var pageItems = filtered.slice(start, start + fleetLimit);

    if (!filtered.length) {
      fleetBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">No fleet vehicles found.</td></tr>';
      updateFleetPagination(0);
      return;
    }

    fleetBody.innerHTML = pageItems.map(function (item) {
      var index = currentFleet.indexOf(item);
      return (
        "<tr>" +
          "<td><code>" + escapeHtml(item.id) + "</code></td>" +
          "<td>" + escapeHtml(item.name) + "</td>" +
          "<td>" + escapeHtml(item.category) + "</td>" +
          "<td>₹" + formatINR(item.dailyPrice) + "</td>" +
          "<td>₹" + formatINR(item.weeklyPrice) + "</td>" +
          "<td>₹" + formatINR(item.monthlyPrice) + "</td>" +
          "<td>" + (item.active !== false ? '<span class="admin-badge admin-badge--success">Active</span>' : '<span class="admin-badge">Inactive</span>') + "</td>" +
          '<td class="admin-table__actions">' +
            '<button type="button" class="btn btn--outline btn--xs admin-edit-fleet" data-index="' + index + '">Edit</button>' +
            '<button type="button" class="btn btn--outline btn--xs admin-delete-fleet" data-index="' + index + '">Delete</button>' +
          "</td>" +
        "</tr>"
      );
    }).join("");

    fleetBody.querySelectorAll(".admin-edit-fleet").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openFleetModal(Number(btn.getAttribute("data-index")));
      });
    });
    fleetBody.querySelectorAll(".admin-delete-fleet").forEach(function (btn) {
      btn.addEventListener("click", function () {
        confirmDeleteFleet(Number(btn.getAttribute("data-index")));
      });
    });
    updateFleetPagination(filtered.length);
  }

  function parseSpecsInput(text) {
    return String(text || "").split("\n").map(function (line) {
      var parts = line.split(":");
      if (parts.length < 2) return null;
      return { label: parts.shift().trim(), value: parts.join(":").trim() };
    }).filter(function (spec) { return spec && spec.label && spec.value; });
  }

  function fleetModalHtml(item, isNew) {
    item = item || {};
    var specsText = Array.isArray(item.specs)
      ? item.specs.map(function (spec) { return spec.label + ": " + spec.value; }).join("\n")
      : String(item.specs || "");
    return (
      '<div class="admin-form-grid">' +
        '<div class="form-group"><label>Vehicle ID</label><input type="text" id="modal-fleet-id" value="' + escapeHtml(item.id || "") + '" required></div>' +
        '<div class="form-group"><label>Vehicle Name</label><input type="text" id="modal-fleet-name" value="' + escapeHtml(item.name || "") + '" required></div>' +
        '<div class="form-group"><label>Category</label><select id="modal-fleet-category"><option value="electric"' + (item.category === "electric" ? " selected" : "") + '>Electric</option><option value="petrol"' + (item.category === "petrol" ? " selected" : "") + '>Petrol</option></select></div>' +
        '<div class="form-group"><label>Badge</label><input type="text" id="modal-fleet-badge" value="' + escapeHtml(item.badge || "") + '"></div>' +
        '<div class="form-group admin-form-grid__full"><label>Image URL</label><input type="text" id="modal-fleet-imageUrl" value="' + escapeHtml(item.imageUrl || "") + '"></div>' +
        '<div class="form-group"><label>Daily Price</label><input type="number" id="modal-fleet-dailyPrice" min="0" step="1" value="' + Number(item.dailyPrice || 0) + '"></div>' +
        '<div class="form-group"><label>Weekly Price</label><input type="number" id="modal-fleet-weeklyPrice" min="0" step="1" value="' + Number(item.weeklyPrice || 0) + '"></div>' +
        '<div class="form-group"><label>Monthly Price</label><input type="number" id="modal-fleet-monthlyPrice" min="0" step="1" value="' + Number(item.monthlyPrice || 0) + '"></div>' +
        '<div class="form-group"><label>Hourly Price</label><input type="number" id="modal-fleet-hourlyPrice" min="0" step="1" value="' + Number(item.hourlyPrice || 0) + '"></div>' +
        '<div class="form-group admin-form-grid__full"><label>Description</label><textarea id="modal-fleet-description" rows="2">' + escapeHtml(item.description || "") + '</textarea></div>' +
        '<div class="form-group admin-form-grid__full"><label>Specs (label: value, one per line)</label><textarea id="modal-fleet-specs" rows="3">' + escapeHtml(specsText) + '</textarea></div>' +
        '<div class="form-group"><label><input type="checkbox" id="modal-fleet-active"' + (item.active !== false ? " checked" : "") + '> Enabled</label></div>' +
        '<div class="form-group"><label><input type="checkbox" id="modal-fleet-featured"' + (item.featured ? " checked" : "") + '> Featured</label></div>' +
        '<div class="form-group"><label>Sort Order</label><input type="number" id="modal-fleet-sortOrder" min="1" step="1" value="' + Number(item.sortOrder || 1) + '"></div>' +
      '</div>'
    );
  }

  function readFleetModal(index) {
    var base = typeof index === "number" && currentFleet[index] ? currentFleet[index] : {};
    return {
      id: String(document.getElementById("modal-fleet-id").value || base.id || "").trim(),
      name: String(document.getElementById("modal-fleet-name").value || "").trim(),
      category: String(document.getElementById("modal-fleet-category").value || "electric").trim(),
      badge: String(document.getElementById("modal-fleet-badge").value || "").trim(),
      imageUrl: String(document.getElementById("modal-fleet-imageUrl").value || "").trim() || "assets/images/scooter-classic.svg",
      dailyPrice: Number(document.getElementById("modal-fleet-dailyPrice").value) || 0,
      weeklyPrice: Number(document.getElementById("modal-fleet-weeklyPrice").value) || 0,
      monthlyPrice: Number(document.getElementById("modal-fleet-monthlyPrice").value) || 0,
      hourlyPrice: Number(document.getElementById("modal-fleet-hourlyPrice").value) || 0,
      specs: parseSpecsInput(document.getElementById("modal-fleet-specs").value),
      description: String(document.getElementById("modal-fleet-description").value || "").trim(),
      active: document.getElementById("modal-fleet-active").checked,
      featured: document.getElementById("modal-fleet-featured").checked,
      sortOrder: Number(document.getElementById("modal-fleet-sortOrder").value) || base.sortOrder || currentFleet.length + 1
    };
  }

  function openFleetModal(index) {
    var item = typeof index === "number" ? currentFleet[index] : null;
    var isNew = typeof index !== "number";
    openModal(isNew ? "Add Fleet Vehicle" : "Edit Fleet Vehicle", fleetModalHtml(item, isNew), function () {
      var updated = readFleetModal(index);
      if (!updated.id || !updated.name) {
        showToast("Vehicle ID and name are required.", true);
        return;
      }
      setLoading(adminModalSave, true, "Saving…");
      var nextItems = currentFleet.slice();
      if (isNew) nextItems.push(updated);
      else nextItems[index] = updated;
      saveFleet(nextItems).then(function () {
        closeModal();
      }).finally(function () {
        setLoading(adminModalSave, false);
      });
    });
  }

  function confirmDeleteFleet(index) {
    var item = currentFleet[index];
    if (!item) return;
    openConfirm("Delete Fleet Vehicle", 'Delete "' + item.name + '"? This cannot be undone.', function () {
      var nextItems = currentFleet.slice();
      nextItems.splice(index, 1);
      saveFleet(nextItems);
    });
  }

  function loadFleetAdmin() {
    if (!fleetBody) return;
    fleetBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">Loading fleet…</td></tr>';
    fetch("/api/fleet?t=" + Date.now(), {
      cache: "no-store",
      headers: { "X-Admin-Key": adminKey }
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error && !(data.items && data.items.length)) throw new Error(data.error);
        currentFleet = (data.items || []).slice();
        renderFleetTable();
      })
      .catch(function (err) {
        fleetBody.innerHTML = '<tr><td colspan="8" class="admin-table__empty">' + escapeHtml(err.message) + "</td></tr>";
        showToast(err.message || "Could not load fleet.", true);
      });
  }

  function saveFleet(items) {
    return fetch("/api/fleet", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Key": adminKey },
      body: JSON.stringify({ items: items })
    })
      .then(function (res) {
        return res.text().then(function (text) {
          var data;
          try { data = JSON.parse(text); } catch (e) { throw new Error("Invalid server response"); }
          if (!res.ok || data.error) throw new Error(data.error || "Save failed");
          return data;
        });
      })
      .then(function (data) {
        currentFleet = (data.items || items).slice();
        renderFleetTable();
        showToast("Fleet saved to Google Sheets.");
        return data;
      })
      .catch(function (err) {
        showToast(err.message || "Could not save fleet.", true);
        throw err;
      });
  }

  /* ── Auth bootstrap ── */

  function attemptLogin(key, btn) {
    showLoginError("");
    setLoading(btn, true, "Unlocking…");
    return verifyAdminKey(key)
      .then(function () {
        adminKey = key;
        saveSession(key);
        return Promise.all([fetchPricing(), fetchSettings()]);
      })
      .then(function (results) {
        unlockDashboard(results[0], results[1]);
      })
      .catch(function (err) {
        if (err.message === "INVALID_PASSWORD") {
          showLoginError("Invalid username or password. Please check your credentials and try again.");
          showToast("Invalid username or password.", true);
        } else {
          showLoginError(err.message || "Could not load dashboard. Please try again.");
          showToast(err.message || "Could not load dashboard.", true);
        }
        logAdmin("login error", err);
      })
      .finally(function () {
        setLoading(btn, false);
      });
  }

  function restoreSession(key) {
    adminKey = key;
    if (passwordInput) passwordInput.value = key;
    if (loginScreen) loginScreen.hidden = true;
    if (dashboard) dashboard.hidden = false;
    return verifyAdminKey(key)
      .then(function () {
        return Promise.all([fetchPricing(), fetchSettings()]);
      })
      .then(function (results) {
        unlockDashboard(results[0], results[1]);
      })
      .catch(function (err) {
        if (err.message === "INVALID_PASSWORD") clearSession();
        else {
          if (loginScreen) loginScreen.hidden = false;
          if (dashboard) dashboard.hidden = true;
          showToast("Could not restore session. Please log in again.", true);
          clearSession();
        }
      });
  }

  /* ── Event bindings ── */

  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      attemptLogin(passwordInput ? passwordInput.value : "", loginBtn);
    });
  }

  if (passwordToggle && passwordInput) {
    passwordToggle.addEventListener("click", function () {
      var isPassword = passwordInput.type === "password";
      passwordInput.type = isPassword ? "text" : "password";
      passwordToggle.textContent = isPassword ? "Hide" : "Show";
      passwordToggle.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      setLoading(refreshBtn, true, "Refreshing…");
      fetchPricing()
        .then(function (data) {
          loadPricingIntoDashboard(data);
          showToast(data.source === "default" ? "Using fallback cards." : "Refreshed from Google Sheets.", data.source === "default");
        })
        .catch(function () {
          showToast("Could not refresh.", true);
        })
        .finally(function () {
          setLoading(refreshBtn, false);
        });
    });
  }

  if (pricingSearch) {
    pricingSearch.addEventListener("input", function () {
      pricingPage = 1;
      renderPricingTable();
    });
  }
  if (pricingPrevBtn) {
    pricingPrevBtn.addEventListener("click", function () {
      if (pricingPage > 1) {
        pricingPage -= 1;
        renderPricingTable();
      }
    });
  }
  if (pricingNextBtn) {
    pricingNextBtn.addEventListener("click", function () {
      var filtered = getFilteredPricingCards();
      var totalPages = Math.ceil(filtered.length / pricingLimit);
      if (pricingPage < totalPages) {
        pricingPage += 1;
        renderPricingTable();
      }
    });
  }
  if (pricingAddBtn) {
    pricingAddBtn.addEventListener("click", function () {
      openPricingModal();
    });
  }

  if (settingsForm) {
    settingsForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var settings = collectAllSettingsFromForms();
      saveSettings(settings, settingsSaveBtn).catch(function (err) {
        showToast(err.message || "Could not save settings.", true);
      });
    });
  }

  if (settingsRefreshBtn) {
    settingsRefreshBtn.addEventListener("click", function () {
      setLoading(settingsRefreshBtn, true, "Reloading…");
      fetchSettings()
        .then(function (settings) {
          populateSettingsForm(settings);
          applyAdminBranding(normalizeSettingsForForm(settings));
          showToast("Settings reloaded from Google Sheets.");
        })
        .catch(function () {
          showToast("Could not reload settings.", true);
        })
        .finally(function () {
          setLoading(settingsRefreshBtn, false);
        });
    });
  }

  if (enqFilterBtn) enqFilterBtn.addEventListener("click", function () { enquiriesPage = 1; loadEnquiries(); });
  if (enqRefreshBtn) enqRefreshBtn.addEventListener("click", loadEnquiries);
  if (enqSearch) enqSearch.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); enquiriesPage = 1; loadEnquiries(); } });
  if (enqPrevBtn) enqPrevBtn.addEventListener("click", function () { if (enquiriesPage > 1) { enquiriesPage -= 1; loadEnquiries(); } });
  if (enqNextBtn) enqNextBtn.addEventListener("click", function () {
    var totalPages = Math.ceil(enquiriesTotal / enquiriesLimit);
    if (enquiriesPage < totalPages) { enquiriesPage += 1; loadEnquiries(); }
  });

  if (bkgFilterBtn) bkgFilterBtn.addEventListener("click", function () { bookingsPage = 1; loadBookings(); });
  if (bkgRefreshBtn) bkgRefreshBtn.addEventListener("click", loadBookings);
  if (bkgSearch) bkgSearch.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); bookingsPage = 1; loadBookings(); } });
  if (bkgPrevBtn) bkgPrevBtn.addEventListener("click", function () { if (bookingsPage > 1) { bookingsPage -= 1; loadBookings(); } });
  if (bkgNextBtn) bkgNextBtn.addEventListener("click", function () {
    var totalPages = Math.ceil(bookingsTotal / bookingsLimit);
    if (bookingsPage < totalPages) { bookingsPage += 1; loadBookings(); }
  });

  if (fleetRefreshBtn) fleetRefreshBtn.addEventListener("click", loadFleetAdmin);
  if (fleetSearch) {
    fleetSearch.addEventListener("input", function () {
      fleetPage = 1;
      renderFleetTable();
    });
  }
  if (fleetPrevBtn) {
    fleetPrevBtn.addEventListener("click", function () {
      if (fleetPage > 1) {
        fleetPage -= 1;
        renderFleetTable();
      }
    });
  }
  if (fleetNextBtn) {
    fleetNextBtn.addEventListener("click", function () {
      var filtered = getFilteredFleet();
      var totalPages = Math.ceil(filtered.length / fleetLimit);
      if (fleetPage < totalPages) {
        fleetPage += 1;
        renderFleetTable();
      }
    });
  }
  if (fleetAddBtn) {
    fleetAddBtn.addEventListener("click", function () {
      openFleetModal();
    });
  }

  if (themeForm) {
    themeForm.addEventListener("submit", function (e) {
      e.preventDefault();
      saveThemeSelection(themeSaveBtn).catch(function (err) {
        showToast(err.message || "Could not save theme.", true);
      });
    });
    themeForm.querySelectorAll('input[name="activeTheme"]').forEach(function (radio) {
      radio.addEventListener("change", function () {
        updateThemePreview(radio.value);
      });
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      clearSession();
      showToast("Logged out securely.");
    });
  }

  var savedKey = loadSession();
  if (savedKey) restoreSession(savedKey);
})();
