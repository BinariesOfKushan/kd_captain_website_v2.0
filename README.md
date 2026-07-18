# KD Captain — Kolkata EV Rentals

Production-ready static website for **KD Captain**, an affordable electric and petrol scooty rental service in Kolkata.

**Repository:** [github.com/BinariesOfKushan/seekho2wheeler_website](https://github.com/BinariesOfKushan/seekho2wheeler_website)

## Project Overview

KD Captain is a lightweight, mobile-first marketing and booking site built with vanilla HTML, CSS, and JavaScript. It showcases fleet options, transparent pricing, service areas, FAQs, and contact information — optimized for fast loading and easy deployment on Vercel.

## Features

- **7-page static site** — Home, About, Fleet, Pricing, FAQ, Contact, Admin
- **Dynamic pricing** — Prices loaded live from [EV-RIDER Google Sheet](https://docs.google.com/spreadsheets/d/1WFYBRBkz8iT__LfiSb05dZmqIpT_-LR6Gqqj3cksyGw/edit) — no redeploy needed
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
EV_RENTAL/   (seekho2wheeler_website)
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

**Vercel env vars (required for admin + contact form):**
- `GOOGLE_SHEETS_WEB_APP_URL` — Apps Script deployment URL
- `ADMIN_PASSWORD` — admin panel password (must match Apps Script `ADMIN_KEY`)

**Local dev:** copy `.env.example` to `.env`, fill in values, then `npm start` (port 3000)

## Local Development

No build step required. For full functionality (contact form, admin, dynamic pricing API), use the Node dev server:

```bash
cp .env.example .env
# Edit .env with your Apps Script URL and admin password
npm start
```

Open `http://localhost:3000`. Static-only servers (`npx serve`, Python `http.server`) will not run `/api/*` routes.

For static preview only (no API):

```bash
npx serve .
```

## Deployment Instructions

### Vercel

1. Sign in at [vercel.com](https://vercel.com) and click **Add New Project**.
2. Import the GitHub repository **seekho2wheeler_website**.
3. Framework preset: **Other** (static site — no build command).
4. Output directory: `.` (project root).
5. Deploy.

`vercel.json` is included for clean URLs, security headers, and long-term asset caching.

### Post-deploy checklist

- Update canonical URLs and `sitemap.xml` if using a custom domain other than `kdcaptain.in`
- Ensure your Google Sheet stays published to the web
- Deploy Apps Script and set `GOOGLE_SHEETS_WEB_APP_URL` in Vercel — see [docs/GOOGLE_SHEETS_SETUP.md](docs/GOOGLE_SHEETS_SETUP.md)

## Contact

| Channel | Details |
|---------|---------|
| Phone | +91 79801 08587 |
| WhatsApp | [wa.me/917980108587](https://wa.me/917980108587) |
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
