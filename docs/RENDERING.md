# DRIVE LAGOS 0.5 • Rendering notes

## Playtest
Open the standalone HTML in a WebGL browser. For full effects clear **Light graphics** before starting. On a phone this is usually checked by default. If the file viewer suppresses scripts, serve the project with npm start and open the game in the browser.

Choose Five views and toggle Wet or Dry. Tap Day to move through dusk and night. Drive returns to the road. The settings panel also has Road and Quality buttons. Wet is the default so the reflection is easy to inspect. It simulates a recent shower without rain particles or changes in handling.

## Rendering implementation
- app/rendering.js creates repeatable, multiscale noise in memory. Centred height differences form tangent-space normal maps. The red, green and blue channels of the packed texture carry local occlusion, roughness and wetness variation.
- Asphalt, pedestrian surfaces and selected Ozumba materials use these maps. Building footprints provide a second, blurred ground occlusion field over the Ozumba corridor. This is a local approximation of reduced ambient light.
- The sky shader builds a synthetic 1024 × 512 half-float equirectangular panorama. PMREM converts it into filtered lighting for the materials at each time preset. The visible sky uses the same sky function with cloud movement. Systems without float colour attachments use the scene capture fallback. The sky is synthetic and contains no photographic capture of Lagos.
- Cinematic mode uses a 2048 × 2048 directional shadow with soft percentage-closer filtering. This map follows the driver. Distant blocks fall outside it.
- The mirror camera renders selected geometry, lights and sky into a 512 × 288 target. Ripples and surface normals distort its projected image on the lagoon, sea and damp asphalt. The shared flat plane is intended for sea-level roads. Reflections can be imperfect on elevated surfaces and omit geometry. The mirror refreshes at intervals of about 80 ms or after 3 m of camera movement.
- Leaf and palm shaders approximate subsurface scattering with view-dependent backlighting, edge thickness and warm green transmission. This is an artistic approximation for vegetation. No volumetric tissue simulation is used.
- Light mode retains material maps, the sky, ground occlusion and leaf shading. It skips the mirror pass and directional shadow map and reduces draw distance. Restart in cinematic mode to include all small building footprints.

## Reproduce the checks
Set CHROME_BIN to a Chromium executable. Run npm run quick and then W=960 node tools/views.mjs. The latter renders the five landmark positions, wet and dry daytime drive, wet dusk, wet night and light mode. The poses are fixed but traffic can move. Screenshots omit the HUD. Browser automation with software WebGL checks rendering and controls, not frame rate, battery life or physical device compatibility.
