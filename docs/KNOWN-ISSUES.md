# Known issues and unfinished work

"Confirmed" means seen in a test or read directly in the code. Nothing here was changed in `app/`.

## Licensing blockers

| ID | Issue | Fix |
|---|---|---|
| L1 | **OpenStreetMap credit is hidden on phones** (`#attr{display:none}`, line 121). Confirmed | Show it on every screen size, linked to openstreetmap.org/copyright |
| L2 | On desktop the credit is plain text and does not name or link the licence. Confirmed | Add the link, and an About panel naming ODbL |
| L3 | Mapbox logo is missing when satellite ground is on. Confirmed | Add the logo, or remove the layer |
| L4 | No TomTom credit beside live traffic, only a status line in the menu. Confirmed | Check TomTom's terms and add what they require |

## Security

| ID | Issue | Fix |
|---|---|---|
| S1 | TomTom and Mapbox keys sit in browser storage and in request addresses. Confirmed | Call TomTom through a small server with caching; restrict Mapbox tokens by domain |
| S2 | Keys are also accepted in the page address (`?tomtom=`, `?mapbox=`), so they can leak through history and shared links. Confirmed | Remove both |
| S3 | CDN scripts have no integrity hashes. Confirmed | Deploy the offline build |

## Bugs

| ID | Issue |
|---|---|
| B1 | Routes 3, 4 and 8 start with the car straddling the Lekki-Epe median, because the route uses the centre line. Confirmed |
| B2 | Minimap labels overlap heavily in VI, and some places appear twice (Eko Atlantic). Confirmed |
| B3 | Lane buttons do nothing on routes 2 to 11, with no message. Confirmed |
| B4 | Changing quality after loading only changes resolution, fog, shadows and distance. Building, lamp and traffic detail stay as loaded until a refresh. Confirmed |
| B5 | Traffic cannot be switched off completely. Confirmed |
| B6 | When the page restores its state inside Claude, night comes back as dusk (`!!d.dusk` in `start()`). No effect on your own hosting. Confirmed |
| B7 | Player and traffic can overlap at merges and when changing lanes: only the vehicle ahead is checked. From code |
| B8 | At some junctions, streets overlap kerbs or end abruptly, because roads are layered ribbons. Confirmed |

## Performance

- About 2 million triangles on high quality and 0.7 million on low, in roughly 650 to 800 draw calls. High for budget Android phones.
- Tested only with software rendering and simulated phones. **No physical phone has been benchmarked.**
- All 38,700 buildings are decoded on the main thread at start, behind a static loading message.
- Lamps, trees and vehicles are instanced without camera-direction culling, so those behind the player are still processed.
- Changing quality regenerates the reflection map and causes a short pause.
- No level-of-detail models: a building is full detail or not drawn.

## Unfinished

- Audio of any kind.
- Free driving, steering, collisions, parking, traffic lights, pedestrians.
- Vehicle choice and interiors. Vehicles are simple shapes.
- Weather and a continuous day-night cycle.
- Parks and pitches, road markings on ordinary streets, terrain height.
- Traffic on side streets.
- Accounts, scores, missions, payments, analytics.
- Accessibility: menus are labelled, but the 3D view has no alternative.

## Dead code

Leftovers from earlier versions, kept to preserve the baseline: `OR` and `OP` (always empty, so the mapped-landmark loop at line 469 never runs), `zone`, `bld`, `lowH`, `house`, `w14`, the empty building pools at line 520, and materials `mLagoon`, `mRail`, `mBallast`. Removing code that calls `rnd()` during load will change the random sequence and the look.

## Maintainability

The code is one dense file with short names, few comments and no types or unit tests. Suggested first refactor, with no change in behaviour: split `index.html` along the section comments into modules, checking each step with `npm test` and screenshots. three.js r128 dates from 2021. Newer releases change colour handling and light intensity, so treat that upgrade as separate, visually tested work.
