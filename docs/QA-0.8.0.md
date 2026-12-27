# QA report, v0.8.0
27 December 2026. Headless Chrome with software rendering. No phone, tablet, Safari, Firefox or physical GPU was tested.

## Reconciliation
| | Total | Placed | Estimated | Merged | Pending |
|---|---:|---:|---:|---:|---:|
| Billboards B01 to B31 | 31 | 22 | 5 (B02, B03, B04, B08, B24) | 3 (B14, B15, B22) | 1 (B18) |
| Tolls T01 to T03 | 3 | 1 | 2 (lane counts, T02 and T03) | 0 | 0 |
| Landmarks L01 to L35 | 35 | 18 | 16 | 0 | 1 (L12) |

Structures: 28 new and 14 existing. Faces: 45 new and 22 existing. "Placed" means published or mapped evidence supports the site. It does not mean surveyed.

## Results
| Check | Result |
|---|---|
| Every ad face, four tiers, whole cycle | 67 of 67 carry the whole mark, unmirrored. Lowest match with the supplied file 0.985 of 1 |
| Missing and invalid artwork | Falls back to Bridgepoint |
| Hosted manifest, simulated | Valid and newer accepted. Old, malformed and unreachable ignored |
| Toll lanes | All 50 behave as signed. No island can be driven through. No traffic touched an island or used a shut lane |
| Player at tolls, phone and desktop | Open lane passes. Shut lane and island stop the car |
| Three Lagos Island drives | Completed on the paved surface. Longest wait in traffic 16 s |
| Drives named in the brief | All connect on legal directions, under 0.5% off the paved surface |
| Touch, keyboard, pause, reset, all 24 routes | Pass. Pausing holds every screen |
| Discover Lagos | Off by default. Legal viewpoint for all 35, six of them partly hidden. One name appeared twice in one drive |
| Traffic, 13 streets | No off-road vehicles. Overlap 0 to 3% |
| Earlier scoring, replay and map checks | Pass |
| Console errors and network requests in the portable file | None |

## Fixed during testing
North Ikoyi road gap carried over from 0.7.0. Traffic changing booth inside T03. A narrow invisible barrier between lanes on the T02 deck. Queues that stayed jammed. Trees in front of eight boards. B03 facing the lagoon. Discover card covering the menu. About ten landmark viewpoints that did not show their landmark.

## Not verified
- Frame rate, heat, memory and touch feel on any phone
- Every item marked estimated or pending in the registers
- Present toll status, lane use and lane markings
- Heights of most buildings and all decks
- No site visit, survey or Street View capture was available
