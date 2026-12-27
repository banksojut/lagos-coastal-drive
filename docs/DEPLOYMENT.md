# Running and deploying

## Run locally

Needs Node 18 or later. Opening `index.html` by double-clicking is not supported: use the server.

```
npm start                 # app/ at http://127.0.0.1:8080, uses public CDNs
npm run start:offline     # dist/, no external requests
```

## Full test setup

```
npm install
npx playwright install chromium
npm test
```

Screenshots and `results.json` go to `test-output/`.

## Move into `bridgepoint-studio/drive-lagos`

Create the repository as **private** and empty, unzip this package, then inside the `drive-lagos` folder:

```
git init -b main
git add .
git commit -m "Drive Lagos migration baseline"
git tag baseline-2026-12-26
git remote add origin https://github.com/bridgepoint-studio/drive-lagos.git
git push -u origin main --tags
```

The earlier public repository is `banksojut/lagos-coastal-drive`. Keep it until the new site is live, so existing links work.

## Host it

It is a static site. Run `npm run build:offline` and publish `dist/`, or publish `app/` as it is.

| Host | Settings |
|---|---|
| Cloudflare Pages, Netlify, Vercel | Build command `npm run build:offline`, output folder `dist` |
| Own server | Copy `dist/` to the web root |
| GitHub Pages | Publish `dist/` with a Pages workflow. A private repository needs a paid GitHub plan |

- Serve over HTTPS with gzip or Brotli: `world.js` is 1.5 MB and compresses well.
- File names have no version hash. Use a short cache time for `index.html`, and add versioned names before setting long cache times.
- If you add a content security policy, the offline build needs inline scripts and styles, `data:` and `blob:` images, plus the TomTom and Mapbox hosts if those features stay.
- Never commit API keys. `.env` is already ignored.

## Before launch

1. Fix L1 to L4 and S1 to S3 in `KNOWN-ISSUES.md`.
2. Test on real phones, including a budget Android.
3. Publish the ODbL data offer and an About page.
4. Get legal review.
