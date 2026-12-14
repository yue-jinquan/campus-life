# Campus Life 3.0 — Cloudflare Pages deployment

## Deployment target

Deploy the contents of `dist/` as a static site. The project is plain HTML/CSS/JavaScript and has no npm runtime dependencies.

## Recommended Git integration

1. Create a **private** GitHub repository named `campus-life`.
2. Upload the project root (including `src/`, `scripts/`, `assets/`, `public/`, `legacy/`, `data/`, and `package.json`). Do not upload secrets; this project currently has no required secret environment variables.
3. In Cloudflare Dashboard, open **Workers & Pages → Create → Pages → Connect to Git** and connect the repository.
4. Configure:
   - Framework preset: **None**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/` (repository root)
5. Deploy. Cloudflare will provide an HTTPS `*.pages.dev` address.
6. Open that HTTPS address on Android Chrome, wait for the app and Service Worker to load, then use Chrome's install option.

## Local validation

Requires Node.js 18 or newer.

```sh
npm run build
npm run check
npm run serve
```

Open `http://localhost:4173/` for local functional checks. PWA installability requires HTTPS or localhost.

## Important data migration notes

- Browser storage is origin-scoped. The old Doubao site's IndexedDB does not automatically move to the new `pages.dev` origin.
- On the new site, use **我的 → 数据 → 恢复备份** and import `data/full-backup.json`.
- The bundled backup is a snapshot created at `2026-12-03T23:46:14Z`. It contains 38 course records and the listed user data at that time.
- The bundled backup has an empty `adjustments` array. If later stop/reschedule/makeup records were created in the old app, export a fresh backup from the old app before switching.
- Keep the original Doubao app and its browser data until the new site has been verified.

## PWA and offline behavior

- `public/manifest.json` uses relative paths and is suitable for a Pages project deployed at the site root.
- `legacy/sw.js` caches the actual `dist/index.html` entry and existing icons; it no longer references the nonexistent `campus-life.html`.
- The app shell uses network-first navigation with cached `index.html` fallback. Same-origin static assets are cached on first successful request.
- OCR uses Tesseract.js from jsDelivr when image recognition is requested; that OCR feature requires network access unless the library is later self-hosted.
