# Bagdad Curtains & Decorations

Bagdad Curtains & Decorations is an independent shop in Al Mamourah, Ras Al Khaimah. Visitors can compare curtains, blinds and seating, explore room ideas and contact the shop by phone or WhatsApp.

## Pages

| Page | File |
| --- | --- |
| Home | [index.html](index.html) |
| Services | [services.html](services.html) |
| Custom curtains | [services/custom-curtains.html](services/custom-curtains.html) |
| Blinds | [services/blinds.html](services/blinds.html) |
| Sofas & reupholstery | [services/sofas-reupholstery.html](services/sofas-reupholstery.html) |
| Interior design | [services/interior-design.html](services/interior-design.html) |
| How it works | [how-it-works.html](how-it-works.html) |
| Style inspiration | [style-inspiration.html](style-inspiration.html) |
| About | [about.html](about.html) |
| FAQ & enquiries | [faq.html](faq.html) |
| Contact | [contact.html](contact.html) |

## Before sharing

- **The owner has not yet confirmed WhatsApp on 052 949 5448.** Check that calls and messages reach the shop. On a phone, open each service link and check its prefilled message.
- Confirm the address on Muntaser Road and the [Google Maps destination](https://www.google.com/maps/search/?api=1&query=Bagdad%20Curtains%20%26%20Decorations&query_place_id=ChIJXdwvalFx9j4RdXionMtNsI8) with the owner.
- Ask the owner to check the service descriptions, room photographs and closing rating. Visitors contact the shop directly for opening times.
- Review the [link preview](images/whatsapp-preview.jpg) and repeat the mobile checks on the deployed site.

## Deploy on Vercel

Import the GitHub repository with its root as the project directory. Choose **Other** for the framework, leave install and build commands empty and set the output directory to `.`. [vercel.json](vercel.json) sets the static routing and response headers. [.vercelignore](.vercelignore) excludes documentation, QA, maintenance scripts and local reports.

The configured origin is `https://bagdad-curtains.vercel.app`. Home uses `/`. Other pages keep their `.html` paths, including the four pages under `services/`. The [404 page](404.html) uses root-relative links and assets so it works on nested paths. It carries `noindex` and stays out of the [sitemap](sitemap.xml).

### Change the site origin

Run the following command from the repository root with the new HTTP or HTTPS origin. Leave out credentials, paths, query strings and fragments.

```sh
node scripts/set-site-url.mjs https://example.com
```

The script reads the current origin from the canonical link in `index.html`. It updates all HTML files, including the service pages and the 404, plus `robots.txt`, `sitemap.xml` and this README. Repeating the command with the same origin leaves the files unchanged. Redeploy after changing the origin.

## Mobile loading

- Each page preloads its hero WebP at high priority. Home switches from a portrait to a wide photograph at 768 pixels.
- Images include alt text, dimensions and explicit responsive sizes. Smaller WebPs cover the narrow process portraits, service list and gallery. Below the hero, photos load lazily and decode asynchronously.
- [site.css](site.css) contains all styles, including the palette and both local WOFF2 fonts. Both faces preload and use `font-display: swap`. The browser defers [site.js](site.js).
- HTML, CSS and JavaScript revalidate on each visit. Images, fonts and the icon have a one-year cache lifetime. Give replacement assets new filenames and update the corresponding links and preloads.

## Local verification

Use Node.js, Chrome, Hallmark and Python 3 with Pillow and NumPy. The local `qa/node_modules` link supplies `playwright-core`, `puppeteer-core`, `lighthouse` and `chrome-launcher`. In a fresh clone, install those packages under `qa/` or link an existing installation. [qa/server.mjs](qa/server.mjs) chooses Chrome and accepts a `CHROME_PATH` override.

Run these commands from the repository root.

```sh
node qa/sloplint.mjs
node qa/check.mjs
node qa/hero-contrast.mjs
node qa/hero-brightness.mjs
python3 qa/contrast.py
node qa/shots.mjs
node qa/lh.mjs
```

Each browser check starts and stops a local server. Layout, navigation, contacts and metadata checks cover all 11 pages and the 404 at 360, 390 and 430 pixels. Photo checks cover seven widths from 360 through 1920 pixels. Opening screenshots at 390 × 844 go to `qa/reports/shots/`.

Lighthouse runs one mobile audit at a time in a single Chrome session. Each audit clears site data and the browser cache. Local results go to `lighthouse/` and `lighthouse-summary.md`. After deployment, run `node qa/lh.mjs --live` to check the configured origin and save a separate summary in `lighthouse/live/`.
