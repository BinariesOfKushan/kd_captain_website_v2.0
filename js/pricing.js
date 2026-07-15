(function () {
  "use strict";

  var DEFAULT_PRICING = {
    monthly: 6500,
    weekly: 2500,
    daily: 299,
    shortRide: 150
  };

  var PRICING_KEYS = ["monthly", "weekly", "daily", "shortRide"];
  var refreshTimer = null;

  function logPricing(event, detail) {
    if (typeof console !== "undefined" && console.log) {
      console.log("[KDRiderPricing]", event, detail !== undefined ? detail : "");
    }
  }

  function getSheetConfig() {
    return (window.KDRiderConfig && window.KDRiderConfig.pricingSheet) || {};
  }

  function getWebAppUrl() {
    return getSheetConfig().webAppUrl || "";
  }

  function getSheetCsvUrl() {
    return getSheetConfig().csvUrl || "";
  }

  function getRefreshMs() {
    var mins = getSheetConfig().refreshMinutes || 5;
    return Math.max(1, mins) * 60 * 1000;
  }

  function mapHeaderToKey(header) {
    var h = String(header || "").trim().toLowerCase();
    if (h === "monthly") return "monthly";
    if (h === "weekly") return "weekly";
    if (h === "daily") return "daily";
    if (h === "shortride" || h === "short_ride" || h === "2hour" || h === "2hours") return "shortRide";
    return null;
  }

  function parseCsvLine(line) {
    var result = [];
    var current = "";
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  function parsePricingCsv(text) {
    var lines = String(text || "").trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 1) return null;

    var parsed = {};

    if (lines.length >= 2 && lines[0].indexOf(",") !== -1) {
      var headers = parseCsvLine(lines[0]);
      var values = parseCsvLine(lines[1]);
      headers.forEach(function (header, i) {
        var key = mapHeaderToKey(header);
        if (key && values[i] !== undefined) {
          var num = Number(String(values[i]).replace(/[^\d.]/g, ""));
          if (!isNaN(num) && num >= 0) parsed[key] = num;
        }
      });
    } else {
      lines.forEach(function (line) {
        var parts = parseCsvLine(line);
        if (parts.length >= 2) {
          var key = mapHeaderToKey(parts[0]);
          if (key) {
            var num = Number(String(parts[1]).replace(/[^\d.]/g, ""));
            if (!isNaN(num) && num >= 0) parsed[key] = num;
          }
        }
      });
    }

    var valid = PRICING_KEYS.every(function (k) {
      return parsed[k] !== undefined && !isNaN(parsed[k]);
    });

    return valid ? parsed : null;
  }

  function normalizeLiveJson(data) {
    if (!data || data.error) return null;
    var parsed = {
      monthly: Number(data.monthly),
      weekly: Number(data.weekly),
      daily: Number(data.daily),
      shortRide: Number(data.shortRide)
    };
    var valid = PRICING_KEYS.every(function (k) {
      return !isNaN(parsed[k]) && parsed[k] >= 0;
    });
    if (!valid) return null;
    return Object.assign({}, parsed, {
      source: data.source || "google-sheets-live",
      fetchedAt: data.fetchedAt || new Date().toISOString(),
      updatedAt: data.updatedAt || data.fetchedAt || new Date().toISOString()
    });
  }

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

  function fetchLiveViaAppsScript() {
    var webAppUrl = getWebAppUrl();
    if (!webAppUrl) {
      return Promise.reject(new Error("webAppUrl not configured"));
    }

    var url = webAppUrl + (webAppUrl.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
    logPricing("fetch live via Apps Script", url);

    return fetch(url, { cache: "no-store", redirect: "follow" })
      .then(function (res) {
        logPricing("Apps Script response status", res.status);
        return res.text().then(function (text) {
          logPricing("Apps Script response body", text.slice(0, 300));
          if (!res.ok) throw new Error("Apps Script unavailable (HTTP " + res.status + ")");
          var data = JSON.parse(text);
          var normalized = normalizeLiveJson(data);
          if (!normalized) throw new Error(data.error || "Invalid live sheet JSON");
          return normalized;
        });
      });
  }

  function fetchViaApi() {
    var url = "/api/pricing?t=" + Date.now();
    logPricing("fetch via /api/pricing", url);
    return fetch(url, { cache: "no-store" })
      .then(function (res) {
        logPricing("/api/pricing status", res.status);
        return res.json();
      })
      .then(function (data) {
        logPricing("/api/pricing body", data);
        if (data.source === "default" || data.warning) {
          throw new Error(data.warning || "API returned fallback defaults");
        }
        return normalizeLiveJson(data) || data;
      });
  }

  function fetchPublishedCsv() {
    var csvUrl = getSheetCsvUrl();
    if (!csvUrl) {
      return Promise.reject(new Error("csvUrl not configured"));
    }

    var url = csvUrl + (csvUrl.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
    logPricing("fetch published CSV fallback", url);

    return fetch(url, { cache: "no-store" })
      .then(function (res) {
        logPricing("CSV response status", res.status);
        if (!res.ok) throw new Error("Published CSV unavailable");
        return res.text();
      })
      .then(function (text) {
        logPricing("CSV body preview", text.slice(0, 200));
        var parsed = parsePricingCsv(text);
        if (!parsed) throw new Error("Invalid CSV format");
        parsed.source = "google-sheets-csv";
        parsed.fetchedAt = new Date().toISOString();
        return parsed;
      });
  }

  function fetchGoogleSheetsPricing() {
    return fetchLiveViaAppsScript()
      .catch(function (liveErr) {
        logPricing("live Apps Script failed", liveErr.message);
        return fetchViaApi().catch(function (apiErr) {
          logPricing("/api/pricing failed", apiErr.message);
          return fetchPublishedCsv().catch(function (csvErr) {
            logPricing("published CSV failed", csvErr.message);
            throw liveErr;
          });
        });
      });
  }

  function fetchPricing() {
    return fetchGoogleSheetsPricing()
      .then(function (data) {
        logPricing("pricing loaded", data);
        return data;
      })
      .catch(function (err) {
        logPricing("all sources failed — using defaults", err.message);
        return Object.assign({}, DEFAULT_PRICING, {
          source: "default",
          warning: "Google Sheet unavailable — using fallback pricing",
          fetchedAt: new Date().toISOString()
        });
      });
  }

  function pricingMatches(a, b) {
    return PRICING_KEYS.every(function (k) {
      return Number(a[k]) === Number(b[k]);
    });
  }

  function refreshPricing() {
    return fetchPricing().then(function (data) {
      applyPricing(data);
      return data;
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

  window.KDRiderPricing = {
    DEFAULT_PRICING: DEFAULT_PRICING,
    PRICING_KEYS: PRICING_KEYS,
    fetchPricing: fetchPricing,
    fetchGoogleSheetsPricing: fetchGoogleSheetsPricing,
    fetchLiveViaAppsScript: fetchLiveViaAppsScript,
    applyPricing: applyPricing,
    refreshPricing: refreshPricing,
    parsePricingCsv: parsePricingCsv,
    formatINR: formatINR,
    pricingMatches: pricingMatches
  };
})();
