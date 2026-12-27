# Cichy Atelier

An architecture portfolio with a bilingual project gallery and a guided walk through a four-room interior.

## Live demo

[Open the public demo](https://cichyatelier.zevoristudio.pl/) · [Screenshots](#screenshots)

Switch languages and open a project to see the pre-rendered pages.

## Technologies

WordPress · PHP · React · TypeScript · Three.js · Vite · Blender

## Features

- Eight pre-rendered pages covering two languages
- Room selection through scrolling, keyboard controls and touch gestures
- Static gallery fallback without WebGL 2 and reduced-motion support

## Technical challenge

The [viewer](src/three/viewer.ts) uses baked daylight and separate mobile rendering settings to keep the walkthrough practical on smaller devices. The [scene notes](SCENE.md) describe the assets, lighting pipeline and sources.

## Screenshots

| Desktop | Mobile |
| --- | --- |
| ![Cichy Atelier desktop](docs/desktop.jpg) | <img src="docs/mobile.jpg" width="220" alt="Cichy Atelier mobile"> |

## Technical SEO

The [WordPress integration](wordpress/cichy-atelier/inc/seo/metadata.php) uses the pre-rendered titles and descriptions for Polish and English pages. Canonical URLs preserve the selected project and language. The XML sitemap lists both versions of the home page and each of the three projects.

Check `/?lang=en&projekt=dom` for its canonical link, language alternatives and JSON-LD.

## Performance

[Demo homepage](https://cichyatelier.zevoristudio.pl/) · 27 December 2026

### Google PageSpeed Insights

| Report | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| [Mobile](https://pagespeed.web.dev/analysis/https-cichyatelier-zevoristudio-pl/hhcozlx9gmmuthjlwbu2gr?form_factor=mobile) | 100 | 100 | 100 | 100 |
| [Desktop](https://pagespeed.web.dev/analysis/https-cichyatelier-zevoristudio-pl/hhcozlx9gmmuthjlwbu2gr?form_factor=desktop) | 100 | 100 | 100 | 100 |

### Lighthouse CLI 13.9.1

| Device | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 95 | 100 | 100 | 100 | 1.3 s | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.3 s | 0.005 |

Each tool measured the public homepage separately, one site at a time. These lab scores can vary with the test environment and network conditions.

## Installation

Run `npm ci` and `npm run build:wp` from the repository root. Copy [wordpress/cichy-atelier](wordpress/cichy-atelier/) to wp-content/themes/cichy-atelier. Copy the contents of dist into the theme’s site directory. Activate the theme. Preserve the lang and projekt URL parameters in cache keys. Configure the contact address in the PHP handler and VITE_CONTACT_EMAIL before testing mail. Defaults are reserved test addresses.

The repository excludes the database, user uploads, credentials and site configuration.

## Manual check

Open a project in both languages and select rooms with the keyboard. Check the static gallery on a device without WebGL 2.

## Author

[Piotr Okonek](https://github.com/piotrekkk220)
