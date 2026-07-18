# Google Sheets Setup — KD Captain

**EV-RIDER sheet:** https://docs.google.com/spreadsheets/d/1WFYBRBkz8iT__LfiSb05dZmqIpT_-LR6Gqqj3cksyGw/edit  
**Setup guide:** [`docs/EV-RIDER-SHEET-SETUP.md`](EV-RIDER-SHEET-SETUP.md)

## Sheets

### PricingCards (website pricing cards)

**Import template:** [`docs/templates/PricingCards-template.csv`](templates/PricingCards-template.csv)

In Google Sheets: **File → Import → Upload** → select the CSV → **Replace current sheet** or **Insert new sheet** → name the tab **`PricingCards`**.

| key | title | price | duration | description | features | buttonText | buttonLink | featured | active | sortOrder |
|-----|-------|------:|---------|-------------|----------|------------|------------|----------|--------|----------|
| monthly | Monthly Plan | 6500 | 30 Days | Maximum savings… | Best monthly rate\|Priority booking | Book Now | contact.html | no | yes | 1 |

- **features** use `|` between items
- **featured** = `yes` for highlighted card
- **active** = `yes` to show on website

### Enquiries (contact form submissions)

Auto-created when a visitor submits the contact form. Columns: `timestamp`, `name`, `phone`, `email`, `message`.

## Apps Script

1. Open your Google Sheet → **Extensions → Apps Script**
2. Paste `google-apps-script/pricing-api.gs`
3. **Project Settings → Script properties:**
   - `ADMIN_KEY` = your admin password (default: `kdcaptain2026`)
   - `NOTIFY_EMAIL` = `business@omgananayaka.in` (optional email alerts)
4. **Deploy → New deployment → Web app** (Execute as Me, Access Anyone)
5. Copy Web App URL

## Environment variables (Vercel / `.env`)

```env
GOOGLE_SHEETS_WEB_APP_URL=https://script.google.com/macros/s/YOUR_ID/exec
ADMIN_PASSWORD=kdcaptain2026
```

Run `npm start` locally (not `npx serve`).

## API endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/pricing` | GET | Fetch pricing cards |
| `/api/pricing` | POST | Save cards (header `X-Admin-Key`) |
| `/api/contact` | POST | Submit contact enquiry |

## Data flow

- **Website** reads live cards via Apps Script `doGet`
- **Admin** saves cards via `POST /api/pricing` with verification
- **Contact form** stores enquiries in **Enquiries** sheet + optional email
