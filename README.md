# Drive Lagos

A drivable 3D model of Lagos in the browser: Lagos Island, Ikoyi, Victoria Island, Lekki Phase 1, the expressway to Chevron, and the Lagos–Calabar Coastal Highway shown finished. A Bridgepoint NG concept.

**Drive it:** https://banksojut.github.io/lagos-coastal-drive/

`index.html` is the built game, one offline file. Source is in `app/`, map processing in `pipeline/`, tests in `tools/`.

![Before and after](evidence/v0.8.0/Before-After.jpg)

## 0.8.0 • Lagos Island
- Lagos Island, Marina, Obalende and the approaches to Eko, Carter and Third Mainland bridges are drivable, with stacked decks at their own levels. North Ikoyi, which an earlier map extract cut off, now joins Osborne, Alfred Rewane and Gerrard roads: docs/ROADS.md
- One advertising system. All 67 faces on 42 structures show the supplied Bridgepoint mark: docs/BILLBOARDS.md
- Three toll plazas with working lane states, collision and traffic: docs/TOLLS.md
- 35 landmarks, the Marina Blue Line viaduct and train, three guided drives and Discover Lagos: docs/LANDMARKS.md
- Results, limits and what is unverified: docs/QA-0.8.0.md. Registers: records/Advertising-and-tolls.csv and records/Landmarks.csv
- **No phone has been tested. The 30 fps target is unverified.**

## Build
```sh
npm install                 # Playwright, for the browser tests only
npm run portable            # app/ -> Drive-Lagos.html, one offline file
npm run start:offline       # serve on http://localhost:8080
```
To rebuild from map data: `pip install -r pipeline/requirements.txt`, then `npm run island` (about two minutes). Tests: `test:island`, `test:ads`, `test:controls`, `test:drives`, `traffic`, `connect`, `quick`. Set `CHROME_BIN` first.

Useful addresses: `?review=1` review markers, `?tolls=T01:0,1,21;T03:` closed lanes, `?adtest=missing` artwork failure, `?noperf=all` without optimisations.

After `npm run portable`, copy `Drive-Lagos.html` over `index.html` to publish a new build.

Structures on the unfinished highway are a best reading of construction data and public drive-through footage, not official engineering drawings. Billboard, toll and landmark positions are placed, estimated or pending as marked in the registers. Not for navigation.

Map data © OpenStreetMap contributors (ODbL). Built with three.js. See NOTICE.md.
