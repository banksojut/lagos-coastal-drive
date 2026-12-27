# City cover • v0.6.2

Prince Banky supplied screenshots of a commercial 3D Lagos model as visual direction. They informed density, ground tone and where green space sits. **No geometry, texture or image from that product is used.** Everything here comes from the OpenStreetMap extract already in the project (ODbL) through pipeline/land.py.

| Layer | Source | Confidence |
|---|---|---|
| Lagoon and creek shape | Existing water.png. v0.6.1 tiled it by mistake, now fixed | As mapped |
| 13,253 small buildings | Mapped footprints that Low used to drop | As mapped, heights mostly estimated |
| Built-up ground tint | Building and road density | Derived |
| Planted ground, about 128 ha | Tagged park, golf, cemetery and pitch points, grown through ground free of buildings and roads | Location mapped, **edges estimated**. The source outlines collapsed to two points |
| Sand | Eko Atlantic open ground and the ocean shore | Derived |
| 4,987 trees | Scattered inside planted ground and yards | Illustrative |
| 4,933 filler houses | Empty plots on mapped back streets, about 55 m or more from the driven routes | **Invented filler, not survey data** |

Filler lives only in app/land.js under `infill`; empty that string to remove it. world.js and the raw data are untouched.

Next: get proper park, golf and wetland outlines. The Overpass server refused requests on 27 December 2026. pipeline/fetch_osm.mjs already has the corrected outline code.

Run `npm run land` to rebuild (needs numpy, scipy and Pillow).
