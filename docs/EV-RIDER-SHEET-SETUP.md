# EV-RIDER Sheet Setup — KD Captain

**Your sheet:** [EV-RIDER Google Sheet](https://docs.google.com/spreadsheets/d/1WFYBRBkz8iT__LfiSb05dZmqIpT_-LR6Gqqj3cksyGw/edit)

I can't edit your sheet directly from here. Use **one** of the options below.

---

## Option A — Automatic (recommended)

1. Open your sheet → **Extensions → Apps Script**
2. Paste the full code from `google-apps-script/pricing-api.gs`
3. Select function **`setupKdCaptainSheets`** in the dropdown → click **Run ▶**
4. Authorize when prompted
5. A new tab **`PricingCards`** appears with 4 cards (prices migrated from Sheet1: 6500 / 2500 / 299 / 150)
6. **Deploy → New deployment → Web app** (Execute as Me, Anyone)
7. Copy the new Web App URL → put in `.env` as `GOOGLE_SHEETS_WEB_APP_URL`

> **Important:** The Apps Script must be attached to **this** spreadsheet (`1WFYBRBkz8iT...`), not the old published sheet.

---

## Option B — Import CSV

1. Open your sheet
2. **File → Import → Upload**
3. Choose `docs/templates/PricingCards-EV-RIDER.csv`
4. **Insert new sheet** → rename tab to **`PricingCards`**
5. Deploy Apps Script (same as Option A step 6–7)

---

## Option C — Copy-paste into PricingCards tab

Create a tab named **`PricingCards`** and paste:

| key | title | price | duration | description | features | buttonText | buttonLink | featured | active | sortOrder |
|-----|-------|------:|----------|-------------|----------|------------|------------|----------|--------|----------|
| monthly | Monthly Plan | 6500 | 30 Days | Maximum savings for long-term riders. | Best monthly rate\|Priority booking\|Dedicated support | Book Now | contact.html | no | yes | 1 |
| weekly | Weekly Plan | 2500 | 7 Days | Best for regular commuters. | Flexible pickup\|Helmet included\|Roadside assist | Book Now | contact.html | no | yes | 2 |
| daily | Daily Rental | 299 | 1 Day | Most popular — full-day access across Kolkata. | Electric or petrol\|Free hub swap\|Priority support | Book Now | contact.html | yes | yes | 3 |
| shortRide | Quick Ride | 150 | 2 Hours | Quick errands and short hops. | Any available scooty\|Helmet included\|Easy pickup | Book Now | contact.html | no | yes | 4 |

---

## Your current Sheet1 (legacy)

Row 1: `monthly | weekly | daily | shortRide | updatedAt | …`  
Row 2: `6500 | 2500 | 299 | 150 | …`

This layout is fine for migration. The new **`PricingCards`** tab is what the website uses.

---

## After setup

1. Update `.env`:
   ```env
   GOOGLE_SHEETS_WEB_APP_URL=<new deployment URL from THIS sheet>
   ADMIN_PASSWORD=kdrider2026
   ```
2. `npm start` → test admin Save
3. Share sheet **Editor** access with your Google account running Apps Script
