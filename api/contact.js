const { logApi, appsScriptRequest } = require("./_appsScript");

const rateLimitMap = new Map();
const RATE_LIMIT_MS = 15000;
const MAX_FIELD_LENGTH = 500;

function sanitizeString(value, maxLen) {
  return String(value || "")
    .trim()
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .slice(0, maxLen || MAX_FIELD_LENGTH);
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) return String(forwarded).split(",")[0].trim();
  return req.headers["x-real-ip"] || "unknown";
}

function isRateLimited(ip) {
  const now = Date.now();
  const last = rateLimitMap.get(ip);
  if (last && now - last < RATE_LIMIT_MS) return true;
  rateLimitMap.set(ip, now);
  if (rateLimitMap.size > 5000) {
    const cutoff = now - RATE_LIMIT_MS * 2;
    rateLimitMap.forEach(function (ts, key) {
      if (ts < cutoff) rateLimitMap.delete(key);
    });
  }
  return false;
}

function getErrorStatus(message) {
  const msg = String(message || "").toLowerCase();
  if (msg.indexOf("please wait") !== -1 || msg.indexOf("rate") !== -1) return 429;
  if (msg.indexOf("unable to submit") !== -1 || msg.indexOf("honeypot") !== -1) return 403;
  if (
    msg.indexOf("please enter") !== -1 ||
    msg.indexOf("required") !== -1 ||
    msg.indexOf("valid") !== -1
  ) return 400;
  if (msg.indexOf("not configured") !== -1 || msg.indexOf("invalid apps script") !== -1) return 503;
  return 500;
}

function validateEnquiry(body) {
  const name = sanitizeString(body.name, 120);
  const phone = sanitizeString(body.phone, 20);
  const email = sanitizeString(body.email, 160).toLowerCase();
  const subject = sanitizeString(body.subject || "General Enquiry", 160);
  const message = sanitizeString(body.message, 2000);

  if (name.length < 2) throw new Error("Please enter your name");
  if (!/^[\d\s+\-()]{8,15}$/.test(phone)) throw new Error("Please enter a valid phone number");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please enter a valid email");
  if (message.length < 5) throw new Error("Please enter a message (min 5 characters)");

  return { name, phone, email, subject, message };
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const ip = getClientIp(req);

  try {
    if (isRateLimited(ip)) {
      logApi("KDCaptainContact", "Error", { ip: ip, reason: "rate_limit" });
      return res.status(429).json({ error: "Please wait before submitting again." });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const honeypot = sanitizeString(body._honeypot || body._hp || body.website, 80);
    if (honeypot) {
      logApi("KDCaptainContact", "Error", { ip: ip, reason: "honeypot" });
      return res.status(403).json({ error: "Unable to submit enquiry." });
    }

    const enquiry = validateEnquiry(body);

    const payload = {
      action: "contact",
      ...enquiry,
      _honeypot: "",
      formStartedAt: Number(body.formStartedAt || 0),
      clientId: sanitizeString(body.clientId, 64),
      ip: ip
    };

    logApi("KDCaptainContact", "Request", { name: enquiry.name, email: enquiry.email, ip: ip });
    const result = await appsScriptRequest("POST", payload);
    logApi("KDCaptainContact", "Success", { id: result.id, email: enquiry.email });
    return res.status(200).json(result);
  } catch (e) {
    const status = getErrorStatus(e.message);
    logApi("KDCaptainContact", "Error", { message: e.message, status: status, ip: ip });
    return res.status(status).json({ error: e.message || "Could not send enquiry" });
  }
};
