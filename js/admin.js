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

  var adminKey = "";
  var SESSION_KEY = "kdcaptain_admin_session";
  var SESSION_TTL_MS = 8 * 60 * 60 * 1000;
  var currentCards = [];
  var currentSettings = {};
  var enquiriesPage = 1;
  var enquiriesLimit = 15;
  var enquiriesTotal = 0;
  var activeSection = "pricing";

  var ENQUIRY_STATUSES = ["New", "Contacted", "Closed"];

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
          window.KDCaptainSettings.applySettings({ settings: currentSettings });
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

    fetch("/api/enquiries?" + params.toString(), {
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
