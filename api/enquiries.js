const { logApi, appsScriptRequest, verifyAdmin } = require("./_appsScript");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");

  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    verifyAdmin(req);
  } catch (e) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const adminKey = req.headers["x-admin-key"];
  const url = new URL(req.url || "", "http://localhost");

  if (req.method === "GET") {
    try {
      const data = await appsScriptRequest("GET", null, {
        action: "enquiries",
        adminKey,
        page: url.searchParams.get("page") || "1",
        limit: url.searchParams.get("limit") || "20",
        search: url.searchParams.get("search") || "",
        status: url.searchParams.get("status") || "",
        dateFrom: url.searchParams.get("dateFrom") || "",
        t: Date.now()
      });
      logApi("enquiries-api", "GET", { total: data.total });
      return res.status(200).json(data);
    } catch (e) {
      logApi("enquiries-api", "GET error", e.message);
      return res.status(500).json({ error: e.message });
    }
  }

  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const data = await appsScriptRequest("POST", {
        action: "updateEnquiry",
        adminKey,
        id: body.id,
        status: body.status
      });
      logApi("enquiries-api", "POST success", body.id);
      return res.status(200).json(data);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
};
