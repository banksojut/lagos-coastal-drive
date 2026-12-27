# DRIVE LAGOS: migration baseline

A drivable, browser-based 3D model of Lagos from Bonny Camp and Victoria Island to Jakande, with the Lagos-Calabar Coastal Highway shown finished. Owned by Bridgepoint. Baseline date: 26 December 2026.

`app/` is byte-identical to the version live on that date. Nothing in it was simplified, renamed or rebuilt for this package.

## Start in one minute

```
node tools/serve.mjs app 8080          # Node 18+, nothing to install
```

Open http://127.0.0.1:8080. This version loads three.js and the Overpass font from public CDNs. To run with no internet at all: `npm run start:offline`.

## Where each handover item is

| # | Requested | Where |
|---|---|---|
| 1 | Complete source | `app/index.html` (all code), `app/world.js`, `app/water.png`, `pipeline/`, `tools/` |
| 2 | Geographic data, footprints, road geometry | `data/raw/` (source extract), `app/world.js` (runtime format), `data/processed/` (GeoJSON) |
| 3 | Libraries, dependencies, APIs | `docs/DEPENDENCIES-AND-LICENSING.md`, copies in `vendor/` |
| 4 | Rendering and driving physics | `docs/ARCHITECTURE.md` sections 2 and 3 |
| 5 | Roads, traffic, routing | `docs/ARCHITECTURE.md` sections 4 to 6 |
| 6 | Routes, cameras, environment | `docs/ARCHITECTURE.md` sections 6 to 8 |
| 7 | Bugs, limits, unfinished work | `docs/KNOWN-ISSUES.md` |
| 8 | Geographic assumptions to verify | `docs/MAP-DATA.md` section 4 |
| 9 | File structure | below |
| 10 | Local running and deployment | `docs/DEPLOYMENT.md` |
| 11 | Licensing and attribution | `docs/DEPENDENCIES-AND-LICENSING.md`, `NOTICE.md` |
| 12 | Extending the map | `docs/MAP-DATA.md` section 5 |

## Structure

```
app/                 the product, deploy this folder as it is
  index.html         markup, styles and all JavaScript (877 lines, dense)
  world.js           compact map data: streets, bridges, buildings, places, routes
  water.png          4 m/pixel water mask (creeks, harbour, lagoon)
vendor/              pinned local copies: three.js r128, BufferGeometryUtils, Overpass font, licences
data/raw/            original OpenStreetMap extract (pipeline input)
data/processed/      11 GeoJSON layers for QGIS and other tools
pipeline/            Python and Node scripts that build world.js and water.png
tools/               local server, offline build, regression test, GeoJSON export, map check
docs/                technical handover
MANIFEST.sha256      checksum of every file
```

## Commands

| Command | Does |
|---|---|
| `npm start` | Serve `app/` on port 8080 |
| `npm run build:offline` | Make `dist/`, the same app with no CDN links |
| `npm test` | Drive all 12 routes, 4 cameras and 3 times of day on desktop and phone layouts |
| `npm run map:build` then `npm run map:verify` | Rebuild the map and confirm it matches the shipped files |
| `npm run export:geojson` | Regenerate `data/processed/` |

`npm test` and `export:geojson` need `npm install` and `npx playwright install chromium` first. `map:build` needs `pip install -r pipeline/requirements.txt`.

## Read before writing any feature

1. **Licensing item L1** in `docs/KNOWN-ISSUES.md`: the OpenStreetMap credit is hidden on phones. Fix it before commercial launch.
2. **ODbL**: the adapted map database must be offered under the same open licence. The code and design need not be. See the licensing document.
3. **The highway is a function z(x)**, so it cannot double back. This is the main structural limit on extending it. See `docs/MAP-DATA.md` section 5.
