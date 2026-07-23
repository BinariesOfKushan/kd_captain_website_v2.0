const { logApi, appsScriptRequest, verifyAdmin, getAdminKey } = require("./_appsScript");
const { withCache } = require("./_cache");

const DEFAULT_FLEET = [
  { id: "city-ev", name: "City EV", category: "electric", badge: "Best Value", imageUrl: "assets/images/scooter-lite.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: [{ label: "Range", value: "60 km" }, { label: "Top Speed", value: "45 km/h" }, { label: "Battery", value: "Li-ion" }, { label: "Ideal For", value: "Campus" }], description: "Eco-friendly electric rides for daily commutes", active: true, featured: true, sortOrder: 1 },
  { id: "daily-ev", name: "Daily EV", category: "electric", badge: "", imageUrl: "assets/images/scooter-classic.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: [{ label: "Range", value: "80 km" }, { label: "Top Speed", value: "55 km/h" }, { label: "Battery", value: "Li-ion" }, { label: "Ideal For", value: "Office" }], description: "Reliable electric scooter for everyday Kolkata rides", active: true, featured: false, sortOrder: 2 },
  { id: "city-petrol", name: "City Petrol", category: "petrol", badge: "", imageUrl: "assets/images/scooter-classic.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: [{ label: "Engine", value: "110cc" }, { label: "Mileage", value: "45 km/l" }, { label: "Fuel", value: "Petrol" }, { label: "Ideal For", value: "Errands" }], description: "Reliable petrol scooties for longer routes", active: true, featured: false, sortOrder: 3 }
];

function filterActive(items) {
  return (items || []).filter(function (item) {
    return item && item.active !== false && String(item.active).toLowerCase() !== "no";
  });
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
    const adminKey = getAdminKey(req);
    let isAdmin = false;

    try {
      if (adminKey) {
        verifyAdmin(req);
        isAdmin = true;
      }
    } catch (e) {
      isAdmin = false;
    }

    const query = { action: "fleet", t: Date.now() };
    if (isAdmin) {
      query.all = "1";
      query.adminKey = adminKey;
    }

    const cacheKey = isAdmin ? "fleet-admin" : "fleet-public";

    try {
      const data = await withCache(cacheKey, 120 * 1000, function () {
        return appsScriptRequest("GET", null, query);
      });
      const items = Array.isArray(data.items) ? data.items : DEFAULT_FLEET;
      logApi("fleet-api", "GET success", { count: items.length, admin: isAdmin });
      return res.status(200).json({
        items: items,
        source: data.source || "google-sheets-live"
      });
    } catch (e) {
      logApi("fleet-api", "GET fallback", e.message);
      return res.status(200).json({
        items: isAdmin ? DEFAULT_FLEET : filterActive(DEFAULT_FLEET),
        source: "default",
        error: e.message
      });
    }
  }

  if (req.method === "POST") {
    try {
      verifyAdmin(req);
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const items = body.items || body.fleet || [];
      if (!Array.isArray(items) || !items.length) {
        return res.status(400).json({ error: "At least one fleet vehicle is required" });
      }

      const data = await appsScriptRequest("POST", {
        action: "saveFleet",
        adminKey: getAdminKey(req),
        items: items
      });

      const { clearCache } = require("./_cache");
      clearCache("fleet-public");
      clearCache("fleet-admin");

      logApi("fleet-api", "POST success", { count: (data.items || items).length });
      return res.status(200).json({
        success: true,
        items: data.items || items,
        source: data.source || "google-sheets-live"
      });
    } catch (e) {
      const code = e.status || 500;
      const message = e.message || "Failed to save fleet";
      logApi("fleet-api", "POST error", message);
      return res.status(code).json({
        error: /unknown action/i.test(message)
          ? "Fleet save failed — redeploy google-apps-script/pricing-api.gs as a new Web App version."
          : message
      });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
};
