# Dependencies and licensing

This is a technical summary, not legal advice. Have an IP lawyer review it before commercial launch.

## 1. Runtime

| Component | Version | Loaded from | Licence |
|---|---|---|---|
| three.js | r128 (0.128.0) | cdnjs; copy in `vendor/three` | MIT |
| BufferGeometryUtils | 0.128.0 | jsDelivr; copy in `vendor/three` | MIT |
| Overpass font | 400, 600, 800 | Google Fonts; copy in `vendor/fonts` | SIL OFL 1.1 |

Keep the licence files in `vendor/LICENSES` with any copy you distribute.

## 2. Optional services, off until a key is entered

| Service | Used for | Endpoint |
|---|---|---|
| TomTom Traffic | Live congestion, 14 requests per refresh, every 10 minutes | `api.tomtom.com/traffic/services/4/flowSegmentData` |
| Mapbox | Satellite ground | `api.mapbox.com/v4/mapbox.satellite` |

No keys are included in this package. With many players, direct TomTom calls multiply per user, so budget for a caching server and confirm that caching is allowed.

- **Mapbox** requires its logo and text links on any map using its data, including custom renderers.
- **TomTom:** its terms could not be retrieved while preparing this document. Confirm commercial use, credit, caching and use in a game directly with TomTom.

## 3. Development only

Playwright (Apache 2.0); Python with shapely (BSD), networkx (BSD), numpy (BSD), scipy (BSD), pillow (MIT-CMU).

## 4. OpenStreetMap: the important one

All streets, buildings, water, bridges and most place names come from OpenStreetMap under the **Open Database License (ODbL) 1.0**.

| Requirement | What it means here |
|---|---|
| Commercial use | Allowed, with no fee |
| Credit | Show "© OpenStreetMap contributors" and make the licence clear. For games, OSMF guidance accepts a splash screen, the game view, a menu or a credits page, if legible |
| Share-alike | An adapted OSM database that you publish or use publicly must be available under ODbL |
| Code and design | Not covered by share-alike |

**Practical position**

- Treat `data/raw`, `app/world.js`, `app/water.png` and the OSM-derived GeoJSON as ODbL. Be ready to offer them to anyone who receives the game. **Do not promise investors or partners that the map data is exclusive.**
- Data collected independently (surveys, commissioned 3D models, business listings, missions) can stay proprietary if kept as separate layers, not merged into the OSM tables. OSMF calls this a collective database. Decide this before building the content pipeline.
- Hand-made layers here mix original work with OSM geometry. Ask the lawyer how to classify them.

## 5. Other matters for the lawyer

| Topic | Note |
|---|---|
| Reference footage | YouTube videos by Just Ozed, iamgbolahan, Sanni Olumide, Ericity Properties, Emmanuel Benard and others were watched for reference. No frames, audio or files from them are included |
| Google imagery | Google satellite and Street View were used as a visual cross-check in earlier sessions. No Google data is included, but review this against Google's terms and re-verify key locations from independent sources |
| Business and brand names | Eko Hotel, ORCA Mall, Rainoil, Sheraton, The Palms, Twin Waters, GLITZ and others appear as signs or labels. A commercial game should have a policy on permission, opt-out and sponsorship |
| Public figures and government | The Section 1 gantry shows the President's name, as the real sign does. Consider whether a commercial product should, and avoid implying official endorsement |
| Earlier licence offers | Emails offering this model under a light credit-based licence were drafted for iamgbolahan and Hitech. If any were sent, check them against the new commercial plan |
| AI-assisted work | The code was written with Claude. How far copyright protects such work varies by country. Record human direction and authorship |
| Product name | "DRIVE LAGOS" has not been checked for trademark conflicts |

## Sources

- OpenStreetMap copyright: https://www.openstreetmap.org/copyright
- OSMF attribution guidelines: https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
- OSMF licence FAQ: https://osmfoundation.org/wiki/Licence_and_Legal_FAQ
- OSMF Produced Work guideline: https://osmfoundation.org/wiki/Community_Guidelines/Produced_Work_-_Guideline
- ODbL 1.0: https://opendatacommons.org/licenses/odbl/1-0/
- Mapbox attribution: https://docs.mapbox.com/help/dive-deeper/attribution/
