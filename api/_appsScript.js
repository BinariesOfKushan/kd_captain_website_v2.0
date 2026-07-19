const DEFAULT_SETTINGS = {
  companyName: "KD Captain",
  tagline: "Kolkata EV Rentals",
  logoUrl: "assets/logos/kd-captain-emblem.svg",
  logoLightUrl: "assets/logos/kd-captain-emblem-light.svg",
  faviconUrl: "assets/logos/favicon.svg",
  ogImageUrl: "assets/logos/og-image.svg",
  primaryColor: "#0A2A66",
  secondaryColor: "#FF5A0A",
  buttonColor: "#FF5A0A",
  headerColor: "#FFFFFF",
  footerColor: "#0A2A66",
  cardBackground: "#FAFAFB",
  footerCopyright: "KD Captain — Kolkata EV Rentals. All rights reserved.",
  footerText: "KD Captain — Kolkata EV Rentals. All rights reserved.",
  phone1: "+917980108587",
  phone1Display: "+91 79801 08587",
  phone2: "+917980110273",
  phone2Display: "+91 79801 10273",
  phone3: "+9179702413569",
  phone3Display: "+91 97024 13569",
  whatsapp: "+917980108587",
  email: "business@omgananayaka.in",
  address: "Kolkata, West Bengal, India",
  facebook: "",
  instagram: "",
  youtube: "",
  socialFacebook: "",
  socialInstagram: "",
  socialYoutube: "",
  socialTwitter: "",
  socialLinkedin: "",
  activeTheme: "theme1"
};

function getWebAppUrl() {
  return process.env.GOOGLE_SHEETS_WEB_APP_URL || "";
}

function logApi(tag, event, detail) {
  console.log("[" + tag + "]", event, detail !== undefined ? detail : "");
}

async function appsScriptRequest(method, payload, query) {
  const webAppUrl = getWebAppUrl();
  if (!webAppUrl) throw new Error("GOOGLE_SHEETS_WEB_APP_URL is not configured");

  const url = method === "GET"
    ? webAppUrl + "?" + new URLSearchParams(query || {}).toString()
    : webAppUrl;

  const options = { method, redirect: "follow", cache: "no-store" };

  if (method === "POST") {
    const body = JSON.stringify(payload);
    options.headers = {
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(body))
    };
    options.body = body;
  }

  const res = await fetch(url, options);
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error("Invalid Apps Script response");
  }
  if (data.error) throw new Error(data.error);
  return data;
}

function getAdminKey(req) {
  return req.headers["x-admin-key"];
}

function verifyAdmin(req) {
  const key = getAdminKey(req);
  const expected = process.env.ADMIN_PASSWORD || "kdcaptain2026";
  if (!key || key !== expected) {
    const err = new Error("Unauthorized");
    err.status = 401;
    throw err;
  }
}

module.exports = { DEFAULT_SETTINGS, getWebAppUrl, logApi, appsScriptRequest, getAdminKey, verifyAdmin };
