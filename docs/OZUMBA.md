# Ozumba Mbadiwe • field review

The five scenes are built in app/ozumba.js. The game uses the inherited B route, trimmed on the east. The frontage orientations and dimensions are estimates. Coordinates in data/shortlist.csv preserve the supplied points, which may fall away from building centres. Other locations stay in the design queue, including the four proposed Ikoyi skyline additions. Older island scenes remain accessible.

## Reference index
OpenStreetMap contributors, ODbL. Review the footprints at https://www.openstreetmap.org/way/ followed by the way ID.

| Scene | Way IDs | Recognition cues |
| --- | --- | --- |
| Radisson Blu Anchorage | 411651549 | Long pale frontage, repetitive bays, entrance canopy |
| Civic Towers | 531627775, 525198075 | Blue glass, podium, crown |
| Civic Centre | 224261453, 530073334–530073336 | Widening decks, external braces and roof arch |
| 1004 Estate | 597498793–597498796 | Four roadside blocks with bent plans, coloured rails and balconies |
| Lagos Oriental Hotel | 533100842, 525198079, 525198076 | Two main wings, projecting dark roofs and light trim |

## Footage for comparison
Older route leads found by title and description. No footage is bundled. These uploads do not verify 2026 conditions.

- [Wemimo Docs, Bonny Camp towards Lekki Phase 1, June 2022](https://www.youtube.com/watch?v=LkPfCNHIBzg)
- [Iamgbolahan, Victoria Island to Ajah, February 2021](https://www.youtube.com/watch?v=goMj84WneiU)

## Remaining review
Capture an up-to-date uninterrupted eastbound drive and match sightlines at the five stops. Check junctions, verge widths, lane changes, retaining walls, trees and lagoon edge. Surrounding buildings are simplified, the residential estate is partial and some background geometry can overlap. Traffic is simulated and vendors are static. This is an architectural playtest. There is no live street verification or complete service directory.

## 0.6.1 • Architectural corrections
The building models are hand-authored with instanced components. Image references guided silhouette and palette. None of the photos are embedded. These are visual estimates, with approximate scale, window counts, colours, frontage positions and signage. The camera presets changed to show the revised buildings. No changes to routes, driving inputs or traffic code.

- [Radisson Blu Anchorage](https://www.radissonhotels.com/en-us/hotels/radisson-blu-lagos-anchorage) • projecting roof, central glazing, green window bays, terraced planting and lettering. The driveway is simplified.
- [Civic Towers reference](https://apartments.com.gh/blog/article/why-choose-a-luxury-apartment-rental-over-a-hotel-for-your-next-trip-to-lagos-nigeria-b436) • emerald curtain wall, louvred podium, lattice crown.
- [The Civic Centre](https://mindtrip.ai/attraction/lagos-state/civic-centre/at-NccMNHHk) • four dark fins, splayed silver panels, separated lettering and exposed roof truss.
- [1004 Estate](https://thesun.ng/ademola-wins-chairmanship-of-1004-estate/) • orange balcony runs and railings, staggered windows. Four main blocks only.
- [Lagos Oriental Hotel](https://www.hotels.com/ho3866246720/) • warm cladding, entrance lettering, flags, projecting eaves and layered canopy.

The eight side-road names come from the existing street dataset. Pole positions, arrow directions and four advance destination boards are game wayfinding, pending physical verification. Do not use for navigation. The wider neighbourhood, gate designs, setbacks and vegetation still need dated street-level checks. Sign lettering uses browser fonts.

## Reproduce the views
Run node tools/portable.mjs and W=940 CHROME_BIN=/path/to/chromium node tools/architecture.mjs with Playwright installed. Compare test-output/street0.jpg through street4.jpg. The comparison uses the same camera array in the previous HTML and current build for the five gallery shots. For the driving frame compare evidence/step11.png with evidence/form1.png. Traffic can vary. The first benchmark frames use each release's own Radisson camera and should be excluded from matched comparisons.
