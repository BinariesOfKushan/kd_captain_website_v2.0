const { logApi, appsScriptRequest } = require("./_appsScript");

function validateBooking(body) {
  const area = String(body.area || "").trim();
  const pickupDate = String(body.pickupDate || body.pickup || "").trim();
  const returnDate = String(body.returnDate || body.return || "").trim();
  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();

  if (!area) throw new Error("Please select a pickup area");
  if (!pickupDate) throw new Error("Please select a pickup date");
  if (!returnDate) throw new Error("Please select a return date");
  if (name.length < 2) throw new Error("Please enter your name");
  if (!/^[\d\s+\-()]{8,15}$/.test(phone)) throw new Error("Please enter a valid phone number");

  return { area, pickupDate, returnDate, name, phone };
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    try {
      const { verifyAdmin } = require("./_appsScript");
      verifyAdmin(req);
      const url = new URL(req.url || "", "http://localhost");
      const data = await appsScriptRequest("GET", null, {
        action: "bookings",
        adminKey: req.headers["x-admin-key"],
        page: url.searchParams.get("page") || "1",
        limit: url.searchParams.get("limit") || "20",
        search: url.searchParams.get("search") || "",
        status: url.searchParams.get("status") || "",
        dateFrom: url.searchParams.get("dateFrom") || "",
        t: Date.now()
      });
      return res.status(200).json(data);
    } catch (e) {
      const code = e.status || 500;
      return res.status(code).json({ error: e.message || "Could not load bookings" });
    }
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;

    if (body.action === "updateBooking") {
      const { verifyAdmin } = require("./_appsScript");
      verifyAdmin(req);
      const data = await appsScriptRequest("POST", {
        action: "updateBooking",
        adminKey: req.headers["x-admin-key"],
        id: body.id,
        status: body.status
      });
      return res.status(200).json(data);
    }

    const booking = validateBooking(body);
    logApi("KDCaptainBooking", "Request", { area: booking.area, phone: booking.phone });
    const result = await appsScriptRequest("POST", {
      action: "booking",
      ...booking,
      ip: (req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || "unknown").split(",")[0].trim()
    });
    logApi("KDCaptainBooking", "Success", { id: result.id });
    return res.status(200).json(result);
  } catch (e) {
    logApi("KDCaptainBooking", "Error", e.message);
    const status = /please|valid|required/i.test(e.message) ? 400 : 500;
    return res.status(status).json({ error: e.message || "Could not submit booking" });
  }
};
