# Drive Lagos • Coastal Edition 0.2
Private playtest • 26 December 2026

Open the included Drive-Lagos.html in a WebGL-capable browser. The standalone build contains the 3D engine, map, water and fonts. No account or API key is required. On a phone use a browser that runs local HTML or serve the dist directory. The file preview in a messaging app may disable scripts.

## Play Oasis 900 m
Choose Oasis 900 m and Start challenge. The car follows the last 900 metres of route 7 at dusk. Use the up and down pedals or W and S. Each 300 m section has a new target range. The first 30 m allow for a speed change. The score is the percentage of the remaining 810 metres driven in range using rounded km/h. These are fictional game targets. Personal best is local to the browser when storage is available. Sharing sends a text result or offers a copy option. Exit returns to the beginning of VI to Oasis.

## Developer commands
- npm start builds and serves local assets at http://127.0.0.1:8080. Only serve dist.
- npm run portable regenerates the standalone file.
- node tools/score-test.mjs tests points and boundaries. Install Playwright and Chromium for npm run quick and npm test. CHROME_BIN can specify a compatible browser executable.
- npm run quick uses a mobile viewport, skips GPU draws and jumps to route ends. npm test runs the more expensive rendered smoke test. Neither substitutes for real phone testing.
- npm run map:build followed by npm run map:verify checks the road and building data byte for byte and the water mask by decoded RGBA pixels. Install pipeline requirements first.

## Release notes
The supplied archive is unchanged outside this working copy. Legacy documentation in docs describes the original handover. This revision adds the challenge, result sharing, retry guidance, visible linked map credit, lane buttons only where supported and a night-mode restore fix. Provider keys are no longer loaded from URLs or browser storage or persisted by this build. Optional live services still send entered keys to the providers. Avoid provider keys in this private trial.

## Next acceptance checks
Test cold launch and frame pacing on iPhone and budget Android. Run the complete 900 m at normal speed, then check an interruption, replay, local best and native sharing. For a small pilot, count starts, finishes and voluntary second runs. Ask players where they felt confused. No analytics are collected by this build.

Initial city generation still runs on the main thread. The loader cannot recover a blocked main thread. There is no free steering or collision scoring. Map alignments, the three reported median starts on routes 3, 4 and 8 and crowded labels still need review. Confirm imagery, traffic provider requirements and ownership notices before public distribution. See NOTICE.md.
