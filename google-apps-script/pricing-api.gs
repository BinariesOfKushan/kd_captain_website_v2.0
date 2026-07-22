/**
 * KD Captain Unified API — Google Apps Script
 *
 * SHEETS:
 *   WebsiteSettings — key | value
 *   PricingCards      — key | title | price | duration | description | features | buttonText | buttonLink | featured | active | sortOrder
 *   Enquiries         — id | name | phone | email | subject | message | status | createdAt
 *   Bookings          — id | area | pickupDate | returnDate | name | phone | status | createdAt
 *   FleetCards        — id | name | category | badge | imageUrl | dailyPrice | weeklyPrice | monthlyPrice | hourlyPrice | specs | description | active | featured | sortOrder
 *   BotLogs           — ip | reason | timestamp
 *
 * Script properties: ADMIN_KEY (default kdcaptain2026), NOTIFY_EMAIL (optional)
 * Deploy as Web App — Execute as Me, Access Anyone
 */

var CARD_HEADERS = ["key", "title", "price", "duration", "description", "features", "buttonText", "buttonLink", "featured", "active", "sortOrder"];
var SETTINGS_HEADERS = ["key", "value"];
var ENQUIRY_HEADERS = ["id", "name", "phone", "email", "subject", "message", "status", "createdAt"];
var BOOKING_HEADERS = ["id", "area", "pickupDate", "returnDate", "name", "phone", "status", "createdAt"];
var FLEET_HEADERS = ["id", "name", "category", "badge", "imageUrl", "dailyPrice", "weeklyPrice", "monthlyPrice", "hourlyPrice", "specs", "description", "active", "featured", "sortOrder"];
var BOTLOG_HEADERS = ["ip", "reason", "timestamp"];
var ENQUIRY_STATUSES = ["New", "Contacted", "Closed"];
var BOOKING_STATUSES = ["New", "Contacted", "Confirmed", "Closed"];

var DEFAULT_CARDS = [
  { key: "monthly", title: "Monthly Plan", price: 6500, duration: "30 Days", description: "Maximum savings for long-term riders.", features: ["Best monthly rate", "Priority booking", "Dedicated support"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 1 },
  { key: "weekly", title: "Weekly Plan", price: 2500, duration: "7 Days", description: "Best for regular commuters.", features: ["Flexible pickup", "Helmet included", "Roadside assist"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 2 },
  { key: "daily", title: "Daily Rental", price: 299, duration: "1 Day", description: "Most popular — full-day access across Kolkata.", features: ["Electric or petrol", "Free hub swap", "Priority support"], buttonText: "Book Now", buttonLink: "contact.html", featured: true, active: true, sortOrder: 3 },
  { key: "shortRide", title: "Quick Ride", price: 150, duration: "2 Hours", description: "Quick errands and short hops.", features: ["Any available scooty", "Helmet included", "Easy pickup"], buttonText: "Book Now", buttonLink: "contact.html", featured: false, active: true, sortOrder: 4 }
];

var DEFAULT_SETTINGS = {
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

var DEFAULT_FLEET = [
  { id: "city-ev", name: "City EV", category: "electric", badge: "Best Value", imageUrl: "assets/images/scooter-lite.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: '[{"label":"Range","value":"60 km"},{"label":"Top Speed","value":"45 km/h"},{"label":"Battery","value":"Li-ion"},{"label":"Ideal For","value":"Campus"}]', description: "Eco-friendly electric rides for daily commutes", active: true, featured: true, sortOrder: 1 },
  { id: "daily-ev", name: "Daily EV", category: "electric", badge: "", imageUrl: "assets/images/scooter-classic.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: '[{"label":"Range","value":"80 km"},{"label":"Top Speed","value":"55 km/h"},{"label":"Battery","value":"Li-ion"},{"label":"Ideal For","value":"Office"}]', description: "Reliable electric scooter for everyday Kolkata rides", active: true, featured: false, sortOrder: 2 },
  { id: "long-range-ev", name: "Long Range EV", category: "electric", badge: "Premium", imageUrl: "assets/images/scooter-pro.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: '[{"label":"Range","value":"100 km"},{"label":"Top Speed","value":"65 km/h"},{"label":"Battery","value":"Li-ion+"},{"label":"Ideal For","value":"Long routes"}]', description: "Extended range for longer commutes", active: true, featured: false, sortOrder: 3 },
  { id: "city-petrol", name: "City Petrol", category: "petrol", badge: "", imageUrl: "assets/images/scooter-classic.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: '[{"label":"Engine","value":"110cc"},{"label":"Mileage","value":"45 km/l"},{"label":"Fuel","value":"Petrol"},{"label":"Ideal For","value":"Errands"}]', description: "Reliable petrol scooties for longer routes", active: true, featured: false, sortOrder: 4 },
  { id: "classic-petrol", name: "Classic Petrol", category: "petrol", badge: "", imageUrl: "assets/images/scooter-lite.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: '[{"label":"Engine","value":"100cc"},{"label":"Mileage","value":"50 km/l"},{"label":"Fuel","value":"Petrol"},{"label":"Ideal For","value":"Daily use"}]', description: "Budget-friendly petrol option", active: true, featured: false, sortOrder: 5 },
  { id: "premium-petrol", name: "Premium Petrol", category: "petrol", badge: "Premium", imageUrl: "assets/images/scooter-pro.svg", dailyPrice: 299, weeklyPrice: 2500, monthlyPrice: 6500, hourlyPrice: 150, specs: '[{"label":"Engine","value":"125cc"},{"label":"Mileage","value":"42 km/l"},{"label":"Fuel","value":"Petrol"},{"label":"Ideal For","value":"Business"}]', description: "Premium petrol scooter for business rides", active: true, featured: false, sortOrder: 6 }
];

function doGet(e) {
  e = e || { parameter: {} };
  try {
    var action = String(e.parameter.action || "").trim();

    if (action === "settings") {
      var settingsPayload = readSettingsPayload();
      return jsonResponse({ settings: settingsPayload.settings, source: settingsPayload.source });
    }

    if (action === "enquiries") {
      assertAdminKey(e.parameter.adminKey);
      return jsonResponse(listEnquiries({
        page: e.parameter.page,
        limit: e.parameter.limit,
        search: e.parameter.search,
        status: e.parameter.status,
        dateFrom: e.parameter.dateFrom
      }));
    }

    if (action === "bookings") {
      assertAdminKey(e.parameter.adminKey);
      return jsonResponse(listBookings({
        page: e.parameter.page,
        limit: e.parameter.limit,
        search: e.parameter.search,
        status: e.parameter.status,
        dateFrom: e.parameter.dateFrom
      }));
    }

    if (action === "fleet") {
      var includeInactive = String(e.parameter.all || "") === "1";
      if (includeInactive) assertAdminKey(e.parameter.adminKey);
      return jsonResponse({
        items: readFleetCards(includeInactive),
        source: "google-sheets-live",
        updatedAt: new Date().toISOString()
      });
    }

    return jsonResponse(readPricingPayload());
  } catch (err) {
    return jsonResponse({
      error: String(err.message || err),
      cards: DEFAULT_CARDS,
      legacy: legacyFromCards(DEFAULT_CARDS),
      settings: Object.assign({}, DEFAULT_SETTINGS),
      source: "default"
    });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var action = body.action || (body.adminKey && (body.cards || body.monthly !== undefined || body.weekly !== undefined) ? "saveCards" : "");

    if (action === "contact") {
      return jsonResponse(submitEnquiry(body));
    }

    if (action === "booking") {
      return jsonResponse(submitBooking(body));
    }

    if (action === "saveSettings") {
      assertAdminKey(body.adminKey);
      var savedSettings = writeSettings(body.settings || body);
      return jsonResponse({ success: true, settings: savedSettings, source: "google-sheets-live" });
    }

    if (action === "saveCards" || (!body.action && body.adminKey)) {
      assertAdminKey(body.adminKey);
      var cards = body.cards || legacyToCards(body);
      validateCards(cards);
      writePricingCards(cards);
      var payload = readPricingPayload();
      return jsonResponse({
        success: true,
        verified: true,
        cards: payload.cards,
        legacy: payload.legacy,
        settings: payload.settings,
        updatedAt: payload.updatedAt,
        source: "google-sheets-live"
      });
    }

    if (action === "updateEnquiry") {
      assertAdminKey(body.adminKey);
      return jsonResponse(updateEnquiry(body.id, body.status));
    }

    if (action === "updateBooking") {
      assertAdminKey(body.adminKey);
      return jsonResponse(updateBooking(body.id, body.status));
    }

    if (action === "saveFleet") {
      assertAdminKey(body.adminKey);
      var fleetItems = writeFleetCards(body.items || []);
      return jsonResponse({ success: true, items: fleetItems, source: "google-sheets-live" });
    }

    return jsonResponse({ error: "Unknown action" });
  } catch (err) {
    return jsonResponse({ error: String(err.message || err) });
  }
}

function getAdminKey() {
  return PropertiesService.getScriptProperties().getProperty("ADMIN_KEY") || "kdcaptain2026";
}

function assertAdminKey(provided) {
  if (!provided || provided !== getAdminKey()) {
    throw new Error("Unauthorized");
  }
}

function readPricingPayload() {
  var cards = readPricingCards();
  var settingsPayload = readSettingsPayload();
  return {
    cards: cards,
    legacy: legacyFromCards(cards),
    settings: settingsPayload.settings,
    source: "google-sheets-live",
    fetchedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function readSettingsPayload() {
  var settings = readSettings();
  return {
    settings: settings,
    source: "google-sheets-live"
  };
}

function inferActiveTheme(settings) {
  if (settings.activeTheme === "theme2" || settings.activeTheme === "theme1") {
    return settings.activeTheme;
  }
  if (String(settings.primaryColor || "").toUpperCase() === "#26273C") return "theme2";
  if (String(settings.secondaryColor || "").toUpperCase() === "#FCC233") return "theme2";
  if (String(settings.footerColor || "").toUpperCase() === "#1D1E2E") return "theme2";
  if (String(settings.logoUrl || "").indexOf("theme2") !== -1) return "theme2";
  return "theme1";
}

function normalizeSettings(input) {
  var settings = Object.assign({}, DEFAULT_SETTINGS, input || {});
  settings.activeTheme = inferActiveTheme(settings);
  if (settings.facebook && !settings.socialFacebook) settings.socialFacebook = settings.facebook;
  if (settings.socialFacebook && !settings.facebook) settings.facebook = settings.socialFacebook;
  if (settings.instagram && !settings.socialInstagram) settings.socialInstagram = settings.instagram;
  if (settings.socialInstagram && !settings.instagram) settings.instagram = settings.socialInstagram;
  if (settings.youtube && !settings.socialYoutube) settings.socialYoutube = settings.youtube;
  if (settings.socialYoutube && !settings.youtube) settings.youtube = settings.socialYoutube;
  if (settings.footerText && !settings.footerCopyright) settings.footerCopyright = settings.footerText;
  if (settings.footerCopyright && !settings.footerText) settings.footerText = settings.footerCopyright;
  return settings;
}

function readSettings() {
  var sheet = getOrCreateSheet("WebsiteSettings");
  ensureHeaders(sheet, SETTINGS_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    writeSettings(DEFAULT_SETTINGS);
    return normalizeSettings(DEFAULT_SETTINGS);
  }

  var values = readSheetRows(sheet, 2, SETTINGS_HEADERS.length);
  var settings = Object.assign({}, DEFAULT_SETTINGS);

  values.forEach(function (row) {
    var key = String(row[0] || "").trim();
    if (key) settings[key] = row[1] === null || row[1] === undefined ? "" : String(row[1]);
  });

  return normalizeSettings(settings);
}

function writeSheetRows(sheet, startRow, numCols, rows) {
  var numRows = rows.length;
  var existingRows = Math.max(0, sheet.getLastRow() - startRow + 1);
  var clearCount = Math.max(existingRows, numRows);
  if (clearCount > 0) {
    sheet.getRange(startRow, 1, clearCount, numCols).clearContent();
  }
  if (numRows > 0) {
    sheet.getRange(startRow, 1, numRows, numCols).setValues(rows);
  }
}

function readSheetRows(sheet, startRow, numCols) {
  var lastRow = sheet.getLastRow();
  if (lastRow < startRow) return [];
  var numRows = lastRow - startRow + 1;
  return sheet.getRange(startRow, 1, numRows, numCols).getValues();
}

function writeSettings(input) {
  var sheet = getOrCreateSheet("WebsiteSettings");
  ensureHeaders(sheet, SETTINGS_HEADERS);
  var settings = normalizeSettings(Object.assign({}, DEFAULT_SETTINGS, input || {}));
  var keys = Object.keys(DEFAULT_SETTINGS);
  var rows = keys.map(function (key) {
    return [key, settings[key] === undefined || settings[key] === null ? "" : String(settings[key])];
  });

  if (sheet.getMaxRows() < rows.length + 1) {
    sheet.insertRowsAfter(sheet.getMaxRows(), rows.length + 1 - sheet.getMaxRows());
  }

  writeSheetRows(sheet, 2, SETTINGS_HEADERS.length, rows);
  return settings;
}

function readPricingCards() {
  var sheet = getOrCreateSheet("PricingCards");
  ensureHeaders(sheet, CARD_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    var migrated = migrateFromLegacySheet1();
    if (migrated && migrated.length) {
      writePricingCards(migrated);
      return migrated;
    }
    writePricingCards(DEFAULT_CARDS);
    return DEFAULT_CARDS.slice();
  }

  var values = readSheetRows(sheet, 2, CARD_HEADERS.length);
  var cards = [];

  values.forEach(function (row) {
    var card = rowToCard(row);
    if (card && card.active !== false && String(card.active).toLowerCase() !== "no") {
      cards.push(card);
    }
  });

  cards.sort(function (a, b) { return Number(a.sortOrder) - Number(b.sortOrder); });

  if (!cards.length) throw new Error("No active pricing cards found");
  validateCards(cards);
  return cards;
}

function writePricingCards(cards) {
  var sheet = getOrCreateSheet("PricingCards");
  ensureHeaders(sheet, CARD_HEADERS);
  var rows = cards.map(function (card) {
    return [
      card.key,
      card.title,
      Number(card.price),
      card.duration,
      card.description,
      Array.isArray(card.features) ? card.features.join("|") : String(card.features || ""),
      card.buttonText || "Book Now",
      card.buttonLink || "contact.html",
      card.featured ? "yes" : "no",
      card.active === false ? "no" : "yes",
      Number(card.sortOrder) || 0
    ];
  });

  writeSheetRows(sheet, 2, CARD_HEADERS.length, rows);
}

function rowToCard(row) {
  if (!row[0]) return null;
  var featuresRaw = String(row[5] || "");
  var features = featuresRaw.split("|").map(function (f) { return f.trim(); }).filter(Boolean);
  return {
    key: String(row[0]).trim(),
    title: String(row[1] || "").trim(),
    price: Number(row[2]),
    duration: String(row[3] || "").trim(),
    description: String(row[4] || "").trim(),
    features: features,
    buttonText: String(row[6] || "Book Now").trim(),
    buttonLink: String(row[7] || "contact.html").trim(),
    featured: String(row[8] || "").toLowerCase() === "yes" || row[8] === true,
    active: String(row[9] || "yes").toLowerCase() !== "no",
    sortOrder: Number(row[10]) || 0
  };
}

function validateCards(cards) {
  if (!cards || !cards.length) throw new Error("At least one pricing card is required");
  cards.forEach(function (card, index) {
    if (!card.key) throw new Error("Card " + (index + 1) + ": key is required");
    if (!card.title) throw new Error("Card " + card.key + ": title is required");
    if (isNaN(Number(card.price)) || Number(card.price) < 0) throw new Error("Card " + card.key + ": invalid price");
    if (!card.duration) throw new Error("Card " + card.key + ": duration is required");
    if (!card.description) throw new Error("Card " + card.key + ": description is required");
  });
}

function legacyFromCards(cards) {
  var legacy = {};
  cards.forEach(function (card) {
    if (card.key) legacy[card.key] = Number(card.price);
  });
  return legacy;
}

function legacyToCards(body) {
  return DEFAULT_CARDS.map(function (card) {
    var copy = Object.assign({}, card);
    if (body[card.key] !== undefined) copy.price = Number(body[card.key]);
    return copy;
  });
}

function migrateFromLegacySheet1() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var legacySheet = ss.getSheetByName("Sheet1") || ss.getSheets()[0];
    if (!legacySheet || legacySheet.getName() === "PricingCards") return null;

    var headers = legacySheet.getRange(1, 1, 1, 4).getValues()[0];
    var values = legacySheet.getRange(2, 1, 1, 4).getValues()[0];
    var map = {};
    var legacyKeys = ["monthly", "weekly", "daily", "shortRide"];

    headers.forEach(function (header, i) {
      var h = String(header || "").trim().toLowerCase();
      if (h === "shortride" || h === "short_ride" || h === "2hour" || h === "2hours") map.shortRide = Number(values[i]);
      else if (legacyKeys.indexOf(h) !== -1) map[h] = Number(values[i]);
    });

    if (!Object.keys(map).length) return null;

    return DEFAULT_CARDS.map(function (card) {
      var copy = Object.assign({}, card);
      if (map[card.key] !== undefined && !isNaN(map[card.key])) copy.price = map[card.key];
      return copy;
    });
  } catch (e) {
    Logger.log("Legacy Sheet1 migration failed: " + e);
    return null;
  }
}

function submitEnquiry(body) {
  var ip = String(body.ip || "unknown").trim();
  var honeypot = String(body._honeypot || body._hp || body.website || "").trim();
  var formStartedAt = Number(body.formStartedAt || 0);
  var name = String(body.name || "").trim();
  var phone = String(body.phone || "").trim();
  var email = String(body.email || "").trim().toLowerCase();
  var subject = String(body.subject || "General Enquiry").trim();
  var message = String(body.message || "").trim();

  if (honeypot) {
    logBotRejection(ip, "honeypot");
    throw new Error("Unable to submit enquiry");
  }

  if (!formStartedAt || Date.now() - formStartedAt < 3000) {
    logBotRejection(ip, "too_fast");
    throw new Error("Please wait a moment before submitting");
  }

  if (isRateLimited(email, phone)) {
    logBotRejection(ip, "rate_limit");
    throw new Error("Please wait before submitting again");
  }

  if (!name || name.length < 2) throw new Error("Name is required");
  if (!phone || phone.length < 8) throw new Error("Valid phone is required");
  if (!email || email.indexOf("@") === -1) throw new Error("Valid email is required");
  if (!message || message.length < 5) throw new Error("Message is required");

  setRateLimit(email, phone);

  var sheet = getOrCreateSheet("Enquiries");
  migrateLegacyEnquiries(sheet);
  ensureHeaders(sheet, ENQUIRY_HEADERS);

  var createdAt = new Date().toISOString();
  var id = generateEnquiryId(sheet, createdAt);
  sheet.appendRow([id, name, phone, email, subject, message, "New", createdAt]);

  try {
    var notifyEmail = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL") || "business@omgananayaka.in";
    MailApp.sendEmail({
      to: notifyEmail,
      subject: "KD Captain Enquiry — " + subject + " — " + name,
      htmlBody: "<p><strong>ID:</strong> " + escapeHtml(id) + "</p>" +
        "<p><strong>Name:</strong> " + escapeHtml(name) + "</p>" +
        "<p><strong>Phone:</strong> " + escapeHtml(phone) + "</p>" +
        "<p><strong>Email:</strong> " + escapeHtml(email) + "</p>" +
        "<p><strong>Subject:</strong> " + escapeHtml(subject) + "</p>" +
        "<p><strong>Message:</strong></p><p>" + escapeHtml(message) + "</p>" +
        "<p><em>Received: " + createdAt + "</em></p>"
    });
  } catch (mailErr) {
    Logger.log("Email notification failed: " + mailErr);
  }

  return { success: true, id: id, message: "Enquiry received. We will respond within 24 hours.", createdAt: createdAt };
}

function listEnquiries(params) {
  params = params || {};
  var page = Math.max(1, parseInt(params.page, 10) || 1);
  var limit = Math.min(100, Math.max(1, parseInt(params.limit, 10) || 20));
  var search = String(params.search || "").trim().toLowerCase();
  var status = String(params.status || "").trim();
  var dateFrom = String(params.dateFrom || "").trim();

  var sheet = getOrCreateSheet("Enquiries");
  migrateLegacyEnquiries(sheet);
  ensureHeaders(sheet, ENQUIRY_HEADERS);

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return { items: [], total: 0, page: page, limit: limit };
  }

  var values = readSheetRows(sheet, 2, ENQUIRY_HEADERS.length);
  var items = values.map(function (row) {
    return rowToEnquiry(row);
  }).filter(Boolean);

  if (status) {
    items = items.filter(function (item) {
      return String(item.status).toLowerCase() === status.toLowerCase();
    });
  }

  if (dateFrom) {
    var fromTs = Date.parse(dateFrom);
    if (!isNaN(fromTs)) {
      items = items.filter(function (item) {
        return Date.parse(item.createdAt) >= fromTs;
      });
    }
  }

  if (search) {
    items = items.filter(function (item) {
      var haystack = [item.id, item.name, item.phone, item.email, item.subject, item.message].join(" ").toLowerCase();
      return haystack.indexOf(search) !== -1;
    });
  }

  items.sort(function (a, b) {
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });

  var total = items.length;
  var start = (page - 1) * limit;
  var paged = items.slice(start, start + limit);

  return { items: paged, total: total, page: page, limit: limit };
}

function updateEnquiry(id, status) {
  var enquiryId = String(id || "").trim();
  var nextStatus = String(status || "").trim();

  if (!enquiryId) throw new Error("Enquiry id is required");
  if (ENQUIRY_STATUSES.indexOf(nextStatus) === -1) {
    throw new Error("Status must be New, Contacted, or Closed");
  }

  var sheet = getOrCreateSheet("Enquiries");
  migrateLegacyEnquiries(sheet);
  ensureHeaders(sheet, ENQUIRY_HEADERS);

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("Enquiry not found");

  var values = readSheetRows(sheet, 2, ENQUIRY_HEADERS.length);
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === enquiryId) {
      sheet.getRange(i + 2, 7).setValue(nextStatus);
      var enquiry = rowToEnquiry(sheet.getRange(i + 2, 1, i + 2, ENQUIRY_HEADERS.length).getValues()[0]);
      return { success: true, enquiry: enquiry };
    }
  }

  throw new Error("Enquiry not found");
}

function rowToEnquiry(row) {
  if (!row || !row.length) return null;
  var id = String(row[0] || "").trim();
  if (!id) return null;
  return {
    id: id,
    name: String(row[1] || "").trim(),
    phone: String(row[2] || "").trim(),
    email: String(row[3] || "").trim(),
    subject: String(row[4] || "").trim(),
    message: String(row[5] || "").trim(),
    status: String(row[6] || "New").trim() || "New",
    createdAt: normalizeTimestamp(row[7])
  };
}

function migrateLegacyEnquiries(sheet) {
  sheet = sheet || getOrCreateSheet("Enquiries");
  var lastRow = sheet.getLastRow();
  if (lastRow < 1) {
    ensureHeaders(sheet, ENQUIRY_HEADERS);
    return false;
  }

  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) {
    return String(h || "").trim().toLowerCase();
  });

  var isLegacy = headers[0] === "timestamp" && headers.indexOf("id") === -1;
  if (!isLegacy) {
    ensureHeaders(sheet, ENQUIRY_HEADERS);
    return false;
  }

  if (lastRow < 2) {
    ensureHeaders(sheet, ENQUIRY_HEADERS);
    return false;
  }

  var values = readSheetRows(sheet, 2, headers.length);
  var migrated = values.map(function (row, index) {
    var createdAt = normalizeTimestamp(row[0]);
    var name = String(row[1] || "").trim();
    var phone = String(row[2] || "").trim();
    var email = String(row[3] || "").trim();
    var message = String(row[4] || "").trim();
    if (!name && !email && !message) return null;
    var id = "ENQ-LEG-" + Utilities.formatDate(new Date(createdAt), Session.getScriptTimeZone(), "yyyyMMdd") + "-" + padNumber(index + 1, 4);
    return [id, name, phone, email, "General Enquiry", message, "New", createdAt];
  }).filter(Boolean);

  sheet.clearContents();
  ensureHeaders(sheet, ENQUIRY_HEADERS);
  if (migrated.length) {
    writeSheetRows(sheet, 2, ENQUIRY_HEADERS.length, migrated);
  }

  Logger.log("Migrated " + migrated.length + " legacy enquiries");
  return true;
}

function generateEnquiryId(sheet, createdAt) {
  var date = createdAt ? new Date(createdAt) : new Date();
  var datePart = Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyyMMdd");
  var prefix = "ENQ-" + datePart + "-";
  var lastRow = sheet.getLastRow();
  var maxSeq = 0;

  if (lastRow >= 2) {
    var ids = readSheetRows(sheet, 2, 1);
    ids.forEach(function (row) {
      var id = String(row[0] || "");
      if (id.indexOf(prefix) === 0) {
        var seq = parseInt(id.slice(prefix.length), 10);
        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    });
  }

  return prefix + padNumber(maxSeq + 1, 4);
}

function isRateLimited(email, phone) {
  var cache = CacheService.getScriptCache();
  return !!cache.get(rateLimitKey(email, phone));
}

function setRateLimit(email, phone) {
  CacheService.getScriptCache().put(rateLimitKey(email, phone), "1", 60);
}

function rateLimitKey(email, phone) {
  return "enq_" + normalizeRateKey(email) + "_" + normalizeRateKey(phone);
}

function normalizeRateKey(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9+@.]/g, "");
}

function logBotRejection(ip, reason) {
  try {
    var sheet = getOrCreateSheet("BotLogs");
    ensureHeaders(sheet, BOTLOG_HEADERS);
    sheet.appendRow([ip || "unknown", reason, new Date().toISOString()]);
  } catch (e) {
    Logger.log("Bot log failed: " + e);
  }
}

function submitBooking(body) {
  var area = String(body.area || "").trim();
  var pickupDate = String(body.pickupDate || "").trim();
  var returnDate = String(body.returnDate || "").trim();
  var name = String(body.name || "").trim();
  var phone = String(body.phone || "").trim();

  if (!area) throw new Error("Pickup area is required");
  if (!pickupDate) throw new Error("Pickup date is required");
  if (!returnDate) throw new Error("Return date is required");
  if (!name || name.length < 2) throw new Error("Name is required");
  if (!phone || phone.length < 8) throw new Error("Valid phone is required");

  var sheet = getOrCreateSheet("Bookings");
  ensureHeaders(sheet, BOOKING_HEADERS);
  var createdAt = new Date().toISOString();
  var id = generateBookingId(sheet, createdAt);
  sheet.appendRow([id, area, pickupDate, returnDate, name, phone, "New", createdAt]);

  try {
    var notifyEmail = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL") || "business@omgananayaka.in";
    MailApp.sendEmail({
      to: notifyEmail,
      subject: "KD Captain Booking — " + name + " — " + area,
      htmlBody: "<p><strong>ID:</strong> " + escapeHtml(id) + "</p>" +
        "<p><strong>Name:</strong> " + escapeHtml(name) + "</p>" +
        "<p><strong>Phone:</strong> " + escapeHtml(phone) + "</p>" +
        "<p><strong>Area:</strong> " + escapeHtml(area) + "</p>" +
        "<p><strong>Pickup:</strong> " + escapeHtml(pickupDate) + "</p>" +
        "<p><strong>Return:</strong> " + escapeHtml(returnDate) + "</p>" +
        "<p><em>Received: " + createdAt + "</em></p>"
    });
  } catch (mailErr) {
    Logger.log("Booking email failed: " + mailErr);
  }

  return { success: true, id: id, message: "Booking request received. KD Captain will confirm your scooty shortly.", createdAt: createdAt };
}

function listBookings(params) {
  params = params || {};
  var page = Math.max(1, parseInt(params.page, 10) || 1);
  var limit = Math.min(100, Math.max(1, parseInt(params.limit, 10) || 20));
  var search = String(params.search || "").trim().toLowerCase();
  var status = String(params.status || "").trim();
  var dateFrom = String(params.dateFrom || "").trim();

  var sheet = getOrCreateSheet("Bookings");
  ensureHeaders(sheet, BOOKING_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return { items: [], total: 0, page: page, limit: limit };

  var values = readSheetRows(sheet, 2, BOOKING_HEADERS.length);
  var items = values.map(rowToBooking).filter(Boolean);

  if (status) items = items.filter(function (item) { return String(item.status).toLowerCase() === status.toLowerCase(); });
  if (dateFrom) {
    var fromTs = Date.parse(dateFrom);
    if (!isNaN(fromTs)) items = items.filter(function (item) { return Date.parse(item.createdAt) >= fromTs; });
  }
  if (search) {
    items = items.filter(function (item) {
      var haystack = [item.id, item.area, item.name, item.phone, item.pickupDate, item.returnDate].join(" ").toLowerCase();
      return haystack.indexOf(search) !== -1;
    });
  }

  items.sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); });
  var total = items.length;
  var start = (page - 1) * limit;
  return { items: items.slice(start, start + limit), total: total, page: page, limit: limit };
}

function updateBooking(id, status) {
  var bookingId = String(id || "").trim();
  var nextStatus = String(status || "").trim();
  if (!bookingId) throw new Error("Booking id is required");
  if (BOOKING_STATUSES.indexOf(nextStatus) === -1) throw new Error("Invalid booking status");

  var sheet = getOrCreateSheet("Bookings");
  ensureHeaders(sheet, BOOKING_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("Booking not found");

  var values = readSheetRows(sheet, 2, BOOKING_HEADERS.length);
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === bookingId) {
      sheet.getRange(i + 2, 7).setValue(nextStatus);
      return { success: true, booking: rowToBooking(sheet.getRange(i + 2, 1, i + 2, BOOKING_HEADERS.length).getValues()[0]) };
    }
  }
  throw new Error("Booking not found");
}

function rowToBooking(row) {
  if (!row || !row.length) return null;
  var id = String(row[0] || "").trim();
  if (!id) return null;
  return {
    id: id,
    area: String(row[1] || "").trim(),
    pickupDate: String(row[2] || "").trim(),
    returnDate: String(row[3] || "").trim(),
    name: String(row[4] || "").trim(),
    phone: String(row[5] || "").trim(),
    status: String(row[6] || "New").trim(),
    createdAt: normalizeTimestamp(row[7])
  };
}

function generateBookingId(sheet, createdAt) {
  var date = new Date(createdAt);
  var prefix = "BKG-" + Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyyMMdd") + "-";
  var lastRow = sheet.getLastRow();
  var maxSeq = 0;
  if (lastRow >= 2) {
    readSheetRows(sheet, 2, 1).forEach(function (row) {
      var id = String(row[0] || "");
      if (id.indexOf(prefix) === 0) {
        var seq = parseInt(id.slice(prefix.length), 10);
        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    });
  }
  return prefix + padNumber(maxSeq + 1, 4);
}

function readFleetPayload() {
  return { items: readFleetCards(false), source: "google-sheets-live", updatedAt: new Date().toISOString() };
}

function readFleetCards(includeInactive) {
  var sheet = getOrCreateSheet("FleetCards");
  ensureHeaders(sheet, FLEET_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    writeFleetCards(DEFAULT_FLEET);
    return filterFleetItems(DEFAULT_FLEET.slice(), includeInactive);
  }
  var values = readSheetRows(sheet, 2, FLEET_HEADERS.length);
  var items = values.map(rowToFleet).filter(function (item) { return !!item; });
  items.sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });
  if (!items.length) return filterFleetItems(DEFAULT_FLEET.slice(), includeInactive);
  return filterFleetItems(items, includeInactive);
}

function filterFleetItems(items, includeInactive) {
  if (includeInactive) return items;
  return items.filter(function (item) {
    return item.active !== false && String(item.active).toLowerCase() !== "no";
  });
}

function writeFleetCards(items) {
  var sheet = getOrCreateSheet("FleetCards");
  ensureHeaders(sheet, FLEET_HEADERS);
  var rows = (items || []).map(function (item, index) {
    return [
      String(item.id || ("fleet-" + (index + 1))).trim(),
      String(item.name || "").trim(),
      String(item.category || "electric").trim(),
      String(item.badge || "").trim(),
      String(item.imageUrl || "assets/images/scooter-classic.svg").trim(),
      Number(item.dailyPrice) || 0,
      Number(item.weeklyPrice) || 0,
      Number(item.monthlyPrice) || 0,
      Number(item.hourlyPrice) || 0,
      typeof item.specs === "string" ? item.specs : JSON.stringify(item.specs || []),
      String(item.description || "").trim(),
      item.active === false || String(item.active).toLowerCase() === "no" ? "no" : "yes",
      item.featured ? "yes" : "no",
      Number(item.sortOrder) || index + 1
    ];
  });
  writeSheetRows(sheet, 2, FLEET_HEADERS.length, rows);
  return readFleetCards(true);
}

function rowToFleet(row) {
  if (!row || !row.length) return null;
  var id = String(row[0] || "").trim();
  if (!id) return null;
  var specs = [];
  try { specs = JSON.parse(String(row[9] || "[]")); } catch (e) { specs = []; }
  return {
    id: id,
    name: String(row[1] || "").trim(),
    category: String(row[2] || "electric").trim(),
    badge: String(row[3] || "").trim(),
    imageUrl: String(row[4] || "").trim(),
    dailyPrice: Number(row[5]) || 0,
    weeklyPrice: Number(row[6]) || 0,
    monthlyPrice: Number(row[7]) || 0,
    hourlyPrice: Number(row[8]) || 0,
    specs: specs,
    description: String(row[10] || "").trim(),
    active: String(row[11] || "yes").toLowerCase() !== "no",
    featured: String(row[12] || "").toLowerCase() === "yes",
    sortOrder: Number(row[13]) || 0
  };
}

function setupKdCaptainSheets() {
  writeSettings(DEFAULT_SETTINGS);

  var migratedCards = migrateFromLegacySheet1();
  var cards = migratedCards && migratedCards.length ? migratedCards : DEFAULT_CARDS;
  writePricingCards(cards);

  var enquiriesSheet = getOrCreateSheet("Enquiries");
  migrateLegacyEnquiries(enquiriesSheet);
  ensureHeaders(enquiriesSheet, ENQUIRY_HEADERS);

  ensureHeaders(getOrCreateSheet("BotLogs"), BOTLOG_HEADERS);

  var bookingsSheet = getOrCreateSheet("Bookings");
  ensureHeaders(bookingsSheet, BOOKING_HEADERS);

  writeFleetCards(DEFAULT_FLEET);

  Logger.log(JSON.stringify({
    success: true,
    cards: cards.length,
    fleet: DEFAULT_FLEET.length,
    settings: Object.keys(DEFAULT_SETTINGS).length,
    sheets: ["WebsiteSettings", "PricingCards", "Enquiries", "Bookings", "FleetCards", "BotLogs"]
  }));

  return { cards: cards, fleet: DEFAULT_FLEET, settings: DEFAULT_SETTINGS };
}

function ensureHeaders(sheet, headers) {
  var current = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  var needs = headers.some(function (h, i) {
    return String(current[i] || "").toLowerCase() !== h.toLowerCase();
  });
  if (needs) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
}

function getOrCreateSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  return sheet;
}

function normalizeTimestamp(value) {
  if (value instanceof Date) return value.toISOString();
  var text = String(value || "").trim();
  if (!text) return new Date().toISOString();
  var parsed = Date.parse(text);
  if (!isNaN(parsed)) return new Date(parsed).toISOString();
  return text;
}

function padNumber(num, width) {
  var str = String(num);
  while (str.length < width) str = "0" + str;
  return str;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
