(function () {
  "use strict";

  var loginScreen = document.getElementById("admin-login-screen");
  var dashboard = document.getElementById("admin-dashboard");
  var loginForm = document.getElementById("admin-login");
  var loginBtn = document.getElementById("admin-login-btn");
  var pricingForm = document.getElementById("admin-pricing");
  var saveBtn = document.getElementById("admin-save-btn");
  var refreshBtn = document.getElementById("admin-refresh-btn");
  var toastContainer = document.getElementById("admin-toast");
  var lastUpdatedEl = document.getElementById("admin-last-updated");
  var sourceEl = document.getElementById("admin-pricing-source");
  var warningEl = document.getElementById("admin-sheet-warning");
  var adminKey = "";

  var STAT_IDS = {
    monthly: "stat-monthly",
    weekly: "stat-weekly",
    daily: "stat-daily",
    shortRide: "stat-shortRide"
  };

  function logAdmin(event, detail) {
    if (typeof console !== "undefined" && console.log) {
      console.log("[KDRiderAdmin]", event, detail !== undefined ? detail : "");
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

  function isLiveSheetSource(data) {
    return data &&
      (data.source === "google-sheets-live" ||
        data.source === "google-sheets" ||
        data.source === "google-sheets-csv");
  }

  function showSheetWarning(data) {
    if (!warningEl) return;
    var isFallback = data.source === "default" || data.warning;
    warningEl.hidden = !isFallback;
    if (isFallback && data.warning) {
      warningEl.textContent = "⚠ " + data.warning;
    }
  }

  function updateSourceLabel(data) {
    if (!sourceEl) return;
    if (data.source === "google-sheets-live") {
      sourceEl.textContent = "Source: Google Sheets (live)";
      sourceEl.classList.remove("admin-header__source--warn");
    } else if (data.source === "google-sheets-csv") {
      sourceEl.textContent = "Source: Google Sheets (published CSV — may lag)";
      sourceEl.classList.add("admin-header__source--warn");
    } else if (isLiveSheetSource(data)) {
      sourceEl.textContent = "Source: Google Sheets";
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

  function showToast(message, isError) {
    if (!toastContainer) return;
    var item = document.createElement("div");
    item.className = "admin-toast__item" + (isError ? " admin-toast__item--error" : " admin-toast__item--success");
    item.innerHTML =
      '<span class="admin-toast__icon" aria-hidden="true">' + (isError ? "!" : "✓") + "</span>" +
      '<span class="admin-toast__text">' + message + "</span>";
    toastContainer.appendChild(item);
    setTimeout(function () {
      item.style.opacity = "0";
      item.style.transform = "translateY(8px)";
      item.style.transition = "opacity 0.3s, transform 0.3s";
      setTimeout(function () { item.remove(); }, 300);
    }, 4500);
  }

  function updateStatCards(data) {
    Object.keys(STAT_IDS).forEach(function (key) {
      var el = document.getElementById(STAT_IDS[key]);
      if (el && data[key] !== undefined) {
        el.textContent = formatINR(data[key]);
      }
    });
  }

  function loadPricingIntoForm(data) {
    document.getElementById("price-monthly").value = data.monthly;
    document.getElementById("price-weekly").value = data.weekly;
    document.getElementById("price-daily").value = data.daily;
    document.getElementById("price-short").value = data.shortRide;
    updateStatCards(data);
    updateLastUpdated(data);
  }

  function fetchPricing() {
    if (lastUpdatedEl) lastUpdatedEl.classList.add("admin-meta--loading");
    if (window.KDRiderPricing && window.KDRiderPricing.fetchPricing) {
      return window.KDRiderPricing.fetchPricing();
    }
    return fetch("/api/pricing?t=" + Date.now()).then(function (r) { return r.json(); });
  }

  function verifyPersistedPricing(expected) {
    logAdmin("verifying saved pricing on live sheet", expected);
    return fetchPricing().then(function (fresh) {
      logAdmin("verification read result", fresh);
      if (fresh.source === "default" || fresh.warning) {
        throw new Error("Could not verify save — sheet read failed");
      }
      if (window.KDRiderPricing && window.KDRiderPricing.pricingMatches) {
        if (!window.KDRiderPricing.pricingMatches(expected, fresh)) {
          throw new Error("Saved values do not match live sheet after refresh");
        }
      }
      return fresh;
    });
  }

  function unlockDashboard(data) {
    loadPricingIntoForm(data);
    if (loginScreen) loginScreen.hidden = true;
    if (dashboard) dashboard.hidden = false;
    if (isLiveSheetSource(data) && data.source !== "default") {
      showToast("Dashboard loaded from Google Sheets.");
    } else {
      showToast("Google Sheet unavailable — showing fallback pricing.", true);
    }
  }

  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      adminKey = document.getElementById("admin-key").value;
      setLoading(loginBtn, true, "Unlocking…");
      fetchPricing()
        .then(function (data) {
          setLoading(loginBtn, false);
          logAdmin("login pricing loaded", data);
          unlockDashboard(data);
        })
        .catch(function (err) {
          setLoading(loginBtn, false);
          logAdmin("login pricing error", err);
          showToast("Could not load pricing. Check your connection.", true);
        });
    });
  }

  if (pricingForm) {
    pricingForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var payload = {
        monthly: Number(document.getElementById("price-monthly").value),
        weekly: Number(document.getElementById("price-weekly").value),
        daily: Number(document.getElementById("price-daily").value),
        shortRide: Number(document.getElementById("price-short").value)
      };

      logAdmin("save requested", payload);
      setLoading(saveBtn, true, "Saving to Sheet…");

      fetch("/api/pricing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey
        },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.text().then(function (text) {
            logAdmin("save API raw response", { status: res.status, body: text });
            var data;
            try {
              data = JSON.parse(text);
            } catch (parseErr) {
              if (res.status === 404) {
                throw new Error("Pricing API not found. Stop `npx serve` and run `npm start`, then open http://localhost:3000/admin.html");
              }
              throw new Error("Invalid server response (status " + res.status + ")");
            }
            return { ok: res.ok, status: res.status, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.data.success || !result.data.verified) {
            setLoading(saveBtn, false);
            showToast(result.data.error || "Save failed — data was not verified on Google Sheet.", true);
            return null;
          }

          logAdmin("save API confirmed by server", result.data);
          return verifyPersistedPricing(payload);
        })
        .then(function (verified) {
          setLoading(saveBtn, false);
          if (!verified) return;

          var saved = Object.assign({}, verified, {
            source: "google-sheets-live",
            updatedAt: verified.updatedAt || verified.fetchedAt
          });

          loadPricingIntoForm(saved);

          if (window.KDRiderPricing && window.KDRiderPricing.applyPricing) {
            window.KDRiderPricing.applyPricing(saved);
          }

          logAdmin("save verified and applied", saved);
          showToast("Pricing saved and verified on Google Sheet. Refresh the website to confirm.");
        })
        .catch(function (err) {
          setLoading(saveBtn, false);
          logAdmin("save error", err);
          showToast(err && err.message ? err.message : "Network error — could not reach pricing API.", true);
        });
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      setLoading(refreshBtn, true, "Refreshing…");
      fetchPricing()
        .then(function (data) {
          setLoading(refreshBtn, false);
          logAdmin("manual refresh", data);
          loadPricingIntoForm(data);
          showToast(
            isLiveSheetSource(data) && data.source !== "default"
              ? "Refreshed from Google Sheets."
              : "Sheet unavailable — using fallback pricing.",
            !isLiveSheetSource(data) || data.source === "default"
          );
        })
        .catch(function (err) {
          setLoading(refreshBtn, false);
          logAdmin("refresh error", err);
          showToast("Could not refresh pricing.", true);
        });
    });
  }
})();
