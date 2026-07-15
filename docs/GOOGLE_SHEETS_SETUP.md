# Google Sheets Pricing Setup — KD Rider

Connect your KD Rider website and admin panel to **Google Sheets** for live pricing — no `pricing.json`, no redeploy, no database.

**Published sheet:** [EV-RIDER Sheet](https://docs.google.com/spreadsheets/d/e/2PACX-1vTmzsBHDDoZuh7eqJZD4tr2ewFEKGm6bQgJlntOR1P4SNMQ7crHz2_i5Hjro8n7wtJHbldcEdQzhix_/pubhtml?gid=0&single=true)

---

## Step 1 — Verify the Google Sheet

Ensure **Sheet1** has this layout:

| monthly | weekly | daily | shortRide | updatedAt |
|--------:|-------:|------:|----------:|-----------|
| 6500    | 2500   | 299   | 150       | (auto)    |

Row 1 = headers. Row 2 = prices.

---

## Step 2 — Publish to web (website reads CSV)

1. **File → Share → Publish to web**
2. Select **Sheet1**, format **CSV**
3. Click **Publish**

CSV URL is configured in `js/config.js`.

---

## Step 3 — Add Apps Script (admin Save writes to sheet)

1. **Extensions → Apps Script**
2. Paste code from `google-apps-script/pricing-api.gs`
3. **Project Settings → Script properties** → add:
   - `ADMIN_KEY` = your admin password (default: `kdrider2026`)

---

## Step 4 — Deploy Web App

1. **Deploy → New deployment → Web app**
2. Execute as: **Me**, Access: **Anyone**
3. Copy the **Web App URL**

---

## Step 5 — Vercel environment variables

| Variable | Value |
|----------|--------|
| `GOOGLE_SHEETS_WEB_APP_URL` | Apps Script Web App URL |
| `ADMIN_PASSWORD` | Same as `ADMIN_KEY` |

Redeploy once after adding env vars.

### Local dev

```env
GOOGLE_SHEETS_WEB_APP_URL=https://script.google.com/macros/s/YOUR_ID/exec
ADMIN_PASSWORD=kdrider2026
```

Then run `npm start` (not `npx serve`) and open http://localhost:3000/admin.html

---

## How it works

- **Website** (`js/pricing.js`) → reads **live sheet** via Apps Script `doGet` (primary), then `/api/pricing`, then published CSV
- **Admin Save** → `POST /api/pricing` → Apps Script → writes Google Sheet → **read-back verification** before success
- **Fallback** → defaults if all sources unavailable + warning in admin
- **No `pricing.json`** — pricing is stored only in Google Sheets

---

## Test

1. Open Apps Script URL in browser → JSON with prices
2. `/admin.html` → change price → Save → success toast
3. Homepage reflects new price within seconds
