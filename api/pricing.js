const DEFAULT_PRICING = { monthly: 6500, weekly: 2500, daily: 299, shortRide: 150 };

const SHEET_CSV_URL =
  process.env.GOOGLE_SHEETS_CSV_URL ||
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTmzsBHDDoZuh7eqJZD4tr2ewFEKGm6bQgJlntOR1P4SNMQ7crHz2_i5Hjro8n7wtJHbldcEdQzhix_/pub?gid=0&single=true&output=csv";

const WEB_APP_URL_DEFAULT = "";

function getWebAppUrl() {
  return process.env.GOOGLE_SHEETS_WEB_APP_URL || WEB_APP_URL_DEFAULT;
}

const PRICING_KEYS = ["monthly", "weekly", "daily", "shortRide"];

function logApi(event, detail) {
  console.log("[pricing-api]", event, detail !== undefined ? detail : "");
}

function mapHeaderToKey(header) {
  const h = String(header || "").trim().toLowerCase();
  if (h === "monthly") return "monthly";
  if (h === "weekly") return "weekly";
  if (h === "daily") return "daily";
  if (h === "shortride" || h === "short_ride" || h === "2hour" || h === "2hours") return "shortRide";
  return null;
}

function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else current += ch;
  }
  result.push(current.trim());
  return result;
}

function parsePricingCsv(text) {
  const lines = String(text || "").trim().split(/\r?\n/).filter(Boolean);
  if (!lines.length) return null;

  const parsed = {};

  if (lines.length >= 2 && lines[0].includes(",")) {
    const headers = parseCsvLine(lines[0]);
    const values = parseCsvLine(lines[1]);
    headers.forEach((header, i) => {
      const key = mapHeaderToKey(header);
      if (key && values[i] !== undefined) {
        const num = Number(String(values[i]).replace(/[^\d.]/g, ""));
        if (!isNaN(num) && num >= 0) parsed[key] = num;
      }
    });
  }

  const valid = PRICING_KEYS.every((k) => parsed[k] !== undefined && !isNaN(parsed[k]));
  return valid ? parsed : null;
}

function normalizeLivePayload(data) {
  if (!data || data.error) return null;
  const parsed = {
    monthly: Number(data.monthly),
    weekly: Number(data.weekly),
    daily: Number(data.daily),
    shortRide: Number(data.shortRide)
  };
  const valid = PRICING_KEYS.every((k) => !isNaN(parsed[k]) && parsed[k] >= 0);
  if (!valid) return null;
  return {
    ...parsed,
    source: "google-sheets-live",
    fetchedAt: data.fetchedAt || new Date().toISOString(),
    updatedAt: data.updatedAt || data.fetchedAt || new Date().toISOString()
  };
}

function pricingMatches(expected, actual) {
  return PRICING_KEYS.every((k) => Number(expected[k]) === Number(actual[k]));
}

async function fetchLivePricingViaAppsScript() {
  if (!getWebAppUrl()) {
    throw new Error("GOOGLE_SHEETS_WEB_APP_URL is not configured");
  }

  logApi("GET live sheet via Apps Script", getWebAppUrl());
  const res = await fetch(getWebAppUrl() + "?t=" + Date.now(), {
    method: "GET",
    cache: "no-store",
    redirect: "follow"
  });

  const text = await res.text();
  logApi("Apps Script GET status", { status: res.status, bodyPreview: text.slice(0, 200) });

  if (!res.ok) throw new Error("Apps Script read failed (HTTP " + res.status + ")");

  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error("Apps Script returned invalid JSON");
  }

  const normalized = normalizeLivePayload(data);
  if (!normalized) throw new Error(data.error || "Invalid live sheet data");
  return normalized;
}

async function fetchPublishedCsvPricing() {
  const url = SHEET_CSV_URL + (SHEET_CSV_URL.includes("?") ? "&" : "?") + "t=" + Date.now();
  logApi("GET published CSV fallback", url);
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Published CSV unavailable (HTTP " + res.status + ")");
  const text = await res.text();
  const parsed = parsePricingCsv(text);
  if (!parsed) throw new Error("Invalid published CSV format");
  logApi("Published CSV parsed", parsed);
  return {
    ...parsed,
    source: "google-sheets-csv",
    fetchedAt: new Date().toISOString()
  };
}

async function fetchSheetPricing() {
  try {
    return await fetchLivePricingViaAppsScript();
  } catch (liveErr) {
    logApi("Live read failed, trying published CSV", liveErr.message);
    try {
      return await fetchPublishedCsvPricing();
    } catch (csvErr) {
      logApi("Published CSV also failed", csvErr.message);
      throw liveErr;
    }
  }
}

async function updateSheetViaAppsScript(pricing, adminKey) {
  if (!getWebAppUrl()) {
    throw new Error("GOOGLE_SHEETS_WEB_APP_URL is not configured. See docs/GOOGLE_SHEETS_SETUP.md");
  }

  const body = JSON.stringify({
    monthly: pricing.monthly,
    weekly: pricing.weekly,
    daily: pricing.daily,
    shortRide: pricing.shortRide,
    adminKey: adminKey
  });

  logApi("POST save to Apps Script", { pricing: pricing });

  const res = await fetch(getWebAppUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(body))
    },
    body: body,
    redirect: "follow"
  });

  const text = await res.text();
  logApi("Apps Script POST status", { status: res.status, bodyPreview: text.slice(0, 300) });

  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error("Invalid response from Google Sheets API");
  }

  if (data.error) throw new Error(data.error);
  if (!data.success) throw new Error("Sheet update failed");

  return data;
}

async function verifySavedPricing(expected) {
  const live = await fetchLivePricingViaAppsScript();
  if (!pricingMatches(expected, live)) {
    const mismatches = PRICING_KEYS.filter((k) => Number(expected[k]) !== Number(live[k]));
    logApi("Save verification failed", { expected: expected, live: live, mismatches: mismatches });
    throw new Error(
      "Save verification failed — sheet still shows old values for: " + mismatches.join(", ")
    );
  }
  logApi("Save verified against live sheet", live);
  return live;
}

function validatePricing(body) {
  const pricing = {
    monthly: Number(body.monthly),
    weekly: Number(body.weekly),
    daily: Number(body.daily),
    shortRide: Number(body.shortRide)
  };

  if (PRICING_KEYS.some((k) => isNaN(pricing[k]) || pricing[k] < 0)) {
    throw new Error("Invalid pricing values");
  }

  return pricing;
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    try {
      const data = await fetchSheetPricing();
      logApi("GET /api/pricing success", data);
      return res.status(200).json(data);
    } catch (e) {
      logApi("GET /api/pricing fallback", e.message);
      return res.status(200).json({
        ...DEFAULT_PRICING,
        source: "default",
        warning: "Google Sheet unavailable — using fallback pricing",
        fetchedAt: new Date().toISOString()
      });
    }
  }

  if (req.method === "POST") {
    const adminKey = req.headers["x-admin-key"];
    const expected = process.env.ADMIN_PASSWORD || "kdrider2026";

    if (!adminKey || adminKey !== expected) {
      logApi("POST unauthorized");
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const pricing = validatePricing(body);
      const result = await updateSheetViaAppsScript(pricing, adminKey);
      const verified = await verifySavedPricing(pricing);

      const response = {
        success: true,
        verified: true,
        data: {
          monthly: verified.monthly,
          weekly: verified.weekly,
          daily: verified.daily,
          shortRide: verified.shortRide
        },
        updatedAt: verified.updatedAt || result.updatedAt || new Date().toISOString(),
        source: "google-sheets-live"
      };

      logApi("POST /api/pricing success", response);
      return res.status(200).json(response);
    } catch (e) {
      logApi("POST /api/pricing error", e.message);
      return res.status(500).json({ error: e.message || "Failed to update Google Sheet" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
};
