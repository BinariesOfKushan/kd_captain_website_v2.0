(function () {
  "use strict";

  var loginScreen = document.getElementById("admin-login-screen");
  var dashboard = document.getElementById("admin-dashboard");
  var loginForm = document.getElementById("admin-login");
  var loginBtn = document.getElementById("admin-login-btn");
  var pricingForm = document.getElementById("admin-pricing");
  var cardsContainer = document.getElementById("admin-cards-container");
  var saveBtn = document.getElementById("admin-save-btn");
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
  var fleetForm = document.getElementById("admin-fleet-form");
  var fleetContainer = document.getElementById("admin-fleet-container");
  var fleetSaveBtn = document.getElementById("admin-fleet-save-btn");
  var fleetRefreshBtn = document.getElementById("admin-fleet-refresh-btn");
  var fleetAddBtn = document.getElementById("admin-fleet-add-btn");
  var themeForm = document.getElementById("admin-theme-form");
  var themeSaveBtn = document.getElementById("admin-theme-save-btn");
  var themePreview = document.getElementById("admin-theme-preview");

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
  var activeSection = "pricing";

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

  function saveSession(key) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ key: key, at: Date.now() }));
  }

  function loadSession() {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data.key || Date.now() - data.at > SESSION_TTL_MS) {
        sessionStorage.removeItem(SESSION_KEY);
        return null;
      }
      return data.key;
    } catch (e) {
      return null;
    }
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
    adminKey = "";
    if (loginScreen) loginScreen.hidden = false;
    if (dashboard) dashboard.hidden = true;
    if (loginForm) loginForm.reset();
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
    if (loginScreen) loginScreen.hidden = true;
    if (dashboard) dashboard.hidden = false;
    showSection("pricing");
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
  }

  document.querySelectorAll(".admin-sidebar__link[data-section]").forEach(function (link) {
    link.addEventListener("click", function () {
      showSection(link.getAttribute("data-section"));
    });
  });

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

  function renderCardEditors(cards) {
    if (!cardsContainer) return;
    cardsContainer.innerHTML = cards.map(function (card, index) {
      return (
        '<fieldset class="admin-card-editor" data-card-index="' + index + '">' +
          '<legend>' + escapeHtml(card.title) + ' <small>(' + escapeHtml(card.key) + ')</small></legend>' +
          '<div class="admin-form-grid">' +
            '<div class="form-group"><label>Title</label><input type="text" data-field="title" value="' + escapeHtml(card.title) + '" required></div>' +
            '<div class="form-group"><label>Price (INR)</label><input type="number" data-field="price" min="0" step="1" value="' + card.price + '" required></div>' +
            '<div class="form-group"><label>Duration</label><input type="text" data-field="duration" value="' + escapeHtml(card.duration) + '" required></div>' +
            '<div class="form-group"><label>Button Text</label><input type="text" data-field="buttonText" value="' + escapeHtml(card.buttonText || "Book Now") + '"></div>' +
            '<div class="form-group admin-form-grid__full"><label>Description</label><textarea data-field="description" rows="2" required>' + escapeHtml(card.description) + '</textarea></div>' +
            '<div class="form-group admin-form-grid__full"><label>Features (one per line)</label><textarea data-field="features" rows="3">' + escapeHtml((card.features || []).join("\n")) + '</textarea></div>' +
            '<div class="form-group"><label>Button Link</label><input type="text" data-field="buttonLink" value="' + escapeHtml(card.buttonLink || "contact.html") + '"></div>' +
            '<div class="form-group"><label><input type="checkbox" data-field="featured"' + (card.featured ? " checked" : "") + '> Featured card</label></div>' +
          '</div>' +
        '</fieldset>'
      );
    }).join("");
  }

  function collectCardsFromForm() {
    var editors = cardsContainer ? cardsContainer.querySelectorAll(".admin-card-editor") : [];
    return Array.prototype.map.call(editors, function (editor, index) {
      var base = currentCards[index] || {};
      function val(field) {
        var el = editor.querySelector('[data-field="' + field + '"]');
        if (!el) return base[field];
        if (el.type === "checkbox") return el.checked;
        return el.value;
      }
      return {
        key: base.key,
        title: String(val("title")).trim(),
        price: Number(val("price")),
        duration: String(val("duration")).trim(),
        description: String(val("description")).trim(),
        features: String(val("features")).split("\n").map(function (f) { return f.trim(); }).filter(Boolean),
        buttonText: String(val("buttonText")).trim() || "Book Now",
        buttonLink: String(val("buttonLink")).trim() || "contact.html",
        featured: !!val("featured"),
        active: true,
        sortOrder: index + 1
      };
    });
  }

  function loadPricingIntoDashboard(data) {
    if (!data || !Array.isArray(data.cards) || !data.cards.length) {
      throw new Error("Invalid pricing data — no cards returned");
    }
    currentCards = data.cards.slice();
    renderStats(currentCards);
    renderCardEditors(currentCards);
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
      logAdmin("verification read", fresh);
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
          window.KDCaptainSettings.clearCache();
          window.KDCaptainSettings.applySettings({ settings: window.KDCaptainSettings.normalizeSettings(currentSettings) });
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
    var section = enquiriesBody.closest(".admin-panel") || enquiriesBody.closest(".admin-table-wrap");

    var params = new URLSearchParams({
      page: String(enquiriesPage),
      limit: String(enquiriesLimit),
      search: enqSearch ? enqSearch.value.trim() : "",
      status: enqStatus ? enqStatus.value : "",
      dateFrom: enqDateFrom ? enqDateFrom.value : "",
      t: String(Date.now())
    });

    var loader = window.KDCaptainLoader;
    var request = fetch("/api/enquiries?" + params.toString(), {
      headers: { "X-Admin-Key": adminKey }
    })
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

    if (loader && loader.trackSection && section) loader.trackSection(section, request);
    else request;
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
    var themeId = settings.activeTheme || "theme1";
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
    var section = bookingsBody.closest(".admin-panel") || bookingsBody.closest(".admin-table-wrap");

    var params = new URLSearchParams({
      page: String(bookingsPage),
      limit: String(bookingsLimit),
      search: bkgSearch ? bkgSearch.value.trim() : "",
      status: bkgStatus ? bkgStatus.value : "",
      dateFrom: bkgDateFrom ? bkgDateFrom.value : "",
      t: String(Date.now())
    });

    var loader = window.KDCaptainLoader;
    var request = fetch("/api/bookings?" + params.toString(), {
      headers: { "X-Admin-Key": adminKey }
    })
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

    if (loader && loader.trackSection && section) loader.trackSection(section, request);
    else request;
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

  function renderFleetEditors(items) {
    if (!fleetContainer) return;
    if (!items.length) {
      fleetContainer.innerHTML = '<p class="admin-table__empty">No fleet cards yet. Add a vehicle to get started.</p>';
      return;
    }

    fleetContainer.innerHTML = items.map(function (item, index) {
      var specsText = Array.isArray(item.specs)
        ? item.specs.map(function (spec) { return spec.label + ": " + spec.value; }).join("\n")
        : String(item.specs || "");
      return (
        '<fieldset class="admin-card-editor" data-fleet-index="' + index + '">' +
          '<legend>' + escapeHtml(item.name || "Vehicle") + ' <small>(' + escapeHtml(item.id || "new") + ')</small></legend>' +
          '<div class="admin-form-grid">' +
            '<div class="form-group"><label>Vehicle ID</label><input type="text" data-field="id" value="' + escapeHtml(item.id) + '" required></div>' +
            '<div class="form-group"><label>Vehicle Name</label><input type="text" data-field="name" value="' + escapeHtml(item.name) + '" required></div>' +
            '<div class="form-group"><label>Category</label><select data-field="category"><option value="electric"' + (item.category === "electric" ? " selected" : "") + '>Electric</option><option value="petrol"' + (item.category === "petrol" ? " selected" : "") + '>Petrol</option></select></div>' +
            '<div class="form-group"><label>Badge</label><input type="text" data-field="badge" value="' + escapeHtml(item.badge || "") + '"></div>' +
            '<div class="form-group admin-form-grid__full"><label>Image URL</label><input type="text" data-field="imageUrl" value="' + escapeHtml(item.imageUrl || "") + '"></div>' +
            '<div class="form-group"><label>Daily Price</label><input type="number" data-field="dailyPrice" min="0" step="1" value="' + Number(item.dailyPrice || 0) + '"></div>' +
            '<div class="form-group"><label>Weekly Price</label><input type="number" data-field="weeklyPrice" min="0" step="1" value="' + Number(item.weeklyPrice || 0) + '"></div>' +
            '<div class="form-group"><label>Monthly Price</label><input type="number" data-field="monthlyPrice" min="0" step="1" value="' + Number(item.monthlyPrice || 0) + '"></div>' +
            '<div class="form-group"><label>Hourly Price</label><input type="number" data-field="hourlyPrice" min="0" step="1" value="' + Number(item.hourlyPrice || 0) + '"></div>' +
            '<div class="form-group admin-form-grid__full"><label>Description</label><textarea data-field="description" rows="2">' + escapeHtml(item.description || "") + '</textarea></div>' +
            '<div class="form-group admin-form-grid__full"><label>Specs (label: value, one per line)</label><textarea data-field="specs" rows="3">' + escapeHtml(specsText) + '</textarea></div>' +
            '<div class="form-group"><label><input type="checkbox" data-field="active"' + (item.active !== false ? " checked" : "") + '> Enabled</label></div>' +
            '<div class="form-group"><label><input type="checkbox" data-field="featured"' + (item.featured ? " checked" : "") + '> Featured</label></div>' +
            '<div class="form-group"><label>Sort Order</label><input type="number" data-field="sortOrder" min="1" step="1" value="' + Number(item.sortOrder || index + 1) + '"></div>' +
            '<div class="form-group admin-form-grid__full"><button type="button" class="btn btn--outline btn--sm admin-fleet-delete" data-fleet-index="' + index + '">Delete Vehicle</button></div>' +
          '</div>' +
        '</fieldset>'
      );
    }).join("");

    fleetContainer.querySelectorAll(".admin-fleet-delete").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = Number(btn.getAttribute("data-fleet-index"));
        currentFleet.splice(idx, 1);
        renderFleetEditors(currentFleet);
      });
    });
  }

  function parseSpecsInput(text) {
    return String(text || "").split("\n").map(function (line) {
      var parts = line.split(":");
      if (parts.length < 2) return null;
      return { label: parts.shift().trim(), value: parts.join(":").trim() };
    }).filter(function (spec) { return spec && spec.label && spec.value; });
  }

  function collectFleetFromForm() {
    var editors = fleetContainer ? fleetContainer.querySelectorAll(".admin-card-editor") : [];
    return Array.prototype.map.call(editors, function (editor, index) {
      function val(field) {
        var el = editor.querySelector('[data-field="' + field + '"]');
        if (!el) return "";
        if (el.type === "checkbox") return el.checked;
        return el.value;
      }
      return {
        id: String(val("id")).trim() || ("fleet-" + (index + 1)),
        name: String(val("name")).trim(),
        category: String(val("category")).trim() || "electric",
        badge: String(val("badge")).trim(),
        imageUrl: String(val("imageUrl")).trim() || "assets/images/scooter-classic.svg",
        dailyPrice: Number(val("dailyPrice")) || 0,
        weeklyPrice: Number(val("weeklyPrice")) || 0,
        monthlyPrice: Number(val("monthlyPrice")) || 0,
        hourlyPrice: Number(val("hourlyPrice")) || 0,
        specs: parseSpecsInput(val("specs")),
        description: String(val("description")).trim(),
        active: !!val("active"),
        featured: !!val("featured"),
        sortOrder: Number(val("sortOrder")) || index + 1
      };
    });
  }

  function loadFleetAdmin() {
    if (!fleetContainer) return;
    fleetContainer.innerHTML = '<p class="admin-table__empty">Loading fleet…</p>';
    var section = fleetContainer.closest(".admin-panel") || fleetContainer;
    var loader = window.KDCaptainLoader;
    var request = fetch("/api/fleet?t=" + Date.now(), {
      cache: "no-store",
      headers: { "X-Admin-Key": adminKey }
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error && !(data.items && data.items.length)) throw new Error(data.error);
        currentFleet = (data.items || []).slice();
        renderFleetEditors(currentFleet);
      })
      .catch(function (err) {
        fleetContainer.innerHTML = '<p class="admin-table__empty">' + escapeHtml(err.message) + "</p>";
        showToast(err.message || "Could not load fleet.", true);
      });

    if (loader && loader.trackSection) loader.trackSection(section, request);
    else request;
  }

  function saveFleet(items, btn) {
    setLoading(btn, true, "Saving…");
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
          if (data.success === false) throw new Error(data.error || "Save failed");
          return data;
        });
      })
      .then(function (data) {
        currentFleet = (data.items || items).slice();
        renderFleetEditors(currentFleet);
        showToast("Fleet saved to Google Sheets.");
        return data;
      })
      .finally(function () {
        setLoading(btn, false);
      });
  }

  /* ── Event bindings ── */

  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      adminKey = document.getElementById("admin-key").value;
      setLoading(loginBtn, true, "Unlocking…");

      Promise.all([fetchPricing(), fetchSettings()])
        .then(function (results) {
          return fetch("/api/enquiries?page=1&limit=1&t=" + Date.now(), {
            headers: { "X-Admin-Key": adminKey }
          })
            .then(function (r) {
              if (r.status === 401) throw new Error("Invalid admin password");
              return results;
            });
        })
        .then(function (results) {
          setLoading(loginBtn, false);
          saveSession(adminKey);
          unlockDashboard(results[0], results[1]);
        })
        .catch(function (err) {
          setLoading(loginBtn, false);
          showToast(err.message || "Could not load dashboard.", true);
          logAdmin("login error", err);
        });
    });
  }

  if (pricingForm) {
    pricingForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var cards = collectCardsFromForm();
      logAdmin("save requested", cards);
      setLoading(saveBtn, true, "Saving cards…");

      fetch("/api/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Key": adminKey },
        body: JSON.stringify({ cards: cards })
      })
        .then(function (res) {
          return res.text().then(function (text) {
            logAdmin("save API response", { status: res.status, body: text });
            var data;
            try { data = JSON.parse(text); } catch (err) {
              if (res.status === 404) throw new Error("Pricing API not found. Run `npm start` on http://localhost:3000");
              throw new Error("Invalid server response");
            }
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.data.success || !result.data.verified) {
            setLoading(saveBtn, false);
            showToast(result.data.error || "Save failed — cards not verified.", true);
            return null;
          }
          return verifyPersistedCards(cards);
        })
        .then(function (verified) {
          setLoading(saveBtn, false);
          if (!verified) return;
          loadPricingIntoDashboard(verified);
          if (window.KDCaptainPricing && window.KDCaptainPricing.applyPricing) {
            window.KDCaptainPricing.applyPricing(verified);
          }
          showToast("Pricing cards saved and verified on Google Sheet.");
        })
        .catch(function (err) {
          setLoading(saveBtn, false);
          logAdmin("save error", err);
          showToast(err.message || "Save failed.", true);
        });
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      setLoading(refreshBtn, true, "Refreshing…");
      fetchPricing()
        .then(function (data) {
          setLoading(refreshBtn, false);
          loadPricingIntoDashboard(data);
          showToast(data.source === "default" ? "Using fallback cards." : "Refreshed from Google Sheets.", data.source === "default");
        })
        .catch(function () {
          setLoading(refreshBtn, false);
          showToast("Could not refresh.", true);
        });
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

  if (enqFilterBtn) {
    enqFilterBtn.addEventListener("click", function () {
      enquiriesPage = 1;
      loadEnquiries();
    });
  }

  if (enqRefreshBtn) {
    enqRefreshBtn.addEventListener("click", function () {
      loadEnquiries();
    });
  }

  if (enqSearch) {
    enqSearch.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        enquiriesPage = 1;
        loadEnquiries();
      }
    });
  }

  if (enqPrevBtn) {
    enqPrevBtn.addEventListener("click", function () {
      if (enquiriesPage > 1) {
        enquiriesPage -= 1;
        loadEnquiries();
      }
    });
  }

  if (enqNextBtn) {
    enqNextBtn.addEventListener("click", function () {
      var totalPages = Math.ceil(enquiriesTotal / enquiriesLimit);
      if (enquiriesPage < totalPages) {
        enquiriesPage += 1;
        loadEnquiries();
      }
    });
  }

  if (bkgFilterBtn) {
    bkgFilterBtn.addEventListener("click", function () {
      bookingsPage = 1;
      loadBookings();
    });
  }

  if (bkgRefreshBtn) {
    bkgRefreshBtn.addEventListener("click", function () {
      loadBookings();
    });
  }

  if (bkgSearch) {
    bkgSearch.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        bookingsPage = 1;
        loadBookings();
      }
    });
  }

  if (bkgPrevBtn) {
    bkgPrevBtn.addEventListener("click", function () {
      if (bookingsPage > 1) {
        bookingsPage -= 1;
        loadBookings();
      }
    });
  }

  if (bkgNextBtn) {
    bkgNextBtn.addEventListener("click", function () {
      var totalPages = Math.ceil(bookingsTotal / bookingsLimit);
      if (bookingsPage < totalPages) {
        bookingsPage += 1;
        loadBookings();
      }
    });
  }

  if (fleetForm) {
    fleetForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var items = collectFleetFromForm();
      saveFleet(items, fleetSaveBtn).catch(function (err) {
        showToast(err.message || "Could not save fleet.", true);
      });
    });
  }

  if (fleetRefreshBtn) {
    fleetRefreshBtn.addEventListener("click", function () {
      loadFleetAdmin();
    });
  }

  if (fleetAddBtn) {
    fleetAddBtn.addEventListener("click", function () {
      currentFleet.push({
        id: "fleet-" + (currentFleet.length + 1),
        name: "New Vehicle",
        category: "electric",
        badge: "",
        imageUrl: "assets/images/scooter-classic.svg",
        dailyPrice: 299,
        weeklyPrice: 2500,
        monthlyPrice: 6500,
        hourlyPrice: 150,
        specs: [],
        description: "",
        active: true,
        featured: false,
        sortOrder: currentFleet.length + 1
      });
      renderFleetEditors(currentFleet);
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
  if (savedKey) {
    adminKey = savedKey;
    var keyInput = document.getElementById("admin-key");
    if (keyInput) keyInput.value = savedKey;
    Promise.all([fetchPricing(), fetchSettings()])
      .then(function (results) {
        return fetch("/api/enquiries?page=1&limit=1&t=" + Date.now(), {
          headers: { "X-Admin-Key": adminKey }
        }).then(function (r) {
          if (r.status === 401) throw new Error("Session expired");
          return results;
        });
      })
      .then(function (results) {
        unlockDashboard(results[0], results[1]);
      })
      .catch(function () {
        clearSession();
      });
  }
})();
