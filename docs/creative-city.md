# AMK Creative City — development preview
An original stylized coastal town inspired by Gaza and Ahmed's journey. A freely driven, bilingual portfolio, not a replica of Bruno Simon's assets. Direct project links remain available to every visitor. The original Build Quest remains at /quest/ and /ar/quest/.

## Preview
- Three.js: procedurally modelled landmarks, original roadster mesh, keyboard/touch driving, walking, camera, night/day, destination directory, six destination case-study cards and saved visits.
- Renderer loads only on /explore/. Static architecture is merged by material to reduce draw calls and layout state snapshots are throttled. Inputs are held as booleans; audio cues reuse deferred Web Audio effects from Build Quest. No external game model, music track or textures.
- Arcade acceleration/steering, bounding-box collision, and roadster model inspired by the sleek electric sports-car concept. This is not a licensed Tesla model or a model from VoltRodstar.
- Where WebGL is unavailable, an accessible map directory and all case-study links are provided. No backend/login is required.
- The six stations are the career journey, Khotwa, MenuPilot, Rukza, interface lab and contact. Destination cards use actual portfolio case studies, not fictional client work. City architecture is fictional, not a map of Gaza.
- Run npm run dev; open /explore/ or /ar/explore/. WIP preview intended for review before replacing production.

## V2: Creative City — Story mode, detailed roadster, soundscape
- Playable footprint enlarged from approximately 40 × 55 to 66 × 112 world units, about 3.36× the area. Three parallel avenues, four transverse streets, waterfront promenade, lighthouse, parks, additional buildings and optional city-wide camera.
- Three chapters (Foundations, Product Builder, Launch), six mission challenges, twelve world-space code chips, XP, six levels and turbo unlock at level 2. Local progress uses a separate V2 key and migrates previous visits. Direct portfolio links remain available at every stage.
- Independent original procedural sound layers: quiet ambient tones, surf/wind and birds, typing near landmarks, speed-sensitive motor, optional effects. Sound starts by explicit opt-in. Music is an original Web Audio arrangement; no third-party recording.
- Source model: **Tesla Roadster 2020 | www.vecarz.com** by vecarz/heynic (https://sketchfab.com/3d-models/tesla-roadster-2020-wwwvecarzcom-fac3d813620f4c4a95da1933c2592069), based on metarex.4d's model (https://sketchfab.com/3d-models/tesla-roadster-2020-1fbf29e297bd4a17ac39a00a378441d8). Both pages and embedded asset metadata provide CC BY 4.0: https://creativecommons.org/licenses/by/4.0/. Attributed redistributed source: https://github.com/RidaNaz/Tesla-3D-Scroll-Animation#credits--licenses. Asset downloaded from that repository's public scene.glb. Changes: mesh simplification, WebP texture resizing to 768px, Meshopt geometry compression, paint tone changed in runtime; 608850 → 103260 triangles, 6.37 → 1.2 MB. Fan-made, not manufacturer-endorsed.
- Model loaded asynchronously with GLTFLoader + MeshoptDecoder; compact original roadster fallback if loading fails or low graphics selected.
- PBR environment gradient, warm lighting, soft directional shadows, night mode, procedural asphalt/paving, normal camera, aerial overview and car inspection. Keyboard handlers only change control flags and never create audio graph. Rendering runs on movement/camera changes; static scene baked in material batches.

## Low-bandwidth entry
The initial city is now a fully usable HTML/SVG map and mission directory. Three.js is imported only after the visitor chooses lightweight 3D or HD; the 1.20 MB Roadster GLB is fetched only if HD is requested. The lite renderer does not load the GLB. Slow connection/Save-Data detection recommends lite, and cancellation returns to the instant map. The main page and case studies still open independently of the 3D engine.
Responsive Next.js image optimization is retained for mobile: a separate 400 Kbps homepage test showed direct full-size images raised completed bytes from 229656 to 346612 in ten seconds, so that attempted change was reverted. Fonts use optional rendering; static media, model and font caching uses bounded TTL plus stale-while-revalidate.

Production build local Chromium, cold cache, simulated 400 Kbps download / 200 Kbps upload / 250 ms latency, mobile 390×844:
| Metric | Before auto-start | After explicit entry |
| --- | ---: | ---: |
| DOMContentLoaded | 1992 ms | 1235 ms |
| Interactive mode visible | 8357 ms (3D) | 1496 ms (instant map) |
| Completed response bytes in first 12 s | 337401 B | 155717 B |
| Requests in first 12 s | 19 | 12 |
| Detailed model requested automatically | Yes | No |
The before/after mode is intentionally different: immediate map is not equivalent to fully loaded HD 3D. This measures entry usability rather than the full model download; model request was still incomplete at the end of the baseline window. Verified map mission, actual chip pickup in lite, manual HD upgrade, optimized GLB load and all four wheel names. This is a simulated local network measurement, not a field measurement on a physical Gaza device.

## Release: coastal rivers & project exhibits
- Two canal channels with three accessible bridge crossings each, collision-aware banks, flowing surface highlights, distant chase camera and full city/vehicle inspection camera modes.
- Six clickable tables: themed physical props, signs, screens and actual local product screenshots; each opens the matching portfolio case study/mission. Desk image assets load only near their station or on visit. Khotwa uses the authentic user-owned logo from https://github.com/ENGahmed-2005/Khotwa/blob/feat/khotwa-web-live/khotwa-site/public/brand/khotwa-logo.png; MenuPilot uses its frontend favicon from https://github.com/ENGahmed-2005/menuPilot-frontend/blob/main/public/favicon.svg. Rukza shows its actual study UI because no standalone verified logo was available. AMK uses the existing personal mark.
- Proximity-based water volume near the coastline or canals, morning birds, original ambient music, coding/typing near project tables and electric motor audio. One unified audio graph with explicit user enablement and independent music/nature/effects controls.
- Grid checks confirmed all six bridge crossings, destination bays and twelve collectibles are reachable; desk objects and banks have collision.

## V4: third-person open-world development preview
- The primary / and /ar/ routes are now the bilingual game-first portfolio. /profile/ and /ar/profile/ retain the original complete traditional portfolio and its anchors. /explore/, /ar/explore/, /quest/ and /ar/quest/ remain functional. The engine and model still load only on request.
- Playable bounds 162 × 240 world units, over 5.2 times the previous 66 × 112 footprint. Five longitudinal avenues, eight cross streets, three waterways, 15 bridge lanes, varied coastal/urban blocks and four actual traversable terrain hills (shared heightAt for terrain and character/vehicle position).
- Animated third-person character spawns on foot; free WASD/arrow movement relative to the view, camera orbit by dragging (Q/R keyboard alternative), running, nearby vehicle entry/exit and recall, full screen and map overview. The original credited HD Roadster remains optional.
- Nine portfolio districts including archive, skills and services; four story chapters preserve the prior six mission completions and add three new challenges. Local progress supports 24 collectible code chips, 12 fictional code caches and 10 XP levels. Code caches dissolve into bright glyphs and a ring effect, awarding 40 XP each; non-realistic, non-weapon mechanic.
- The user gesture entering lite/HD/map automatically opts in to the original procedural soundscape unless previously muted. Independent volume controls, walking footstep sounds and an original digital code-burst sound are included. Browsers prohibit guaranteed audible autoplay before interaction.

### Gaza-inspired city revision (visual references)
This fictional environment is not a geolocated or historical reconstruction. Coastal city density, the sandy Mediterranean waterfront, palm-lined promenade, fishing harbour and apartment blocks are informed by real visual references:
- [Gaza waterfront skyline](https://commons.wikimedia.org/wiki/File:2007_Gaza_-_5323908000.jpg)
- [Gaza City panorama](https://commons.wikimedia.org/wiki/File:Gaza_City.JPG)
- [Damaged urban buildings](https://commons.wikimedia.org/wiki/File:Streets_and_buildings_of_Gaza_during_the_Gaza_war_2023-2025_-_13.jpg)
- [Street with damaged buildings](https://commons.wikimedia.org/wiki/File:Street_with_damaged_buildings_gaza_april_2009.jpg)

References are inspiration only; no source photograph is embedded. Damage is static scenery, separate from fictional programming collectibles; no graphic depiction or actual event simulation.

### V5 development preview, Gaza-inspired expansion and debug survival arena
- Playable bounds now 295 × 422 world units (~3.2× V4's area), with 136 secondary buildings, 10 explicitly marked static damaged buildings, a Mediterranean-style coastal strip and small harbour, 10 north-south avenues and 14 cross streets. Two optional scenic stops have no mission or XP.
- New procedural water shader (no textures or mirror render target), limestone/plaster textures and batched architecture. Detailed avatar asset is Casual Man by Vinish.dev, CC BY 4.0, 890,320 bytes; animations Idle/Walk/Run, downloaded only on HD opt-in. See public/models/AVATAR-LICENSE.txt. This is a general human avatar, not a likeness of Ahmed.
- Keyboard Space jump, Shift run, drag horizontal/vertical to orbit, phone joystick and separate buttons. Arena is a separate fictional debugging challenge; 3 waves of non-human digital glitch bots, energy and shrinking ring, E or click clears nearby glitches. No weapons, real-world combat or reward interaction with the quiet damaged buildings.
- Typecheck and Next production build passed. Browser QA at desktop 1440 and mobile emulator 390: HD avatar & roadster load, both scenic destinations, aerial camera, arena start/exit, Space and E input dispatch, mobile joystick/controls shown; no WebGL or page errors. Pure arena logic smoke: 3 waves, 525 points, restart; collision-grid reachability checked on expanded world before arena reservation (all objective points reachable). Hardware FPS, actual phone touch control and full movement/jump arc still need measurement. Screenshots in qa-gaza-world. No production deployment.
- Next visual polish priorities: stronger non-graphic, fixed damage silhouettes/architectural rubble inside collision footprints; eliminate the coastal palm/car overlap; organic block footprints and varied roads rather than a strict grid; more textured natural landscape, detailed trees/vehicles, better wave irregularity; test mobile joystick movement, jump and arena full win/loss in browser; measure slow internet and render latency after each iteration.

### Overnight improvement queue
The next priority is original game direction rather than copying a copyrighted game map. Suggested free legally reusable visual asset references (verify the exact downloadable files and license before embedding; use local optimized copies only on HD opt-in): [Poly Haven pure sky](https://polyhaven.com/a/kloppenheim_03_puresky) (CC0, authors Greg Zaal/Jarod Guest) and [weathered concrete material](https://polyhaven.com/a/concrete) (CC0). Add modest resolution albedo/normal/roughness maps or a compressed sky texture; don't ship 8K assets. Other stages: modular facades/organic alleys and richer urban props, layered natural terrain and procedural coastal motion, spatial batching and adaptive quality, city interactions and progression/digital arena challenge depth, and actual keyboard/touch/browser performance testing. Keep this document updated with exact preview commit and test results; production remains untouched until review.

### V6 checkpoint
- Stronger open upper-storey silhouettes and static debris, layered tree shapes, distant skyline, irregular shore strip and revised water swells, parking overlap fixed; new debug arena bot style.
- Production build and TypeScript passed. Desktop browser confirmed actual non-zero jump height and subsequent ground return, actual position change on keyboard, HD character/vehicle, both scenic stops, aerial view and arena entry/exit. Mobile 390px tested with genuine emulated touch start/end on joystick and observed player Z change, and non-zero jump height after touch. No reported WebGL or desktop JS errors. Actual physical phone or hardware FPS not tested. Screenshots in qa-gaza-v6; visual inspection shows clear improvement to the damaged silhouette, but overall city is still stylized and grid-like. Ahmed explicitly rejected that visual level, so further development is required. V5 preview commit 753d00a3c491a128c3c8d373c510419613f97b41, Vercel successful; production unchanged.
