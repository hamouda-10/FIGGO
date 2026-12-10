# FIGGO

Arabic RTL single-page store for FIGGO, a street-culture vinyl figurine brand.
Vanilla HTML/CSS/JS, no build step, no framework, no dependencies.

Live site: https://figgo-street.pages.dev

## Pages

- `index.html` - the storefront: hero wordmark, four figurine sets (far, kai, oni, rin), scroll-driven scene.
- `shop.html` - the catalogue and cart page.
- `data.js` - product data (names, prices in EGP, sizes, copy).
- `figgo.js` - all interaction: scene choreography, cart, language and layout logic.
- `fonts/fonts.css` + `fonts/*.woff2` - self-hosted IBM Plex Sans Arabic, Aref Ruqaa, Barlow Condensed and Archivo.
- `assets/*.webp` - figurine art and the far-background plate.

## Run locally

Any static server works, for example:

    python3 -m http.server 8080

Then open http://localhost:8080/.

## Deploy

Deployed to Cloudflare Pages as a direct upload of this directory (project `figgo-street`).
Any static host works, since there is nothing to build.
