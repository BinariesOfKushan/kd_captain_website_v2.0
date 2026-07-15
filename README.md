# KD Rider — Kolkata EV Rentals

Production-ready static website for **KD Rider**, an affordable electric and petrol scooty rental service in Kolkata.

**Repository:** [github.com/r-swetha1473/EV_RENTAL](https://github.com/r-swetha1473/EV_RENTAL)

## Project Overview

KD Rider is a lightweight, mobile-first marketing and booking site built with vanilla HTML, CSS, and JavaScript. It showcases fleet options, transparent pricing, service areas, FAQs, and contact information — optimized for fast loading and easy deployment on Vercel.

## Features

- **7-page static site** — Home, About, Fleet, Pricing, FAQ, Contact, Admin
- **Dynamic pricing** — Prices loaded live from [Google Sheets](https://docs.google.com/spreadsheets/d/e/2PACX-1vTmzsBHDDoZuh7eqJZD4tr2ewFEKGm6bQgJlntOR1P4SNMQ7crHz2_i5Hjro8n7wtJHbldcEdQzhix_/pubhtml?gid=0&single=true) — no redeploy needed
- **Admin panel** — Update monthly, weekly, daily, and 2-hour prices without a database
- **Electric & petrol fleet** — Separate categories for EV and petrol scooters
- **Mobile navigation** — Sticky header, overlay menu, floating CTA
- **Call & WhatsApp** — One-tap contact buttons with details from KD Captain
- **Performance** — SVG assets, lazy loading, GPU-accelerated CSS animations
- **SEO** — Meta tags, Open Graph, canonical URLs, `robots.txt`, `sitemap.xml`
- **PWA-ready** — Web app manifest with theme colors
- **Accessible** — Skip links, ARIA labels, reduced-motion support

## Folder Structure

```
EV_RENTAL/
├── index.html
├── about.html
├── fleet.html
├── pricing.html
├── faq.html
├── contact.html
├── admin.html
├── google-apps-script/
│   └── pricing-api.gs      # Apps Script for sheet read/write
├── docs/
│   └── GOOGLE_SHEETS_SETUP.md
├── api/
│   └── pricing.js          # Proxies Google Sheets API
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   ├── main.js
│   ├── config.js           # Contact details
│   ├── pricing.js          # Dynamic price loader
│   └── admin.js            # Admin panel logic
├── assets/
│   ├── images/
│   ├── icons/
│   └── logos/
├── robots.txt
├── sitemap.xml
├── manifest.json
├── vercel.json
└── README.md
```

## Pricing Management

Pricing lives in **Google Sheets** — no `pricing.json`, no database, no redeploy after setup.

| Action | How |
|--------|-----|
| **Website reads prices** | Published CSV (`js/pricing.js`) — auto-refresh every 5 min |
| **Admin saves prices** | `POST /api/pricing` → Google Apps Script → writes sheet |
| **Fallback** | Built-in defaults if sheet is down + warning in admin |

**Setup guide:** [docs/GOOGLE_SHEETS_SETUP.md](docs/GOOGLE_SHEETS_SETUP.md)

**Vercel env vars (required for admin Save):**
- `GOOGLE_SHEETS_WEB_APP_URL` — Apps Script deployment URL
- `ADMIN_PASSWORD` — admin panel password (default: `kdrider2026`)

**Local dev:** copy `.env.example` to `.env`, then `npm start`

## Local Development

No build step required. Serve the project root with any static file server:

```bash
# Python
python -m http.server 8080

# Node (npx)
npx serve .
```

Open `http://localhost:8080`. Pricing loads from Google Sheets (fallback to defaults if unavailable).

For local dev with API proxy, use:

```bash
npm start
```

## Deployment Instructions

### Vercel

1. Sign in at [vercel.com](https://vercel.com) and click **Add New Project**.
2. Import the GitHub repository **EV_RENTAL**.
3. Framework preset: **Other** (static site — no build command).
4. Output directory: `.` (project root).
5. Deploy.

`vercel.json` is included for clean URLs, security headers, and long-term asset caching.

### Post-deploy checklist

- Update canonical URLs and `sitemap.xml` if using a custom domain other than `kdrider.in`
- Ensure your Google Sheet stays published to the web
- Deploy Apps Script and set `GOOGLE_SHEETS_WEB_APP_URL` in Vercel — see [docs/GOOGLE_SHEETS_SETUP.md](docs/GOOGLE_SHEETS_SETUP.md)

## Contact

| Channel | Details |
|---------|---------|
| Phone | +91 88501 14685 |
| WhatsApp | [wa.me/918850114685](https://wa.me/918850114685) |
| Email | business@omgananayaka.in |

## Tech Stack

| Layer | Technology |
|-------|------------|
| Markup | HTML5 |
| Styles | CSS3 (custom properties, Grid, Flexbox) |
| Scripts | Vanilla JavaScript |
| API | Vercel serverless functions |
| Fonts | Google Fonts (Kumbh Sans, Caveat) |
| Hosting | Vercel (recommended) |

## License

MIT License — see [LICENSE](LICENSE).
