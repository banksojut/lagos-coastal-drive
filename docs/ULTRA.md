# Ultra tier • v0.6.2

Desktop GPUs only. Select Ultra on the start screen. Auto never picks it, and the in-game Quality button skips it on touch devices. Low, Medium and High run none of these passes. Checked in software rendering for correctness. **Frame rate on a real GPU has not been measured.**

| Request | Status | Notes |
|---|---|---|
| Photoscanned assets | **Not done** | Poly Haven and ambientCG are blocked in the build workspace. Walls, asphalt and concrete stay procedural |
| Clearcoat flake shader | Done | Two flake sizes under the lacquer, fades out by 26 m |
| Dynamic reflections | Done | Live 192 px cube map on vehicles, one face a frame, plus the existing wet-road mirror |
| Parallax occlusion mapping | Done | Asphalt, pavement, block walls, rubble plinth, inside 34 m |
| Leaf translucency | Already present, extended | New tree canopies use the existing transmission shader |
| Cascaded shadow maps | Done | Three cascades, texel-snapped |
| Ripple simulation | Done | 256² wave solver for rain rings and the player's wake on wet asphalt and lagoon |
| Volumetric smoke | Done | Ray-marched exhaust behind danfos, buses and tankers |
| Heat haze | Done | Daytime, strongest on dry roads |
| God rays | Done | Visible when facing a low sun: dusk, westbound. Not visible at midday |
| Per-object motion blur | Done | Separate vehicle velocity pass, so your car stays sharp while the road moves |

Code is in app/ultra.js.
