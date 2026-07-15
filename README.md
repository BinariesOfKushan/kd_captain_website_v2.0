# KD Rider — Kolkata EV Rentals

Production-ready static website for **KD Rider**, an affordable electric and petrol scooty rental service in Kolkata.

**Repository:** [github.com/r-swetha1473/EV_RENTAL](https://github.com/r-swetha1473/EV_RENTAL)

## Project Overview

KD Rider is a lightweight, mobile-first marketing and booking site built with vanilla HTML, CSS, and JavaScript. It showcases fleet options, transparent pricing, service areas, FAQs, and contact information — optimized for fast loading and easy deployment on Vercel.

## Features

- **7-page static site** — Home, About, Fleet, Pricing, FAQ, Contact, Admin
- **Dynamic pricing** — Prices loaded from `pricing.json` via `/api/pricing` on Vercel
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
├── pricing.json
├── api/
│   └── pricing.js          # Vercel serverless GET/POST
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

Default prices are stored in `pricing.json`:

```json
{
  "monthly": 6500,
  "weekly": 2500,
  "daily": 299,
  "shortRide": 150
}
```

1. Open `/admin.html` in your browser.
2. Enter the admin password (default: `kdrider2026`).
3. Update prices and save — the site reflects changes immediately.

On Vercel, set `GITHUB_TOKEN` (with repo write access) to persist admin updates to `pricing.json` via the GitHub API. Without it, POST saves work only for the current serverless instance; GET still serves `pricing.json` from the repo.

## Local Development

No build step required. Serve the project root with any static file server:

```bash
# Python
python -m http.server 8080

# Node (npx)
npx serve .
```

Open `http://localhost:8080`. Pricing loads from `pricing.json` when the API is unavailable.

For full API testing locally, use the Vercel CLI:

```bash
npx vercel dev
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
- Change the default admin password in `js/admin.js`
- Optionally set `GITHUB_TOKEN` for persistent pricing updates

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
