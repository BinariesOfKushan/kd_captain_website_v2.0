const { withCache } = require("./_cache");

const DEFAULT_CARDS = [
  { key: "monthly", title: "Monthly Plan", price: 6500, duration: "30 Days", description: "Maximum savings for long-term riders.", features: ["Best monthly rate", "Priority booking", "Dedicated support"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 1 },
  { key: "weekly", title: "Weekly Plan", price: 2500, duration: "7 Days", description: "Best for regular commuters.", features: ["Flexible pickup", "Helmet included", "Roadside assist"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 2 },
  { key: "daily", title: "Daily Rental", price: 299, duration: "1 Day", description: "Most popular — full-day access across Kolkata.", features: ["Electric or petrol", "Free hub swap", "Priority support"], buttonText: "Book Now", buttonLink: "contact.html", featured: true, active: true, sortOrder: 3 },
  { key: "shortRide", title: "Quick Ride", price: 150, duration: "2 Hours", description: "Quick errands and short hops.", features: ["Any available scooty", "Helmet included", "Easy pickup"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 4 }
];

const SHEET_CSV_URL =
  process.env.GOOGLE_SHEETS_CSV_URL ||
  "https://docs.google.com/spreadsheets/d/1WFYBRBkz8iT__LfiSb05dZmqIpT_-LR6Gqqj3cksyGw/gviz/tq?tqx=out:csv&sheet=PricingCards";

function getWebAppUrl() {
  return process.env.GOOGLE_SHEETS_WEB_APP_URL || "";
}

function logApi(event, detail) {
  console.log("[pricing-api]", event, detail !== undefined ? detail : "");
}

function legacyFromCards(cards) {
  const legacy = {};
  cards.forEach((card) => {
    if (card.key) legacy[card.key] = Number(card.price);
  });
  return legacy;
}

function legacyKeysToCards(data) {
  const keys = ["monthly", "weekly", "daily", "shortRide"];
  const hasLegacy = keys.some((k) => data[k] !== undefined && !isNaN(Number(data[k])));
  if (!hasLegacy) return null;
  logApi("converting legacy format to cards", {
    monthly: data.monthly,
    weekly: data.weekly,
    daily: data.daily,
    shortRide: data.shortRide
  });
  return DEFAULT_CARDS.map((card) => ({
    ...card,
    price: data[card.key] !== undefined ? Number(data[card.key]) : card.price
  }));
}

function normalizePayload(data) {
  if (!data || data.error) return null;
  let cards = Array.isArray(data.cards) && data.cards.length ? data.cards : legacyKeysToCards(data);
  if (!cards || !cards.length) return null;
  const valid = cards.every((c) => c.key && c.title && !isNaN(Number(c.price)) && c.duration && c.description);
  if (!valid) return null;
  return {
    cards,
    legacy: data.legacy || legacyFromCards(cards),
    source: data.source === "google-sheets" ? "google-sheets-live" : (data.source || "google-sheets-live"),
    fetchedAt: data.fetchedAt || new Date().toISOString(),
    updatedAt: data.updatedAt || data.fetchedAt || new Date().toISOString()
  };
}

function cardsMatch(expected, actual) {
  if (!Array.isArray(expected) || !Array.isArray(actual) || expected.length !== actual.length) return false;
  return expected.every((card, i) => {
    const a = actual[i];
    return card.key === a.key && Number(card.price) === Number(a.price) && card.title === a.title;
  });
}

async function fetchLivePricing() {
  const webAppUrl = getWebAppUrl();
  if (!webAppUrl) throw new Error("GOOGLE_SHEETS_WEB_APP_URL is not configured");

  logApi("GET live pricing", webAppUrl);
  const res = await fetch(webAppUrl + "?t=" + Date.now(), { method: "GET", cache: "no-store", redirect: "follow" });
  const text = await res.text();
  logApi("GET response", { status: res.status, preview: text.slice(0, 300) });
  if (!res.ok) throw new Error("Apps Script read failed");
  const data = JSON.parse(text);
  const normalized = normalizePayload(data);
  if (!normalized) throw new Error(data.error || "Invalid pricing data");
  return normalized;
}

async function postToAppsScript(payload) {
  const webAppUrl = getWebAppUrl();
  if (!webAppUrl) throw new Error("GOOGLE_SHEETS_WEB_APP_URL is not configured");

  const body = JSON.stringify(payload);
  logApi("POST Apps Script", { action: payload.action });

  const res = await fetch(webAppUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(body))
    },
    body,
    redirect: "follow"
  });

  const text = await res.text();
  logApi("POST response", { status: res.status, preview: text.slice(0, 300) });
  return JSON.parse(text);
}

async function savePricingCards(cards, adminKey) {
  const result = await postToAppsScript({ action: "saveCards", adminKey, cards });
  if (result.error) throw new Error(result.error);
  if (!result.success) throw new Error("Save failed");
  const verified = await fetchLivePricing();
  if (!cardsMatch(cards, verified.cards)) throw new Error("Save verification failed — sheet values mismatch");
  return { ...result, cards: verified.cards, legacy: verified.legacy, updatedAt: verified.updatedAt };
}

function validateCardsInput(cards) {
  if (!Array.isArray(cards) || !cards.length) throw new Error("At least one pricing card is required");
  cards.forEach((card) => {
    if (!card.key || !card.title) throw new Error("Each card needs key and title");
    if (isNaN(Number(card.price)) || Number(card.price) < 0) throw new Error("Invalid price for " + card.key);
    if (!card.duration || !card.description) throw new Error("Invalid card fields for " + card.key);
  });
  return cards.map((card) => ({
    key: String(card.key),
    title: String(card.title),
    price: Number(card.price),
    duration: String(card.duration),
    description: String(card.description),
    features: Array.isArray(card.features) ? card.features : String(card.features || "").split("|").map((f) => f.trim()).filter(Boolean),
    buttonText: card.buttonText || "Book Now",
    buttonLink: card.buttonLink || "contact.html",
    featured: !!card.featured,
    active: card.active !== false,
    sortOrder: Number(card.sortOrder) || 0
  }));
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
    try {
      const data = await withCache("pricing", 120 * 1000, fetchLivePricing);
      logApi("GET /api/pricing success", { cards: data.cards.length });
      return res.status(200).json(data);
    } catch (e) {
      logApi("GET fallback", e.message);
      return res.status(200).json({
        cards: DEFAULT_CARDS,
        legacy: legacyFromCards(DEFAULT_CARDS),
        source: "default",
        warning: "Google Sheet unavailable — using fallback pricing",
        fetchedAt: new Date().toISOString()
      });
    }
  }

  if (req.method === "POST") {
    const adminKey = req.headers["x-admin-key"];
    const expected = process.env.ADMIN_PASSWORD || "kdcaptain2026";

    if (!adminKey || adminKey !== expected) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      let cards;

      if (Array.isArray(body.cards)) {
        cards = validateCardsInput(body.cards);
      } else {
        cards = validateCardsInput(
          DEFAULT_CARDS.map((card) => ({
            ...card,
            price: body[card.key] !== undefined ? Number(body[card.key]) : card.price
          }))
        );
      }

      const result = await savePricingCards(cards, adminKey);
      return res.status(200).json({
        success: true,
        verified: true,
        cards: result.cards,
        legacy: result.legacy,
        updatedAt: result.updatedAt,
        source: "google-sheets-live"
      });
    } catch (e) {
      logApi("POST error", e.message);
      return res.status(500).json({ error: e.message || "Failed to update pricing" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
};
