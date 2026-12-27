# DRIVE LAGOS • Ozumba Edition 0.5
Private playtest · 27 December 2026
See [Rendering notes](docs/RENDERING.md) for the eight graphics effects and their limits. Clear **Light graphics** for the full experience. Tap **Wet** or **Dry** to change the road surface and **Day** to cycle lighting.


Open Drive-Lagos.html in a WebGL browser. On phones use a hosted copy in Safari or Chrome if the file preview blocks scripts. Use landscape for the widest view. Select light graphics before starting on slower devices.

**Five views** opens a recognition test. Ask a Lagos driver to identify each place before showing them the list. Record their first answer, the clue that helped and the detail that felt wrong. Then resume from that point and check whether the building is still recognisable at road speed.

**Drive Ozumba** starts a guided cruise at 40 km/h from Bonny Camp. Brake to take over speed control. W and S accelerate and brake. C changes the camera, L toggles labels. Explore opens the map. The older tours, free drive and directory remain available.

## Development
Use Node 18+ and npm start for a local server at http://127.0.0.1:8080. Serve only dist when hosting. Run npm run portable to rebuild the standalone game. Install the Playwright dev dependency and Chromium for browser tests. Set CHROME_BIN to the browser executable. Run npm run quick for gameplay checks, then node tools/views.mjs for ten rendered test images. The automated checks skip most GPU frames. Test on phones before release.

See docs/OZUMBA.md for scope, docs/ISLAND-03.md for legacy features and docs/REFERENCES.md for earlier route research. See NOTICE.md for credits. All driving and directory data are illustrative. Use official sources for navigation and emergency assistance.
