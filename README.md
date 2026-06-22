# VoltRide — South Kolkata EV Rentals

Production-ready static website for **VoltRide**, an affordable electric scooty rental service in South Kolkata.

**Repository:** [github.com/r-swetha1473/EV_RENTAL](https://github.com/r-swetha1473/EV_RENTAL)

## Project Overview

VoltRide is a lightweight, mobile-first marketing and booking site built with vanilla HTML, CSS, and JavaScript. It showcases fleet options, transparent pricing, service areas, FAQs, and contact information — optimized for fast loading and easy deployment.

**Live site:** Deploy via [Vercel](https://vercel.com) (see below).

## Features

- **6-page static site** — Home, About, Fleet, Pricing, FAQ, Contact
- **BikeKit-inspired design** — VoltRide brand colors, card patterns, scroll animations
- **Animated page heroes** — SVG illustrations with CSS-only motion on inner pages
- **Mobile navigation** — Sticky header, overlay menu, floating CTA
- **Performance** — SVG assets, lazy loading, GPU-accelerated CSS animations
- **SEO** — Meta tags, Open Graph, canonical URLs, `robots.txt`, `sitemap.xml`, JSON-LD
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
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   └── main.js
├── assets/
│   ├── images/
│   │   └── heroes/          # Page-specific hero SVGs
│   ├── icons/
│   └── logos/
├── robots.txt
├── sitemap.xml
├── manifest.json
├── vercel.json
└── README.md
```

## Local Development

No build step required. Serve the project root with any static file server:

```bash
# Python
python -m http.server 8080

# Node (npx)
npx serve .
```

Open `http://localhost:8080` in your browser.

## Deployment Instructions

### GitHub

This project is hosted at `r-swetha1473/EV_RENTAL` on the `main` branch.

### Vercel

1. Sign in at [vercel.com](https://vercel.com) and click **Add New Project**.
2. Import the GitHub repository **EV_RENTAL**.
3. Framework preset: **Other** (static site — no build command).
4. Output directory: `.` (project root).
5. Deploy.

`vercel.json` is included for clean URLs, security headers, and long-term asset caching.

### Post-deploy checklist

- Update canonical URLs and `sitemap.xml` if using a custom domain other than `voltride.in`
- Replace placeholder social links (`#`) with real profile URLs
- Connect contact/booking forms to a backend or form service (Formspree, Netlify Forms, etc.)

## Tech Stack

| Layer | Technology |
|-------|------------|
| Markup | HTML5 |
| Styles | CSS3 (custom properties, Grid, Flexbox) |
| Scripts | Vanilla JavaScript (ES5-compatible IIFE) |
| Fonts | Google Fonts (Kumbh Sans, Caveat) |
| Hosting | Vercel (recommended) |

## License

MIT License — see [LICENSE](LICENSE).
