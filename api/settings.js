const { DEFAULT_SETTINGS, logApi, appsScriptRequest, verifyAdmin } = require("./_appsScript");

const FALLBACK = { settings: DEFAULT_SETTINGS, source: "default" };

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    try {
      const data = await appsScriptRequest("GET", null, { action: "settings", t: Date.now() });
      logApi("settings-api", "GET success");
      return res.status(200).json(data);
    } catch (e) {
      logApi("settings-api", "GET fallback", e.message);
      return res.status(200).json(FALLBACK);
    }
  }

  if (req.method === "POST") {
    try {
      verifyAdmin(req);
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const data = await appsScriptRequest("POST", {
        action: "saveSettings",
        adminKey: req.headers["x-admin-key"],
        settings: body.settings || body
      });
      logApi("settings-api", "POST success");
      return res.status(200).json(data);
    } catch (e) {
      const code = e.status || 500;
      return res.status(code).json({ error: e.message || "Failed to save settings" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
};
