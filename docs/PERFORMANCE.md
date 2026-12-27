# Performance, v0.8.0

**No phone has been tested. The 30 fps target is unverified.** Software rendering on a two-core cloud machine, Low, 800 x 450. It shows relative cost only.

| | v0.7.0 | v0.8.0 |
|---|---:|---:|
| Benchmark, mean of three alternating runs | 9.05 fps | 8.99 fps |
| Draw calls at 2,280 m | 436 | 432 |
| Triangles at 2,280 m | 317,001 | 318,937 |
| Scene build, mean of three | 3.3 s | 3.9 s |
| Memory after loading | 288 to 317 MB | 389 to 399 MB |
| HTML file | 4.1 MB | 5.2 MB |

New districts on Low, sampled views: 109 to 495 draw calls and 73,000 to 348,000 triangles. Loading time and memory went up. Check them first on a 3 to 4 GB phone.

---

# Performance • v0.6.2

**No Android phone has been tested. The 30 fps target is unverified.** Everything below ran on a two-core cloud machine with software rendering, which shows relative cost only.

## Project benchmark
tools/benchmark.mjs, Low, 800 × 450, 12 s after warm-up, runs alternated on the same machine.

| Build | Run 1 | Run 2 | Run 3 | Mean fps |
|---|---:|---:|---:|---:|
| v0.6.1 | 4.62 | 4.41 | 4.39 | 4.47 |
| v0.6.2, with new streets, city cover and all mapped buildings | 7.86 | 7.72 | 7.39 | 7.66 |

These are not comparable with the 0.38 and 0.53 fps in the older notes, which came from another machine.

## Workload on Low
tools/profile.mjs, fixed clock and traffic seed, one frame at each chainage. Times are software-rendered milliseconds.

| Metres | Draw calls before / after | Triangles before / after | ms before / after |
|---:|---:|---:|---:|
| 300 | 753 / 363 | 1,142,271 / 184,109 | 222 / 123 |
| 974 | 787 / 423 | 1,201,698 / 266,099 | 209 / 113 |
| 1,500 | 804 / 448 | 1,257,912 / 304,444 | 202 / 112 |
| 2,280 | 795 / 411 | 1,262,363 / 292,422 | 215 / 134 |
| 2,440 | 766 / 386 | 1,263,691 / 276,135 | 221 / 128 |
| 2,600 | 767 / 389 | 1,265,851 / 277,212 | 246 / 130 |
| 3,000 | 538 / 265 | 1,194,873 / 191,695 | 181 / 132 |
| 4,230 | 700 / 346 | 1,206,920 / 177,649 | 189 / 99 |

Low uses one main colour pass, with no shadow or mirror pass. Before any new scenery, the optimised build was at 283 calls and 219,246 triangles at 2,280 m.

## Changes, each tested alone against v0.6.1
Turn any stage off with `?noperf=depth,ground,instances,merge,cars` or `?noperf=all`.

| Stage | What it does | Pixel difference over 8 views |
|---|---|---|
| cars | Sends only active, on-screen vehicles to the GPU. The simulation is untouched | None measured |
| instances | Real bounds and spatial cells for instanced scenery. r128 disabled culling on all of it | None measured |
| merge | One draw per material per 420 m cell for static single meshes | Mean 0.001 of 255 or less |
| ground | Flat ground and lagoon from 270,000 to about 3,200 triangles on WebGL 2 | Under 0.004% of pixels |
| depth | Standard 24-bit depth in place of a per-pixel depth write, which blocks early rejection on phone GPUs | With all stages on, under 0.007% of pixels |

Seven other routes and the drone camera were also compared. Six routes and the drone view were visually unchanged. On route 9, two overlapping road strips that already flickered in v0.6.1 flicker differently.

Costs: scene build is roughly 20% slower on the test machine (about 2.4 s against 1.9 s). Memory after loading varied between runs, 188 to 286 MB against 109 to 212 MB. Check loading on a 3 to 4 GB phone.

## Phone test
Open the build in Chrome, landscape, choose Low, tap Test FPS, leave it visible until the result shows. Repeat three times. Record phone, Chrome version, the resolution shown and each fps figure. Accept only 30 or above.

## v0.7.0
Same software benchmark, last of three alternating runs: v0.6.1 4.53, v0.6.2 7.26, v0.7.0 7.49 fps. At 2,280 m on Low: 411 to 433 draw calls, 292,918 to 317,645 triangles. Largest increase on route 20 is at 3,800 m, 166,156 to 231,916 triangles. Heap after collection 109 to 167 MB, build 2.7 to 3.1 s, file 3.0 to 4.1 MB. No Android phone or physical GPU has been measured.
