(function () {
  "use strict";

  var loginScreen = document.getElementById("admin-login-screen");
  var dashboard = document.getElementById("admin-dashboard");
  var loginForm = document.getElementById("admin-login");
  var loginBtn = document.getElementById("admin-login-btn");
  var pricingForm = document.getElementById("admin-pricing");
  var saveBtn = document.getElementById("admin-save-btn");
  var downloadBtn = document.getElementById("admin-download");
  var toastContainer = document.getElementById("admin-toast");
  var lastUpdatedEl = document.getElementById("admin-last-updated");
  var adminKey = "";

  var STAT_IDS = {
    monthly: "stat-monthly",
    weekly: "stat-weekly",
    daily: "stat-daily",
    shortRide: "stat-shortRide"
  };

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

  function updateLastUpdated(iso) {
    if (!lastUpdatedEl) return;
    lastUpdatedEl.classList.remove("admin-meta--loading");
    var span = lastUpdatedEl.querySelector("span:last-child");
    if (span) span.textContent = "Last updated: " + formatTimestamp(iso);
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
    updateLastUpdated(data.updatedAt);
  }

  function fetchPricing() {
    if (lastUpdatedEl) lastUpdatedEl.classList.add("admin-meta--loading");
    return fetch("/api/pricing")
      .then(function (res) {
        if (res.ok) return res.json();
        return fetch("/pricing.json?t=" + Date.now()).then(function (r) { return r.json(); });
      });
  }

  function unlockDashboard(data) {
    loadPricingIntoForm(data);
    if (loginScreen) loginScreen.hidden = true;
    if (dashboard) dashboard.hidden = false;
    showToast("Dashboard unlocked. You can edit pricing now.");
  }

  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      adminKey = document.getElementById("admin-key").value;
      setLoading(loginBtn, true, "Unlocking…");
      fetchPricing()
        .then(function (data) {
          setLoading(loginBtn, false);
          unlockDashboard(data);
        })
        .catch(function () {
          setLoading(loginBtn, false);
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

      setLoading(saveBtn, true, "Saving…");

      fetch("/api/pricing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey
        },
        body: JSON.stringify(payload)
      })
        .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
        .then(function (result) {
          setLoading(saveBtn, false);
          if (!result.ok) {
            showToast(result.data.error || "Save failed. Check your password.", true);
            return;
          }
          var saved = result.data.data || payload;
          if (result.data.updatedAt) saved.updatedAt = result.data.updatedAt;
          else saved.updatedAt = new Date().toISOString();
          updateStatCards(saved);
          updateLastUpdated(saved.updatedAt);
          var msg = "Pricing saved successfully.";
          if (result.data.method === "github") {
            msg += " GitHub updated — Vercel will redeploy shortly.";
          } else if (result.data.method === "file") {
            msg += " Saved to pricing.json locally.";
          } else if (result.data.method === "manual") {
            msg += " Download pricing.json and push to GitHub for live update.";
          }
          showToast(msg);
        })
        .catch(function () {
          setLoading(saveBtn, false);
          showToast("Network error. Download pricing.json and push manually.", true);
        });
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      var payload = {
        monthly: Number(document.getElementById("price-monthly").value),
        weekly: Number(document.getElementById("price-weekly").value),
        daily: Number(document.getElementById("price-daily").value),
        shortRide: Number(document.getElementById("price-short").value)
      };
      var blob = new Blob([JSON.stringify(payload, null, 2) + "\n"], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "pricing.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("pricing.json downloaded. Commit to GitHub for deployment.");
    });
  }
})();
