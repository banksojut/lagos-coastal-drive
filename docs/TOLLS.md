# Toll plazas, v0.8.0
| | T01 Admiralty Circle | T02 Link Bridge | T03 Conservation |
|---|---|---|---|
| Position | Mapped | Mapped, on the bridge deck | Mapped |
| Lanes | 22, reported in 2019 | 8, read from dashcam footage | 20, read from a 2024 aerial |
| Shut lanes shown | 1 and 22 | 1 and 8 | 1 and 20 |
| Roof | Flat with a blue rim | Three staggered folds | Deep white slab |
| Clear height in game | 5.6 m | 4.8 m | 5.4 m |

Roof sizes, lane widths and shut lanes are estimates. Another report gives eight lanes per side at T01.

One lane model drives signs, barrier arms, collision and traffic. Vehicles choose a booth before the plaza and keep it until they leave. Change lanes with `lagosTolls.set('T01', lane => ...)` or `?tolls=T01:0,1,21` (counted from 0). Passage is free: reports about when tolling was suspended and resumed conflict, and present status was not confirmed.

Test: `npm run test:island` checks each lane, each island, and traffic before and after more lanes shut. `npm run test:controls` drives a car at an open lane, a shut lane and an island.
