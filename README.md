# Cichy Atelier

An architecture portfolio with a bilingual project gallery and a guided walk through a four-room interior.

## Live demo

[Open the public demo](https://zevoristudio.pl/realizacje/atelier-formy/) · [Screenshots](#screenshots)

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

Lighthouse 13.9.1 · 27 December 2026 · [Public demo](https://zevoristudio.pl/realizacje/atelier-formy/)

| Device | Performance | Accessibility | Best practices | SEO | LCP | CLS | PageSpeed performance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 93 | 100 | 100 | 66 | 1.0 s | 0.004 | [100/100](https://pagespeed.web.dev/analysis/https-zevoristudio-pl-realizacje-atelier-formy/tmsjn35bb8xd0x6kqxoipu?form_factor=mobile) |
| Desktop | 100 | 100 | 100 | 66 | 0.3 s | 0.005 | [100/100](https://pagespeed.web.dev/analysis/https-zevoristudio-pl-realizacje-atelier-formy/tmsjn35bb8xd0x6kqxoipu?form_factor=desktop) |

The last column links to separate Google PageSpeed Insights lab runs. All other columns come from one Lighthouse CLI run per device profile. The demo uses `noindex`, which affects the SEO score. These measurements describe the demo homepage and can vary between runs.

## Installation

Run `npm ci` and `npm run build:wp` from the repository root. Copy [wordpress/cichy-atelier](wordpress/cichy-atelier/) to wp-content/themes/cichy-atelier. Copy the contents of dist into the theme’s site directory. Activate the theme. Preserve the lang and projekt URL parameters in cache keys. Configure the contact address in the PHP handler and VITE_CONTACT_EMAIL before testing mail. Defaults are reserved test addresses.

The repository excludes the database, user uploads, credentials and site configuration.

## Manual check

Open a project in both languages and select rooms with the keyboard. Check the static gallery on a device without WebGL 2.

## Author

[Piotr Okonek](https://github.com/piotrekkk220)
