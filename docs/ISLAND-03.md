# DRIVE LAGOS • Island Edition 0.3
Private playtest · 26 December 2026

Open Drive-Lagos.html in a WebGL-enabled browser or run npm start with Node 18+ and open http://127.0.0.1:8080. Only serve dist. A phone's file preview may suppress scripts. The directory opens before 3D initialisation. The first drive still needs a substantial WebGL and CPU setup.

## First drive
Choose Drive the bridge. The car starts in Lekki, follows Admiralty Way, crosses the Link Bridge and reaches Alexander Avenue. Accelerate with W or ▲ and brake with S or ▼. Tap Set for cruise. Explore pauses the drive. Choose a drive opens all 20 tours and the road footage links. The menu offers light graphics before the first drive. Use C to cycle cameras and L to hide labels.

Free drive uses A/D or held arrow buttons to steer on the indexed street network. The simulation stops the car at an estimated road edge. Turn back towards the road or restart. The steering model allows low speed pivots. It does not enforce one-way rules or simulate arbitrary impacts. The road index covers part of both districts. City streets outside the model, disconnected roads and unsurveyed junctions can stop a journey. Through traffic is simulated on selected corridors including the bridge. Other local streets can be empty. No live feed is required.

Find places filters by name, street where available, category and approximate district. Map shows an offline preview. Drive nearby starts roughly 260 m before the closest point on a featured island tour when the pin is within 155 m of that tour. It does not route to a business entrance. A pass within 100 m counts as a discovery. Saved progress stays in that browser when storage is available. Some nearby drives will pass too far away to count. Use free steering to get closer. Directory-only entries have no estimated pin. Citywide services appear under both filters.

The game is not an address authority or emergency navigation service. Names and street conditions can change. The coastal road is a projected finished layout. See docs/REFERENCES.md for route evidence and limitations.

## Build and verify
- npm run portable regenerates Drive-Lagos.html from app and vendor.
- Install dev dependencies and Playwright Chromium, or provide CHROME_BIN. npm run quick checks the portable UI, movement, map, all arrivals, challenge and replay with GPU draw calls suppressed and routes advanced to their ends. npm test is the slower rendered suite. The quick test does not measure frame rate.
- npm run map:build then npm run map:verify rebuilds the inherited world and checks its decoded mask. Use the Python packages in pipeline/requirements.txt. Run npm run districts afterwards to regenerate the tours and directory from the locally built graph, supplementary circles and curated island-places.json. Only use locally generated trusted pickle files. Run npm run portable again after any change.
- npm run export:geojson exports route geometry, traffic and legacy data. The original places.geojson is a separate inherited layer. The new searchable catalogue is directory.csv. street_lights.geojson lists the original lamp system only.
- Review legacy notes in docs as historical records. NOTICE.md covers map data and bundled libraries. Check operator terms and original ownership notices before launching publicly. Avoid personal credentials in this prototype.
