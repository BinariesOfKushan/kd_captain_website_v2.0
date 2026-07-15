/**
 * KD Rider — Google Sheets Pricing API
 *
 * SETUP:
 * 1. Open your pricing Google Sheet
 * 2. Extensions → Apps Script → paste this file
 * 3. Set ADMIN_KEY in Project Settings → Script properties (key: ADMIN_KEY)
 * 4. Deploy → New deployment → Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL → set as GOOGLE_SHEETS_WEB_APP_URL in Vercel
 *
 * SHEET FORMAT (Sheet1):
 *   Row 1: monthly | weekly | daily | shortRide
 *   Row 2: 6500    | 2500   | 299   | 150
 */

var HEADERS = ["monthly", "weekly", "daily", "shortRide"];

function doGet(e) {
  try {
    var data = readPricing();
    return jsonResponse(data);
  } catch (err) {
    return jsonResponse({ error: String(err.message || err) });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var expected = PropertiesService.getScriptProperties().getProperty("ADMIN_KEY") || "kdrider2026";

    if (!body.adminKey || body.adminKey !== expected) {
      return jsonResponse({ error: "Unauthorized" });
    }

    var pricing = validatePricing(body);
    writePricing(pricing);
    var saved = readPricing();

    return jsonResponse({
      success: true,
      data: {
        monthly: saved.monthly,
        weekly: saved.weekly,
        daily: saved.daily,
        shortRide: saved.shortRide
      },
      updatedAt: saved.updatedAt,
      source: "google-sheets"
    });
  } catch (err) {
    return jsonResponse({ error: String(err.message || err) });
  }
}

function readPricing() {
  var sheet = getSheet();
  ensureHeaders(sheet);

  var values = sheet.getRange(2, 1, 1, 4).getValues()[0];
  var result = {
    monthly: Number(values[0]),
    weekly: Number(values[1]),
    daily: Number(values[2]),
    shortRide: Number(values[3]),
    source: "google-sheets",
    fetchedAt: new Date().toISOString(),
    updatedAt: sheet.getRange(2, 5).getValue() || new Date().toISOString()
  };

  HEADERS.forEach(function (key, i) {
    if (isNaN(result[key]) || result[key] < 0) {
      throw new Error("Invalid value for " + key);
    }
  });

  return result;
}

function writePricing(pricing) {
  var sheet = getSheet();
  ensureHeaders(sheet);

  sheet.getRange(2, 1, 1, 4).setValues([[
    pricing.monthly,
    pricing.weekly,
    pricing.daily,
    pricing.shortRide
  ]]);

  var updatedAt = new Date().toISOString();
  sheet.getRange(2, 5).setValue(updatedAt);
  sheet.getRange(1, 5).setValue("updatedAt");
}

function ensureHeaders(sheet) {
  var headers = sheet.getRange(1, 1, 1, 4).getValues()[0];
  var needsHeaders = HEADERS.some(function (h, i) {
    return String(headers[i] || "").toLowerCase() !== h.toLowerCase();
  });

  if (needsHeaders) {
    sheet.getRange(1, 1, 1, 5).setValues([["monthly", "weekly", "daily", "shortRide", "updatedAt"]]);
  }
}

function validatePricing(body) {
  var pricing = {
    monthly: Number(body.monthly),
    weekly: Number(body.weekly),
    daily: Number(body.daily),
    shortRide: Number(body.shortRide)
  };

  HEADERS.forEach(function (key) {
    if (isNaN(pricing[key]) || pricing[key] < 0) {
      throw new Error("Invalid pricing value for " + key);
    }
  });

  return pricing;
}

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Sheet1") || ss.getSheets()[0];
  if (!sheet) throw new Error("No sheet found");
  return sheet;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
