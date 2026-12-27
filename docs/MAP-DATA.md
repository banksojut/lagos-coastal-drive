# Map data

## 1. Files

| File | Contents |
|---|---|
| `data/raw/lagos_osm_extract.json` | OpenStreetMap extract, December 2026, bounding box 6.408,3.395 to 6.458,3.545. 41,341 buildings, 6,059 streets, plus water, places and areas |
| `app/world.js` | Runtime data built from it |
| `app/water.png` | 4,200 by 1,450 px, 4 m per pixel. Top-left is x -2200, z -3950 |
| `data/processed/*.geojson` | The same data plus hand-made layers in longitude and latitude |

**Conversion:** `x = (lon - 3.4140) * 111320 * cos(6.4234 deg)`, `z = -(lat - 6.4234) * 110574`. This flat projection is accurate enough across this area. Review it for a map much wider than about 50 km.

## 2. Runtime format (`window.WORLD`)

Records are separated by `|`, fields by `;`. Coordinates are whole metres: the first pair is absolute, the rest are offsets from the previous point. `decP()` decodes them.

| Key | Record | Count |
|---|---|---|
| `roads` | class; width; name index; coordinates | 5,908 |
| `bridges` | width; name; coordinates | 38 |
| `bld` | class letter and height; name index; coordinates | 38,700 |
| `tolls` | name; coordinates | 2 |
| `poi` | name, rank 0 to 3, category, x, z | 380 |
| `streets` | name, x, z (label position) | 118 |
| `routes` | A, B, C, LXE, LXW coordinate strings | 5 |
| `snames`, `bnames` | street and building name lists | 166, 235 |

Road classes: M motorway, T trunk, L trunk link, p primary, s secondary, t tertiary, l other link, u unclassified, r residential, v service.
Building classes: h house, a apartments, c commercial, i industrial, r religious, s civic, g minor, y unspecified.

## 3. Rebuilding

```
pip install -r pipeline/requirements.txt
npm run map:build      # build_routes.py, process.py, water.py; writes pipeline/build/
npm run map:verify     # expect IDENTICAL for both files
```

Verified for this handover: the output matches the shipped `world.js` and `water.png` **byte for byte** with the pinned versions (Python 3 on Linux).

- `process.py` reads `E0` and `W0`, and `water.py` reads `SH`, from `app/index.html`. Keep those lines as plain JSON arrays.
- `legacy_water_fill.png` holds Kuramo Waters and one small lagoon area. Their original outlines came from an earlier download that no longer exists, so they were recovered from the shipped mask.
- `pipeline/fetch_osm.mjs` downloads fresh data. It is ported from the original browser session and **has not been run end to end**. By default it writes a separate `.new.json` file.
- Parks and pitches are missing from the shipped map: simplifying closed outlines collapsed them to two points in the original download. The port contains a correction for this, also untested. `process.py` does not export areas, so that needs adding too.

## 4. Assumptions to verify

**High priority**

| Item | Basis today | Check with |
|---|---|---|
| Building heights | Only 2,404 of the 41,341 raw buildings carry a level or height tag. A few towers were set by hand. The rest are estimated from area and type with a repeatable pseudo-random value | Survey, satellite height data or photos, landmarks first |
| Marwa flyover, south ramp, Elegushi and Jakande ramps, New Road flyover | OSM construction data and public video; marked `basis: best reading` in the GeoJSON | Federal Ministry of Works or Hitech drawings |
| Street light height (10 m) and spacing (25 m) | Scaled from video frames | Site measurement |
| Single-arm outer lights east of VI | Read from drone footage | Site photos |
| Carriageway width (16 m), shoulders, median widths | Lane count from published reports, rest estimated | Drawings or site measurement |

**Medium priority**

| Item | Note |
|---|---|
| Hand-placed landmarks | Landmark Centre and Towers, The Palms, Four Points, Trinity House, Oceanna, Twin Waters, Oasis, GLITZ, Rainoil and others are simple blocks placed by eye. Listed in `landmark_labels.geojson` |
| Kuramo Waters and creek edges | 4 m mask partly inferred from channel centre lines |
| Road signs and distances | Wording and positions are illustrative, apart from the Section 1 name gantry, which follows footage |
| Distance discs | KM 0 is assumed at Ahmadu Bello Way |
| Mapped street widths | Mostly class defaults; lane tags used where present |
| Bridge heights | Calculated from length, not surveyed |
| Ground | Completely flat |
| Names | Some OSM spellings are wrong, such as "Ahmadu Belo Way" |
| Extent | The coastal alignment past about KM 12 is outside the detailed area |

## 5. Extending the map without rebuilding

**A. Add streets, landmarks or a route inside the current area**

- Short link road: add a line to `ROADS` (`[name, width, [[x,z],...]]`).
- Landmark: use `block()` and `label()`, beside the others at line 480. `block()` also hides mapped buildings beneath it.
- Route: add waypoints to `pipeline/build_routes.py`, rebuild, then add a `routes[12]` entry following route 9 and an `<option>` in the route list. IDs are positional, so add at the end.

**B. Add a neighbouring district (recommended for growth)**

Treat the present map as the first pack and leave it untouched:

1. Fetch the new area into its own raw file: `node pipeline/fetch_osm.mjs south,west,north,east data/raw/ajah.json`. Keep the **same origin** (6.4234, 3.4140) so everything lines up.
2. Run the pipeline on it to make a second world file. The scripts currently use fixed input names, the fixed highway range and a fixed water extent, so make those parameters first.
3. Drop features already in the first pack, comparing the original OSM shapes along the shared edge.
4. Move the road, bridge, building and label loops into a function that takes a pack, and call it once per pack. `CHUNKS` culling already works for any number of tiles.
5. Load packs as the player approaches, and dispose of distant geometry. Today everything loads at start.

**C. Fixed limits to widen when growing beyond the present edges**

| Setting | Current value |
|---|---|
| Highway range `X0`, `X1` | 1,492 to 13,650 |
| Ground plane | 24,000 by 10,000 m centred at 6000, -500 |
| Occupancy grid `GX0 GZ0 GC GW GH` | from -2300, -4000; 2,850 by 1,350 cells of 6 m |
| Water plane | 16,800 by 5,800 m centred at 6200, -1050; must match `water.png` |
| Minimap canvas `MS MX0 MZ0 MW MH` | 16,900 by 6,500 m at 0.13 px per metre |
| Shoreline `SH` and sea shape | ends at x 15,500 |

**D. Extending the highway itself**

`E0` and `W0` can be extended east by adding points with increasing x and raising `X1`. This works while the road keeps heading east. It cannot describe a road that turns back or runs north-south, because z is calculated from x. For the longer route to Calabar, replace this with a distance-along-curve model for alignment, kerbs, lights and gaps. Do it early: most highway furniture depends on `zE(x)` and `zW(x)`.

**After any change:** run `npm test`, and compare screenshots in `test-output/`.
