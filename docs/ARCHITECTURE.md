# Architecture

Line numbers refer to `app/index.html` in this baseline.

## 1. Overview

A static page: no server, build step, framework or database. One script runs inside a block scope, so its variables are not global. `window._cd` is the debug handle (state, `setRoute(id, metres)`, `setTraffic(mode)`, camera).

Start-up order matters, because each step uses the one before:

| Order | Section | Line |
|---|---|---|
| 1 | Highway alignments, shoreline, hand-drawn links | 170 |
| 2 | Renderer, sky, procedural textures, materials | 200 to 257 |
| 3 | Geometry helpers (`strip`, `offs`, `road`, `wall`, `cr`) | 258 |
| 4 | Occupancy grid (6 m cells, keeps trees off roads and water) | 272 |
| 5 | Ground, sea, beach, water mask | 281 |
| 6 | Highway, mapped streets, street-name lookup | 301 to 328 |
| 7 | Flyovers, ramps, interchanges, mapped bridges | 329 to 363 |
| 8 | Street lights, kerbs, walkways, fence, trees, distance discs | 364 |
| 9 | Signs, landmarks, toll plazas, 38,700 buildings, palms, labels | 431 to 599 |
| 10 | Vehicles, routes, traffic, satellite layer | 600 to 768 |
| 11 | Controls, time of day, minimap, main loop | 769 to 877 |

The random generator is seeded (`s=11`), so every load looks the same. It is one shared sequence: adding a `rnd()` call early changes the look of everything after it.

## 2. Rendering

- **three.js r128, WebGL.** ACES tone mapping, sRGB output, logarithmic depth buffer, 30 km far plane.
- **Coordinates:** 1 unit = 1 metre. x is east, y is up, **z is south**. Origin 6.4234 N, 3.4140 E.
- **Light:** one directional sun with a 2048 px shadow map covering 190 m each way around the car (high quality only), one hemisphere light, image-based light generated from the sky.
- **Sky:** a custom shader dome with procedural clouds and stars. It outputs display colour directly. The `lin` flag switches to encoded linear output for the reflection map; leaving out that encoding turns the whole scene black.
- **Textures:** all drawn on canvas at load. The only image file is `water.png`.
- **Buildings:** walls and roofs merged per 1,200 m tile and per material class (house, block, glass).
- **Repeated objects** are instanced: lights, trees, piers, vehicles, lane dashes.
- **Distance culling:** the `CHUNKS` list is checked every 0.35 s. Each entry has a centre and an optional radius `r`.
- **Street lights:** 1,636 poles. There are no real lights on them. At dusk and night, ground decals multiply the road colour (destination-colour blending) and point sprites draw the flares. One moving point light and one headlight spot light the cars.

Quality is chosen at load: low on touch screens or windows under 800 px.

| | High | Low |
|---|---|---|
| Pixel ratio cap | 1.75 | 1.35 |
| Shadows | on | off |
| Fog end | 4,200 m | 2,500 m |
| Tile draw distance | 5,200 m | 2,700 m |
| Traffic pool | full | half |
| Measured at KM 0.7, day | 779 draw calls, 2.0 M triangles | 644 draw calls, 0.69 M triangles |

## 3. Driving model

The car follows a curve. It is **not** a physics simulation: no steering, tyres, suspension, mass or collision response. State is distance along the route `s`, speed `v` and lane offset `lat`.

| Behaviour | Rule |
|---|---|
| Acceleration | `6.2 * (1 - v/62)` m/s2 |
| Braking | 10 m/s2 |
| Coasting | loses `0.35 + 0.01 v` m/s2 |
| Top speed | 55.6 m/s (200 km/h) |
| Cruise control | 20 to 200 km/h in steps of 10; slows for traffic using `(gap - 5) / 1.3` m/s; braking cancels it |
| Lane change | 3.65 m lanes, eased; three lanes, **routes 0 and 1 only** |
| Traffic ahead | if the gap is under 2 m, speed is capped to the vehicle in front |

The time step is capped at 50 ms, so below 20 fps the world runs in slow motion rather than jumping.

## 4. Road generation

- **Coastal highway:** `E0` and `W0` list surveyed points for each carriageway. `smoothFn` smooths them into `zE(x)` and `zW(x)`. Where they come within 18 m, they are pushed apart evenly around the centre line. `nr(x)` lifts the road over the New Road flyover.
- **Cross-section:** 16 m kerb to kerb, three 3.65 m lanes, white line on the median side, yellow line on the verge side.
- **Mapped streets:** each line in `WORLD.roads` becomes a ribbon mesh of its given width, merged per tile. Junctions are overlapping ribbons with no blending or markings.
- **Structures:** `deck()` builds the deck, parapets and piers from any 3D curve. Interchange ramps are generated from a centre point, height and ramp length.
- **Kerb openings** are calculated where mapped streets cross the kerb line. Median openings are listed in `GAPS`.

## 5. Traffic

Seven one-way streams (`STREAMS`): coastal highway both ways, Lekki-Epe both ways, Ahmadu Bello Way both ways, Ozumba Mbadiwe eastbound. Side streets have no traffic.

- Vehicles exist only within 650 m of the player (420 m on low quality), on streams within 1,700 m.
- **Following:** target speed is the lower of `limit * congestion * personal factor` and `(gap - 2.5) / 1.25`. Acceleration 2.4 m/s2, braking 7 m/s2. A sine wave adds stop-and-go below 45% congestion factor.
- Vehicles stay in lane, never overtake and never leave the stream. There are no traffic lights, pedestrians or junction rules.
- **Types:** sedan, SUV, danfo, BRT bus, tanker, with a different mix per corridor.

| Mode | Source |
|---|---|
| Free-flowing | factor 1 everywhere. There is no "no traffic" setting |
| Typical | hand-written time-of-day curves in `typical()`. **Not based on measured data** |
| Live | TomTom flow, two sample points per corridor, every 10 minutes, falling back to typical |

## 6. Routing

There is no in-game route finding. Routes are fixed curves in `routes[]`.

- Routes 0 to 8 are assembled in code from highway functions, flyover curves and hand-placed points.
- Routes 9 to 11 use paths traced offline by `pipeline/build_routes.py`: a shortest-path search over the mapped streets that respects one-way tags and prefers major roads.

| ID | Route | Length |
|---|---|---|
| 0 | VI to New Road flyover, eastbound | 11.3 km |
| 1 | New Road to VI, westbound | 11.3 km |
| 2 | VI to Twin Waters, by the Elegushi U-turn and Marwa | 7.5 km |
| 3 | Lekki-Epe to Twin Waters, by the Marwa flyover | 1.9 km |
| 4 | Lekki-Epe to coastal road east, by Marwa | 6.5 km |
| 5 | Jakande to Rainoil, westbound | 6.7 km |
| 6 | U-turn at Jakande interchange | 2.9 km |
| 7 | VI to Oasis event ground | 7.9 km |
| 8 | Lekki-Epe to Oasis event ground, by Marwa | 2.2 km |
| 9 | Bonny Camp to coastal road east, by Ahmadu Bello Way | 12.7 km |
| 10 | Bonny Camp to coastal road, by Lekki-Epe and Jakande | 22.0 km |
| 11 | Bonny Camp full loop | 25.4 km |

## 7. Cameras

| Camera | Position |
|---|---|
| Chase | 11 m behind, 4.2 m up; pulls back with speed |
| Cockpit | driver's eye at 1.35 m; no interior model |
| Drone | 70 m behind, 30 m to the side, 55 m up |
| Cinematic | orbits at 32 m |

Field of view is 62 degrees (75 in portrait) and widens by up to 14 with speed.

## 8. Environment and controls

- **Time:** day, dusk, night. All values are in the `TOD` table (line 793). There is no continuous clock and no weather.
- **Traffic time:** now (Lagos), three weekday periods, weekday 11 pm, Saturday 3 pm. Separate from the visual time of day.
- **Satellite ground:** optional, needs a Mapbox public token.
- **Keys:** W/S or arrows drive, A/D change lane, K or P cruise, +/- set speed, T traffic, C camera, L labels, Space brake.
- **Touch:** on-screen lane buttons and pedals.
- **Saved in the browser:** `cd_q` quality, `cd_tm` traffic mode, `cd_tt` TomTom key, `cd_tok` Mapbox token.
- `window.claude?.hot` lines keep state when the page is updated inside Claude. They do nothing elsewhere and can be removed.
