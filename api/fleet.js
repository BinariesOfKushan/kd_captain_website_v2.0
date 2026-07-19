const { logApi, appsScriptRequest, verifyAdmin } = require("./_appsScript");

const DEFAULT_FLEET = [
  { id: "city-ev", name: "City EV", category: "electric", badge: "Best Value", imageUrl: "assets/images/scooter-lite.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: [{ label: "Range", value: "60 km" }, { label: "Top Speed", value: "45 km/h" }, { label: "Battery", value: "Li-ion" }, { label: "Ideal For", value: "Campus" }], description: "Eco-friendly electric rides for daily commutes", active: true, featured: true, sortOrder: 1 },
  { id: "daily-ev", name: "Daily EV", category: "electric", badge: "", imageUrl: "assets/images/scooter-classic.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: [{ label: "Range", value: "80 km" }, { label: "Top Speed", value: "55 km/h" }, { label: "Battery", value: "Li-ion" }, { label: "Ideal For", value: "Office" }], description: "Reliable electric scooter for everyday Kolkata rides", active: true, featured: false, sortOrder: 2 },
  { id: "city-petrol", name: "City Petrol", category: "petrol", badge: "", imageUrl: "assets/images/scooter-classic.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: [{ label: "Engine", value: "110cc" }, { label: "Mileage", value: "45 km/l" }, { label: "Fuel", value: "Petrol" }, { label: "Ideal For", value: "Errands" }], description: "Reliable petrol scooties for longer routes", active: true, featured: false, sortOrder: 3 }
];

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    try {
      const data = await appsScriptRequest("GET", null, { action: "fleet", t: Date.now() });
      const items = Array.isArray(data.items) && data.items.length ? data.items : DEFAULT_FLEET;
      logApi("fleet-api", "GET success", { count: items.length });
      return res.status(200).json({
        items: items,
        source: Array.isArray(data.items) && data.items.length ? (data.source || "google-sheets-live") : "default"
      });
    } catch (e) {
      logApi("fleet-api", "GET fallback", e.message);
      return res.status(200).json({ items: DEFAULT_FLEET, source: "default", error: e.message });
    }
  }

  if (req.method === "POST") {
    try {
      verifyAdmin(req);
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const data = await appsScriptRequest("POST", {
        action: "saveFleet",
        adminKey: req.headers["x-admin-key"],
        items: body.items || body.fleet || []
      });
      logApi("fleet-api", "POST success");
      return res.status(200).json(data);
    } catch (e) {
      const code = e.status || 500;
      return res.status(code).json({ error: e.message || "Failed to save fleet" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
};
