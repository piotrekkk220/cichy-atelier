# Cichy Atelier

A Polish-language concept site for an interior design studio. Visitors can browse projects and walk through a four-room house in the browser. The room controls let someone jump directly from the living room to the kitchen, bedroom or bathroom.

![Cichy Atelier homepage rendered from this repository](docs/preview.jpg)

## Try it locally

Use Node.js 24 and npm. The site runs independently of WordPress.

```sh
git clone https://github.com/piotrekkk220/cichy-atelier.git
cd cichy-atelier
npm ci
npm run dev
```

Open the local address printed by Vite. Scroll to the tour and select a room. On a phone, swipe horizontally to change rooms. The 3D view requires WebGL 2. Visitors can skip the tour and continue to the services and contact sections.

## Where to start reading

| Feature | Implementation |
| --- | --- |
| Navigation | [Tour.tsx](src/Tour.tsx) coordinates room selection, touch gestures and scroll position. |
| Scene | [floorplan.json](src/three/floorplan.json) defines the layout. [model.ts](src/three/model.ts) builds the interior and [viewer.ts](src/three/viewer.ts) manages the Three.js camera and rendering. |
| Performance | [HouseViewport.tsx](src/HouseViewport.tsx) handles the 3D viewport. The viewer loads separately from the main React bundle. |
| Motion | [motion.ts](src/motion.ts) uses GSAP for scroll effects. The site respects the reduced-motion preference. |
| Initial HTML | [prerender.mjs](scripts/prerender.mjs) writes the rendered React markup into the production HTML. |

## Production preview

```sh
npm run build
npm run preview
```

The build runs the TypeScript check, builds the browser and server bundles, and prerenders the site into `dist/`. Use `npm run check` for type checking alone.

For WordPress, run `npm run build:wp`. Copy [the theme](wordpress/cichy-atelier/) to `wp-content/themes/cichy-atelier/` and place the contents of `dist/` in its `site/` subdirectory. Activate the theme in WordPress. This snapshot follows the source project and may differ from later changes to the local WordPress build.

## Contact form

The default demo downloads a draft email as an `.eml` file. To open the visitor's email client instead, copy `.env.example` to `.env.local`, set `VITE_CONTACT_EMAIL` to a public contact address and restart Vite. The visitor sends the email from their own mail app.

## Credits

Portfolio project by **Piotr Okonek**, developed with AI assistance. See the [technical notes and asset credits](docs/technical-notes.pl.md) for the lighting workflow, photographs, models and materials.
